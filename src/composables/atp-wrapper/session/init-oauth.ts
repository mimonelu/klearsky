import type { ComAtprotoServerGetSession } from "@atproto/api"
import {
  BrowserOAuthClient,
  TokenInvalidError,
  TokenRefreshError,
  TokenRevokedError,
  type OAuthSession,
} from "@atproto/oauth-client-browser"
import { type OAuthClientMetadataInput } from "@atproto/oauth-types"
import { state } from "@/composables/main-state"
import { LOGGEDIN_VERSION } from "@/consts/consts.json"

function createOAuthClientMetadata (): Readonly<OAuthClientMetadataInput> {
  const isLocalDev = location.hostname === "localhost" || location.hostname === "127.0.0.1"
  const isStaging = location.hostname === "staging.klearsky.pages.dev"
  const scope = "atproto transition:email transition:generic transition:chat.bsky"
  const commonProps: Readonly<Omit<OAuthClientMetadataInput, "redirect_uris">> = {
    client_name: "Klearsky",
    scope,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
    application_type: "web",
    dpop_bound_access_tokens: true,
  }
  if (isLocalDev) {
    const redirectUri = `http://127.0.0.1:${location.port}/`
    const clientId = `http://localhost?redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}`
    return {
      client_id: clientId,
      redirect_uris: [redirectUri],
      ...commonProps,
    }
  } else {
    const baseUrl = location.origin
    const metadataFile = isStaging ? "client-metadata-staging.json" : "client-metadata.json"
    return {
      client_id: `${baseUrl}/${metadataFile}`,
      client_uri: baseUrl,
      redirect_uris: [`${baseUrl}/`],
      ...commonProps,
    }
  }
}

// セッションの削除を検知してから、ストアを確認するまでの待ち時間（ミリ秒）
const SESSION_CHECK_DELAY = 1000

type SessionWatcher = {
  onDelete: (sub: string, cause: unknown) => void
  onUpdate: (sub: string) => void
}

/**
 * BrowserOAuthClient によるセッションの削除（トークン更新の失敗や失効）と、削除後の再保存を監視
 *
 * 同じアカウントで再ログインすると、古いセッションの削除に続けて新しいセッションが保存され、どちらも他タブに通知される
 *
 * NOTICE: 通知の処理の完了はセッション取得のロック内で待たれるため、処理の中で restore を待つとデッドロックする
 */
function createSessionWatcher (
  atp: TIAtpWrapper,
  oauthClient: BrowserOAuthClient,
  did: string,
  onSessionExpired: () => void,
  onSessionRestored?: () => void
): SessionWatcher {
  let agent = atp.agent
  let deleted = false
  let expired = false
  let revoked = false
  let checkId = 0
  let timer: undefined | ReturnType<typeof setTimeout>

  async function checkSession () {
    checkId ++
    const currentCheckId = checkId

    // 新しい確認が始まったか、アカウントの切り替え等でエージェントが変わっていれば中止する
    const isOutdated = () => currentCheckId !== checkId || atp.agent !== agent

    if (isOutdated()) {
      return
    }
    try {
      const session = await oauthClient.restore(did, false)
      if (isOutdated()) {
        return
      }

      // 古いエージェントは以前の DPoP 鍵を持ち続け、新しいトークンを使えないため作り直す
      // 購読中のラベラーはエージェントに設定されているため設定し直す
      atp.createAgentWithOAuth(session)
      state.myLabeler?.setAtprotoAcceptLabelers()
      agent = atp.agent
      deleted = false
      if (expired) {
        expired = false
        onSessionRestored?.()
      }
    } catch (error) {
      if (isOutdated()) {
        return
      }

      // ネットワークエラー等で確認できない場合は、次の通知で確認し直す
      if (!isSessionLostError(error)) {
        $warn("initOAuth: session check failed", error)
        deleted = expired
        return
      }

      if (expired) {
        return
      }
      expired = true

      // 失効後の通信を止める
      // 他タブで再ログインした後に以前の DPoP 鍵で通信すると、認証の失敗で新しいセッションまで削除される
      atp.agent = null
      agent = null

      onSessionExpired()
    }
  }

  return {
    onDelete (sub, cause) {
      // 削除後の API 呼び出しのたびにも通知されるため、処理は一度だけ行う
      if (deleted || sub !== did) {
        return
      }
      deleted = true

      // 自タブでのログアウト（revoke）は除外する
      // 他タブからの通知は cause の型が失われるため、他タブでのログアウトは再ログインを促す対象になる
      if (cause instanceof TokenRevokedError) {
        revoked = true
        return
      }

      $warn("initOAuth: session deleted", cause)
      timer = setTimeout(checkSession, SESSION_CHECK_DELAY)
    },

    onUpdate (sub) {
      if (!deleted || revoked || sub !== did) {
        return
      }

      // 古いエージェントで通信しないよう、待たずに切り替える
      clearTimeout(timer)
      checkSession()
    },
  }
}

