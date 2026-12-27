import Util from "@/composables/util"
import CONSTS from "@/consts/consts.json"

export default class {
  public mainState: MainState
  public items: Array<TTList>

  // 取得中かどうか
  public isFetching: boolean

  // すべてのリストが揃ったことがあるかどうか
  public isLoaded: boolean

  // 直近の取得で一部のリストを取得できなかったかどうか
  public isIncomplete: boolean

  constructor (mainState: MainState) {
    this.mainState = mainState
    this.items = []
    this.isFetching = false
    this.isLoaded = false
    this.isIncomplete = false
  }

  async fetchAll () {
    const account = this.mainState.atp.session?.did
    if (!account || this.isFetching) return
    this.isFetching = true
    try {
      const oldUris = new Set(this.items.map((list) => list.uri))
      const { lists, isIncomplete } = await this.collectLists(account)

      // 取得中に削除されたリストを復活させない
      const currentUris = new Set(this.items.map((list) => list.uri))
      const newLists = lists.filter((list) => {
        return !oldUris.has(list.uri) || currentUris.has(list.uri)
      })

      // 取得中に追加されたリストと、取得に失敗した可能性のあるリストを残す
      const newUris = new Set(newLists.map((list) => list.uri))
      const keptLists = this.items.filter((list) => {
        return !newUris.has(list.uri) && (isIncomplete || !oldUris.has(list.uri))
      })

      Util.setArray(this.items, [...newLists, ...keptLists])
      this.isIncomplete = isIncomplete
      if (!isIncomplete) this.isLoaded = true
    } finally {
      this.isFetching = false
    }
  }

  private async collectLists (account: string): Promise<{
    lists: Array<TTList>
    isIncomplete: boolean
  }> {
    const atp = this.mainState.atp
    const limit = CONSTS.LIMIT_OF_FETCH_MY_LIST
    const subscribedLists: Array<TTList> = []
    const ownLists: Array<TTList> = []
    const ownUris: Set<string> = new Set()

    const [hasMutes, hasBlocks, hasOwnLists, hasOwnUris] = await Promise.all([
      // ミュートリスト
      this.fetchAllPages((cursor) => atp.fetchListMutes(subscribedLists, limit, cursor)),

      // ブロックリスト
      this.fetchAllPages((cursor) => atp.fetchListBlocks(subscribedLists, limit, cursor)),

      // 自分のリスト（リファレンスリストは含まれない）
      this.fetchAllPages((cursor) => atp.fetchLists(ownLists, account, limit, cursor)),

      // 自分のすべてのリストの URI
      this.fetchAllPages(async (cursor) => {
        const response = await atp.fetchRecords(account, "app.bsky.graph.list", limit, cursor)
        if (response instanceof Error) return response
        response.records.forEach((record) => ownUris.add(record.uri))
        return response.cursor
      }),
    ])
    let isIncomplete = !hasMutes || !hasBlocks || !hasOwnLists || !hasOwnUris

    const listMap: Map<string, TTList> = new Map()
    subscribedLists.forEach((list) => listMap.set(list.uri, list))
    ownLists.forEach((list) => {
      // レコードのないリストは削除済み
      if (!hasOwnUris || ownUris.has(list.uri)) {
        listMap.set(list.uri, list)
      }
    })

    // まとめて取得できなかったリストを個別に取得
    // まとめての取得自体に失敗した場合は、大量のリクエストになるため行わない
    if (hasOwnLists) {
      const restUris = Array.from(ownUris).filter((uri) => !listMap.has(uri))
      const chunkSize = CONSTS.LIMIT_OF_FETCH_MY_LIST_CONCURRENCY
      for (let i = 0; i < restUris.length; i += chunkSize) {
        const responses = await Promise.all(
          restUris.slice(i, i + chunkSize).map((uri) => {
            return this.fetchWithRetry(() => atp.fetchList(uri))
          })
        )
        responses.forEach((response) => {
          if (!(response instanceof Error)) {
            listMap.set(response.uri, response)
          } else if (!this.isNotFoundError(response)) {
            isIncomplete = true
          }
        })
      }
    }

    return {
      lists: Array.from(listMap.values()),
      isIncomplete,
    }
  }

  // 全ページを取得し、失敗せずに終えたかどうかを返す
  private async fetchAllPages (
    fetchPage: (cursor?: string) => Promise<Error | undefined | string>
  ): Promise<boolean> {
    let cursor: undefined | string
    for (let i = 0; i < CONSTS.LIMIT_OF_FETCH_MY_LIST_ITERATION; i ++) {
      const result: Error | undefined | string =
        await this.fetchWithRetry(() => fetchPage(cursor))
      if (result instanceof Error) return false
      if (!result) break
      cursor = result
    }
    return true
  }

  private async fetchWithRetry<T> (
    callback: () => Promise<Error | T>
  ): Promise<Error | T> {
    for (let i = 0; ; i ++) {
      const result = await callback()
        .catch((error) => error instanceof Error ? error : Error("apiError"))
      if (
        !(result instanceof Error) ||
        this.isNotFoundError(result) ||
        i >= CONSTS.LIMIT_OF_FETCH_MY_LIST_RETRY
      ) return result
      await Util.wait(1000 * (i + 1))
    }
  }

  // 削除済みなどでサーバーがリストを返さない場合のエラーかどうか
  private isNotFoundError (error: Error): boolean {
    return (error as { status?: number }).status === 400 &&
      error.message.includes("not found")
  }

  async fetchAllListItems (uri: string): Promise<Array<TTListItem>> {
    const items: Array<TTListItem> = []
    let cursor = undefined
    for (let i = 0; i < CONSTS.LIMIT_OF_FETCH_MY_LIST_USERS_ITERATION; i ++) {
      const result = await this.mainState.atp.fetchListItems(
        items,
        uri,
        CONSTS.LIMIT_OF_FETCH_MY_LIST_USERS,
        cursor
      )
      if (result instanceof Error) {
        // TODO:
        break
      }
      if (result == null) {
        break
      }
      cursor = result
    }
    return items
  }

  remove (uri: string): boolean {
    const targetIndex = this.items.findIndex((myList: TTList) => {
      return myList.uri === uri
    })
    if (targetIndex === - 1) return false
    this.items.splice(targetIndex, 1)
    return true
  }

  getShortPurpose (purpose?: TTListPurpose): string {
    if (purpose == null) {
      return "unknownlist"
    }
    // 大文字・小文字注意
    return purpose.includes("#modlist")
      ? "modlist"
      : purpose.includes("#curatelist")
        ? "curatelist"
        : purpose.includes("#referencelist")
          ? "referencelist"
          : "unknownlist"
  }

  getLongPurpose (purpose?: string): TTListPurpose {
    if (purpose == null) {
      return "app.bsky.graph.defs#unknownlist"
    }
    return `app.bsky.graph.defs#${purpose}` as TTListPurpose
  }
}
