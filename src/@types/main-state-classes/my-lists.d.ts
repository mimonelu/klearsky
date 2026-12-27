interface TTMyLists {
  mainState: MainState
  items: Array<TTList>
  isFetching: boolean
  isLoaded: boolean
  isIncomplete: boolean
  fetchAll: () => Promise<void>
  fetchAllListItems: (uri: string) => Promise<Array<TTListItem>>
  remove: (uri: string) => boolean
  getShortPurpose: (purpose: TTListPurpose) => string
  getLongPurpose: (purpose: string) => TTListPurpose
}