/**
 * セッションが失われたことを示すエラーか（BrowserOAuthClient はこれらのエラーでセッションをストアから削除する）
 *
 * ネットワークエラー等はセッションが残っているため含めない
 */
function isSessionLostError (error: unknown): boolean {
  return error instanceof TokenRefreshError ||
    error instanceof TokenRevokedError ||
    error instanceof TokenInvalidError
}

/**
 * OAuth クライアントを初期化し、セッションを取得する
 *
 * セッションが失われている場合（他タブでのログアウト等）は Error を返す
 * ネットワークエラー等で復元できなかった場合は undefined を返す
 */
export default async function (
  this: TIAtpWrapper,
  targetDid?: string,
  onSessionExpired?: () => void,
  onSessionRestored?: () => void
): Promise<Error | TTSession | undefined> {
  // OAuthコールバックパラメータを取得
  const callbackParams = new URLSearchParams(location.search).has("code")
    ? new URLSearchParams(location.search)
    : null

  // セッションの確立後に設定する
  let sessionWatcher: undefined | SessionWatcher

  this.oauthClient = new BrowserOAuthClient({
    handleResolver: "https://bsky.social",
    responseMode: "query",
    clientMetadata: createOAuthClientMetadata(),
    fetch: this.fetchWrapper.bind(this),
    onDelete: (sub, cause) => sessionWatcher?.onDelete(sub, cause),
    onUpdate: (sub) => sessionWatcher?.onUpdate(sub),
  })

  let session: OAuthSession | null

  // OAuthコールバック（新規ログイン）の場合
  if (callbackParams) {
    const result = await this.oauthClient.initCallback(callbackParams)
    session = result?.session ?? null
  }

  // 特定のDIDを指定した場合はそのセッションを復元
  else if (targetDid) {
    try {
      session = await this.oauthClient.restore(targetDid)
    } catch (error) {
      $warn("initOAuth: restore failed", error)
      return isSessionLostError(error) ? Error("noSessionError") : undefined
    }
  }

  // DID指定なしの場合は最後のセッションを復元（initRestoreでコールバック処理をスキップ）
  else {
    try {
      const result = await this.oauthClient.initRestore()
      session = result?.session ?? null
    } catch (error) {
      $warn("initOAuth: initRestore failed", error)
      return isSessionLostError(error) ? Error("noSessionError") : undefined
    }
  }

  if (session != null) {
    $log("OAuth 🔑", session.did)
    this.createAgentWithOAuth(session)
    if (onSessionExpired != null) {
      sessionWatcher = createSessionWatcher(
        this,
        this.oauthClient,
        session.did,
        onSessionExpired,
        onSessionRestored
      )
    }

    // 各種セッション情報の取得
    let handle = ""
    let email: string | undefined
    let emailConfirmed: boolean | undefined
    let emailAuthFactor: boolean | undefined
    const sessionResponse: Error | ComAtprotoServerGetSession.Response =
      await this.agent!.com.atproto.server.getSession()
        .then((response) => response)
        .catch((error) => error)
    $log("getSession", sessionResponse)
    if (!(sessionResponse instanceof Error)) {
      handle = sessionResponse.data.handle
      email = sessionResponse.data.email
      emailConfirmed = sessionResponse.data.emailConfirmed
      emailAuthFactor = sessionResponse.data.emailAuthFactor
    }

    return {
      active: true,
      did: session.did,
      handle,
      email,
      emailConfirmed,
      emailAuthFactor,
      __authType: "oauth",
      __loggedinVersion: LOGGEDIN_VERSION,
      __service: "https://bsky.social",
    }
  }
  return
}
