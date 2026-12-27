import type { AppBskyGraphGetLists } from "@atproto/api"

// 指定アカウントのリストをまとめて取得
// NOTE: リファレンスリストは含まれない
export default async function (
  this: TIAtpWrapper,
  lists: Array<TTList>,
  actor: string,
  limit?: number,
  cursor?: string
): Promise<Error | undefined | string> {
  if (this.agent == null) {
    return Error("noAgentError")
  }
  const query: AppBskyGraphGetLists.QueryParams = { actor }
  if (limit != null) {
    query.limit = limit
  }
  if (cursor != null) {
    query.cursor = cursor
  }
  const response: Error | AppBskyGraphGetLists.Response =
    await this.agent.app.bsky.graph.getLists(query)
      .then((value) => value)
      .catch((error) => error)
  $log("getLists", response)
  if (response instanceof Error) {
    return response
  }
  if (!response.success) {
    return Error("apiError")
  }
  lists.push(...(response.data.lists as Array<TTList>))
  return response.data.cursor
}
