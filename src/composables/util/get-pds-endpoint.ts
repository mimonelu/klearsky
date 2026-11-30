/**
 * DID の監査ログ（did:plc）または DID ドキュメントから所属 PDS の URL を取り出す
 *
 * - 監査ログは新しい順に並べ替えたもの（`fetchLogAudit` の戻り値）を受け取る
 * - DID ドキュメントは、外部リゾルバの応答（`didDocument` を持つ）とドキュメントそのものの両方を受け取る
 * - DID ドキュメントの `service` の順序は保証されないため、ID と型で探す
 */
export default function (source: any): undefined | string {
  if (source == null || typeof source !== "object") {
    return
  }

  // did:plc の監査ログ
  if (Array.isArray(source)) {
    // 無効化された操作は除く
    const operation = source.find((entry: any) => entry?.nullified !== true)?.operation
    return toEndpoint(
      operation?.services?.atproto_pds?.endpoint ??

      // 旧形式の作成操作
      operation?.service
    )
  }

  // DID ドキュメント
  const didDoc = source.didDocument ?? source
  if (!Array.isArray(didDoc?.service)) {
    return
  }
  const service = didDoc.service.find((service: any) => {
    return (
      service?.id === "#atproto_pds" ||
      (typeof didDoc.id === "string" && service?.id === `${didDoc.id}#atproto_pds`)
    ) && service.type === "AtprotoPersonalDataServer"
  })
  return toEndpoint(service?.serviceEndpoint)
}

// URL として読めない値や http(s) 以外の値は除く
function toEndpoint (value: unknown): undefined | string {
  if (typeof value !== "string") {
    return
  }
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return
    }
  } catch {
    return
  }
  return value
}
