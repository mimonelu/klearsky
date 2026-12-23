import type { Ref } from "vue"
import type { Router } from "vue-router"
import { state } from "@/composables/main-state"
import Util from "@/composables/util"
import CONSTS from "@/consts/consts.json"
import { useMainViewBootstrap } from "./useMainViewBootstrap"

type Options = {
  router: Router
  $t: Function
  loginPopup: Ref<unknown>
  moveToDefaultHome: () => Promise<void>
  processPage: (pageName?: null | string) => Promise<void>
  changeSetting: () => void
}

type IntervalHandle = ReturnType<typeof setInterval>

export function useMainViewAuth (options: Options) {
  const {
    router,
    $t,
    loginPopup,
    moveToDefaultHome,
    processPage,
    changeSetting,
  } = options

  let updateJwtTimer: IntervalHandle | null = null

  const { processAfterLogin } = useMainViewBootstrap({
    router,
    moveToDefaultHome,
    processPage,
    changeSetting,
    onRefreshSession,
    setupUpdateJwtInterval,
  })

  async function signUp (
    service: string,
    email: string,
    identifier: string,
    password: string,
    authFactorToken?: string,
    inviteCode?: string
  ) {
    state.loaderDisplay = true
    const response = await state.atp.signUp(
      service,
      email,
      identifier,
      password,
      inviteCode
    )
    if (response instanceof Error) {
      state.loaderDisplay = false
      state.openErrorPopup(response, $t("getSessionError"))
      return
    }
    await Util.wait(1000)
    state.loaderDisplay = false
    state.loginPopupDisplay = false
    await manualLogin(
      service,
      email,
      identifier,
      password,
      authFactorToken
    )
  }

  // OAuth自動ログイン試行
  async function tryOAuthAutoLogin (): Promise<boolean> {
    // 期待するDIDを渡して、そのアカウントのセッションを復元
    const targetDid = state.mySession?.did
    let oauthSession: Error | TTSession | undefined
    try {
      oauthSession = await state.atp.initOAuth(targetDid || undefined, onSessionExpired, onSessionRestored)
    } catch (error) {
      state.openErrorPopup(error as Error, "MainView/tryOAuthAutoLogin")
      return false
    }

    // OAuth セッションが失われている場合（他タブでのログアウト等）は再ログインを促す
    // カレントセッションを無効化しないと、リロードやアカウント選択のたびに復元に失敗し続ける
    if (oauthSession instanceof Error) {
      const session = state.mySession?.current
      if (session != null) {
        state.openMessagePopup({
          title: $t("reLoginFailed"),
          text: $t(oauthSession.message),
        })
        state.loginFormInitialSession = session
        state.mySession?.invalidateCurrentSession()
      }
      return false
    }
    if (oauthSession != null) {
      state.mySession!.updateSession(oauthSession, "oauth", oauthSession.__service)
      return true
    }

    return false
  }

  async function autoLogin () {
    state.mySession?.restore()
    const currentAuthType = state.mySession?.authType
    const hasOAuthCallback = new URLSearchParams(location.search).has("code")

    // OAuthコールバックまたはOAuthセッションの復元を試行
    if (currentAuthType === "oauth" || hasOAuthCallback) {
      const oauthLoggedIn = await tryOAuthAutoLogin()
      if (oauthLoggedIn) {
        await processAfterLogin()
        return
      }

      // OAuth認証が失敗した場合（ネットワーク切断等）はパスワードフローに進まない
      // セッション状態を保持し、再接続後のリロードで自動ログインを可能にする
      // OAuthでログイン中、ネット切断時にリロードするとログアウトされ、かつ接続後にリロードしても自動ログインされない現象への対処
      if (currentAuthType === "oauth") {
        // 明示的にログアウト済みのセッションは再ログインを促す
        const session = state.mySession?.current
        if (session?.active === false) {
          state.openMessagePopup({
            title: $t("reLoginFailed"),
            text: $t("noSessionError"),
          })
          state.loginFormInitialSession = session
        }

        return
      }
    }

    // パスワード認証フロー
    if (state.atp.hasLogin()) {
      // ログイン済み
      await processAfterLogin()
    } else if (state.atp.canLogin()) {
      // ログイン可能
      const response = await state.atp.login(
        undefined,
        undefined,
        undefined,
        undefined,
        onSessionExpired
      )
      if (response instanceof Error) {
        const errorMessage = typeof(response.message) === "string"
          ? $t(response.message)
          : response
        state.openErrorPopup(errorMessage, "MainView/autoLogin")

        // ログインフォーム用にセッション情報を保持
        state.loginFormInitialSession = state.mySession?.current

        // 自動ログイン失敗時はLoginPopupを表示
        state.loginPopupDisplay = true
        return
      }
      await processAfterLogin()
    } else {
      // セッションは存在するがJWTがない場合（ログアウト済み）
      const session = state.mySession?.current
      if (session && (session.active === false || !session.refreshJwt)) {
        state.openMessagePopup({
          title: $t("reLoginFailed"),
          text: $t("noSessionError"),
        })

        // ログインフォーム用にセッション情報を保持
        state.loginFormInitialSession = session

        // セッションを無効化（アカウント履歴は残す）
        state.mySession?.invalidateCurrentSession()
      }
    }
  }

  // OAuthログイン開始
  async function oauthLogin (handle: string) {
    state.loaderDisplay = true
    try {
      if (state.atp.oauthClient == null) {
        await state.atp.initOAuth()
      }
      await state.atp.oauthClient!.signIn(handle, {
        signal: new AbortController().signal,
      })
      // リダイレクトされるため、この後のコードは実行されない
    } catch (error) {
      state.loaderDisplay = false

      // 公式の障害が原因の場合に備え、サービスステータスを取得し直す
      ;(loginPopup.value as any)?.updateServiceStatus()

      const errorMessage = (error as Error)?.message ?? ""
      // エラーメッセージをローカライズ
      if (errorMessage.includes("Failed to resolve identity")) {
        // handle/DIDが実在しない場合だけでなく、ネットワークエラー等も同じメッセージで
        // ラップされて届くため、原因（cause）が取得できる場合は併記する
        const cause = (error as { cause?: unknown })?.cause
        const causeMessage = cause instanceof Error ? cause.message : undefined
        const message = causeMessage
          ? `${$t("oauthResolveIdentityError")} (${causeMessage})`
          : $t("oauthResolveIdentityError")
        state.openErrorPopup(message, "MainView/oauthLogin")
      } else {
        state.openErrorPopup(error as Error, "MainView/oauthLogin")
      }
    }
  }

  async function manualLogin (
    service: string,
    _email: string,
    identifier: string,
    password: string,
    authFactorToken?: string
  ) {
    state.loaderDisplay = true
    const response = await state.atp.login(
      service,
      identifier,
      password,
      authFactorToken,
      onSessionExpired
    )
    if (response instanceof Error &&
        response.message === "AuthFactorTokenRequired"
    ) {
      state.loaderDisplay = false
      ;(loginPopup.value as any)?.setHasAuthFactorToken(true)
      return
    }
    if (response instanceof Error || !state.atp.hasLogin()) {
      state.loaderDisplay = false

      // 公式の障害が原因の場合に備え、サービスステータスを取得し直す
      ;(loginPopup.value as any)?.updateServiceStatus()

      state.openErrorPopup($t("getSessionError"), "MainView/manualLogin")
      return
    }
    state.loginPopupDisplay = false
    await processAfterLogin()
    state.loaderDisplay = false
  }

  function onRefreshSession () {
    state.myWorker?.setSessionCache("session", state.atp.session)
  }

  // 利用中にセッションが失効した場合は再ログインを促す
  function onSessionExpired () {
    state.openErrorPopup($t("refreshSessionError"), "MainView/onSessionExpired")
    state.loginFormInitialSession = state.mySession?.current
    state.loginPopupDisplay = true
  }

  // 他タブでの再ログインでセッションが復旧した場合は、再ログインの表示を閉じて操作を再開できるようにする
  function onSessionRestored () {
    state.closeErrorPopup()
    state.loginFormInitialSession = undefined
    state.loginPopupDisplay = false
  }

  function clearUpdateJwtInterval () {
    if (updateJwtTimer != null) {
      clearInterval(updateJwtTimer)
      updateJwtTimer = null
    }
  }

  function setupUpdateJwtInterval () {
    clearUpdateJwtInterval()
    updateJwtTimer = setInterval(() => {
      state.atp.updateJwt()
    }, CONSTS.INTERVAL_OF_UPDATE_JWT)
  }

  async function setAccountToLoginForm (session: TTSession) {
    await (loginPopup.value as any)?.setAccountToLoginForm(session)
  }

  return {
    signUp,
    autoLogin,
    manualLogin,
    oauthLogin,
    clearUpdateJwtInterval,
    setAccountToLoginForm,
  }
}
