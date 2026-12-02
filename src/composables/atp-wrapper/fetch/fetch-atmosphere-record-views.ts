// Atmosphere のレコード（記事・ギャラリー・配信など）の表示用データを取得する
// NOTICE: `unspecced` の API で、`@atproto/api` に型とメソッドがないため、XRPC を直接呼ぶ
// NOTICE: 結果は渡した順に返る。表示できないレコード（削除・停止されたアカウント、ブロック関係、テイクダウンなど）は空のオブジェクトになる
export default async function (
  this: TIAtpWrapper,
  uris: Array<string>
): Promise<Error | Array<TTAtmosphereRecordView>> {
  if (this.agent == null) {
    return Error("noAgentError")
  }
  const response: Error | Response = await this.agent.fetchHandler(
    "/xrpc/app.bsky.unspecced.getAtmosphereRecordViews",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ records: uris.map((uri) => ({ uri })) }),
    }
  )
    .then((value) => value)
    .catch((error) => error)
  $log("getAtmosphereRecordViews", response)
  if (response instanceof Error) {
    return response
  }
  if (!response.ok) {
    return Error("apiError")
  }
  const json = await response.json().catch(() => undefined)
  if (!Array.isArray(json?.views)) {
    return Error("apiError")
  }
  return json.views
}
