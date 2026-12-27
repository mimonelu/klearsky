interface TIAtpWrapper {
  agent: null | import("@atproto/api").AtpAgent
  oauthClient: null | import("@atproto/oauth-client-browser").BrowserOAuthClient
  proxies: { [k: string]: undefined | string }
  data: { did: string; sessions: { [did: string]: TTSession } }
  session?: TTSession
  setMySession
    (mySession: TIMySession): void
  canLogin
    (): boolean
  acceptChatConvo
    (convoId: string): Promise<Error | undefined>
  createActivitySubscription
    (subject: string, post: boolean, reply: boolean): Promise<TTActivitySubscription | Error>
  createActorStatus
    (type: string, durationMinutes?: number, embed?: TTExternal): Promise<Error | TTCidUri>
  createAgentWithOAuth
    (oauthSession: import("@atproto/oauth-client-browser").OAuthSession): boolean
  createAgentWithPassword
    (service: string, pdsUrl?: string, onSessionExpired?: () => void): boolean
  createChatDeclaration
    (repo: string, allowIncoming: TTAllowIncoming, allowGroupInvites: TTAllowGroupInvites): Promise<Error | TTCidUri>
  createChatMessage
    (convoId: string, params: TTCreatePostParams): Promise<Error | TIChatMessage>
  createChatReaction
    (convoId: string, messageId: string, value: string): Promise<Error | TIChatMessage>
  createDraft
    (draft: import("@atproto/api").AppBskyDraftDefs.Draft): Promise<Error | string>
  createDuplicatedList
    (listUri: string): Promise<Error | string>
  createFeedInteractions
    (interactions: TTFeedInteraction[], feedGeneratorDid: string): Promise<Error | true>
  createFileBlobRef
    (params: TTCreateFileBlobRefParams): Promise<Error | BlobRef>
  createFollow
    (declarationDid: string): Promise<Error | string>
  createLike
    (uri: string, cid: string, via?: TTCidUri): Promise<Error | string>
  createList
    (purpose: string, name: string, description?: string, avatarBlobRef?: BlobRef): Promise<Error | string>
  createListUser
    (listUri: string, userDid: string): Promise<Error | string>
  createOfficialBookmark
    (uri: string, cid: string): Promise<Error | undefined>
  createPost
    (params: TTCreatePostParams): Promise<Error | TTCidUri>
  createRecord
    (repo: string, collection: string, record: { [k: string]: any }, rkey?: string, validate?: boolean, swapCommit?: string): Promise<Error | TTCidUri>
  createReport
    (params: TTCreateReportParams): Promise<Error | undefined>
  createRepost
    (uri: string, cid: string, via?: TTCidUri): Promise<Error | undefined>
  createStarterPack
    (starterPack: TIStarterPack): Promise<Error | TTCidUri>
  createVideo
    (file: File): Promise<Error | BlobRef>
  deleteAccount
    (did?: string)
  deleteActorStatus
    (did: string): Promise<Error | undefined>
  deleteChatDeclaration
    (repo: string, uri: string): Promise<Error | undefined>
  deleteChatMessage
    (convoId: string, messageId: string): Promise<Error | undefined>
  deleteChatReaction
    (convoId: string, messageId: string, value: string): Promise<Error | TIChatMessage>
  deleteDraft
    (id: string): Promise<Error | undefined>
  deleteCustomBookmark
    (this: TIAtpWrapper, uri: string): Promise<Error | undefined>
  deleteFollow
    (uri: string): Promise<Error | undefined>
  deleteLike
    (uri: string): Promise<Error | undefined>
  deleteList
    (listUri: string): Promise<Error | undefined>
  deleteListUser
    (userUri: string): Promise<Error | undefined>
  deleteOfficialBookmark
    (uri: string): Promise<Error | undefined>
  deletePost
    (uri: string): Promise<Error | undefined>
  deleteRecord
    (repo: string, collection: string, uri: string, swapCommit?: string, swapRecord?: string): Promise<Error | undefined>
  deleteRepost
    (uri: string): Promise<Error | undefined>
  deleteStarterPack
    (uri: string): Promise<Error | undefined>
  deleteThreadgate
    (postUri: string): Promise<Error | undefined>
  fetchActivitySubscriptions
    (items: Array<TTUser>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchActorStatus
    (did: string): Promise<Error | TIActorStatusRecord>
  fetchActorLists
    (currentLists: Array<TTList>, actor: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchActorStarterPacks
    (currentStarterPacks: Array<TIStarterPack>, actor: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchActorsTypeahead
    (q?: string, limit?: number): Promise<Error | Array<TTUser>>
  fetchAtmosphereRecordViews
    (uris: Array<string>): Promise<Error | Array<TTAtmosphereRecordView>>
  fetchAuthorFeedGenerators
    (generators: Array<TTFeedGenerator>, author: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchAuthorFeed
    (oldFeeds: Array<TTFeed>, author: string, limit?: number, cursor?: string, filter?: string, direction?: TTDirection, repostMutes?: Array<TIRepostMuteSubject>): Promise<Error | undefined | string>
  fetchAuthorLikes
    (currentFeeds: Array<TTFeed>, repo: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchAuthorReposts
    (currentFeeds: Array<TTFeed>, repo: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchBlob
    (cid: string, did?: string): Promise<Error | Blob>
  fetchBlobUrl
    (did: string, image: BlobRef): Promise<Error | string>
  fetchBlockingUsers
    (users: Array<TTUser>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchChatConvoByDids
    (members: Array<string>): Promise<Error | TIChatConvo>
  fetchChatConvoById
    (convoId: string): Promise<Error | TIChatConvo>
  fetchChatConvos
    (limit?: number, cursor?: string): Promise<Error | TIFetchChatConvosResponse>
  fetchChatDeclarations
    (repo: string, limit?: number, cursor?: string): Promise<Error | TIFetchChatDeclarationsResponse>
  fetchChatLogs
    (cursor?: string): Promise<Error | TIFetchChatLogsResponse>
  fetchChatMessages
    (convoId: string, limit?: number, cursor?: string): Promise<Error | { cursor?: string; messages: Array<TIChatMessage> }>
  fetchContentVisibilityDeclaration
    (this: TIAtpWrapper): Promise<Error | boolean>
  fetchCustomBookmarkPacks
    (this: TIAtpWrapper, currentCustomBookmarkPacks: Array<TICustomBookmarkPack>, did: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchCustomFeeds
    (oldFeeds: Array<TTFeed>, feed: string, replyFolding?: Array<number>, repostFolding?: Array<number>, otherFolding?: Array<number>, limit?: number, cursor?: string, direction?: TTDirection, checkIdentity?: (params: any) => boolean, repostMutes?: Array<TIRepostMuteSubject>): Promise<Error | undefined | string>
  fetchDid
    (handle: string): Promise<Error | string>
  fetchDrafts
    (limit?: number, cursor?: string): Promise<Error | { cursor?: string; drafts: import("@atproto/api").AppBskyDraftDefs.DraftView[] }>
  fetchFeedGenerator
    (feed: string): Promise<Error | TTFeedGenerator>
  fetchFeedGenerators
    (feeds: Array<string>): Promise<Error | Array<TTFeedGenerator>>
  fetchFirstPost
    (handle: string): Promise<Error | undefined | TTPost>
  fetchFollowers
    (users: Array<TTUser> | Array<TTUser>, handle: string, limit?: number, sort?: "latest" | "top", cursor?: string): Promise<Error | undefined | string>
  fetchFollowings
    (users: Array<TTUser> | Array<TTUser>, handle: string, limit?: number, sort?: "latest" | "top", cursor?: string): Promise<Error | undefined | string>
  fetchInviteCodes
    (): Promise<Error | TTInviteCode[]>
  fetchLabelers
    (dids: string[], detailed?: boolean): Promise<Error | Array<TILabeler>>
  fetchLabels
    (since?: number, limit?: number): Promise<Error | Array<TTLabel>>
  fetchLikeUsers
    (users: Array<TTUser>, uri: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchList
    (list: string): Promise<Error | TTList>
  fetchListBlocks
    (lists: Array<TTList>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchListFeeds
    (currentFeeds: Array<TTFeed>, list: string, replyFolding?: Array<number>, repostFolding?: Array<number>, otherFolding?: Array<number>, limit?: number, cursor?: string, direction?: TTDirection, checkIdentity?: (params: any) => boolean, repostMutes?: Array<TIRepostMuteSubject>): Promise<Error | undefined | string>
  fetchListItems
    (currentListItems: Array<TTListItem>, list: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchListMutes
    (lists: Array<TTList>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchLists
    (lists: Array<TTList>, actor: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchListsByUris
    (lists: string[]): Promise<TTList[]>
  fetchListsWithMembership
    (actor: string, limit?: number, cursor?: string): TIFetchListsWithMembershipResponse
  fetchLogAudit:
    (did: string) => Promise<Error | undefined | any>
  fetchMutingUsers
    (users: Array<TTUser>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchMyProfileLinks
    (): Promise<Error | Array<TTProfileLinkDraft>>
  fetchNotificationCount
    (): Promise<Error | number>
  fetchNotificationPreferences
    (): Promise<Error | TTNotificationPreferences>
  fetchNotifications
    (values: Array<TTNotificationGroup>, reasons?: Array<TTNotificationStrictReason>, limit?: number, cursor?: string): Promise<Error | { cursor?: string; newNotificationCount: number }>
  fetchOfficialBookmarks
    (currentOfficialBookmarks: Array<TTOfficialBookmark>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchOfficialFeedGenerators
    (): Promise<Error | Array<TTFeedGenerator>>
  fetchPopularFeedGenerators
    (currentValues: Array<TTFeedGenerator>, limit?: number, cursor?: string, term?: string): Promise<Error | undefined | string>
  fetchPostgate
    (this: TIAtpWrapper, post: string): Promise<Error | undefined | { uri: string; cid?: string; value: TIPostgate; }>
  fetchPosts
    (uris: Array<string>, noSanitize = false): Promise<Error | Array<TTPost>>
  fetchPostSearch
    (currentPosts: Array<TTPost>, q: string, params: TIPostSearch, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchPostThread
    (uri: string, depth?: number): Promise<Error | Array<TTPost>>
  fetchPreferences
    (): Promise<Error | Array<TTPreference>>
  fetchProfile
    (actor: string): Promise<Error | TTProfile>
  fetchProfiles
    (actors: string[]): Promise<Error | TTProfile[]>
  fetchQuoteMutes
    (): Promise<Error | Array<TIQuoteMuteSubject>>
  fetchQuoteReposts
    (currentPosts: Array<TTPost>, uri: string, limit?: number, sort?: "latest" | "top", cursor?: string): Promise<Error | undefined | string>
  fetchRecord
    (repo: string, collection: string, uri: string, cid?: string): Promise<Error | { uri: string; cid?: string; value: {} }>
  fetchRecords
    (repo: string, collection: string, limit?: number, cursor?: string, reverse?: boolean): Promise<Error | { cursor?: string; records: TICommonRecord[] }>
  fetchRelationships
    (actor: string, others?: string[]): Promise<Error | AppBskyGraphGetRelationships.OutputSchema["relationships"]>
  fetchRepo
    (repo: string): Promise<Error | {}>
  fetchRepostMutes
    (): Promise<Error | Array<TIRepostMuteSubject>>
  fetchRepostUsers
    (users: Array<TTUser>, uri: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchServiceAuth
    (aud: string, lxm?: string, exp?: number): Promise<Error | string>
  fetchServerInfo
    (): Promise<Error | TTServerInfo>
  fetchStarterPack
    (uri: string): Promise<Error | TIStarterPack>
  fetchStarterPacks
    (uris: Array<string>): Promise<Error | Array<TIStarterPack>>
  fetchStarterPackSharedUrl
    (starterPack: TIStarterPack): Promise<Error | string>
  fetchStarterPacksSearch
    (currentStarterPacks: Array<TIStarterPack>, q: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchSuggestedFollows
    (users: Array<TTUser> | Array<TTUser>, actor: string): Promise<Error | undefined>
  fetchSuggestions
    (dataRef: Array<TTUser>, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchTimeFeeds
    (oldPosts: Array<TTPost>, direction: "new" | "old", author: TTUser, limit?: number): Promise<Error | undefined | string>
  fetchTimeline
    (oldFeeds: Array<TTFeed>, replyFolding?: Array<number>, repostFolding?: Array<number>, otherFolding?: Array<number>, limit?: number, cursor?: string, direction?: TTDirection, repostMutes?: Array<TIRepostMuteSubject>): Promise<Error | undefined | string>
  fetchTimelineNewArrival
    (): Promise<Error | Array<TTFeed>>
    fetchTrendingTopics
    (this: TIAtpWrapper, viewer?: string, limit?: number): Promise<Error | AppBskyUnspeccedGetTrendingTopics.OutputSchema>
  fetchUserSearch
    (this: TIAtpWrapper, users: Array<TTUser>, q: string, limit?: number, cursor?: string): Promise<Error | undefined | string>
  fetchVideoLimits
    (): Promise<Error | TIVideoLimits>
  fetchWithoutAgent
    (this: TIAtpWrapper, params: { path: string; did: string; query: Record<string, any>; server?: string; method?: "blob" | "json", bearer?: boolean }): Promise<Error | Response | any | Blob>
  fetchWrapper
    (this: TIAtpWrapper, input: URL | RequestInfo, init?: RequestInit): Promise<Response>
  hasLogin
    (): boolean
  initOAuth
    (targetDid?: string, onSessionExpired?: () => void, onSessionRestored?: () => void): Promise<Error | TTSession | undefined>
  leaveChatConvo
    (convoId: string): Promise<Error | undefined>
  login
    (service?: string, identifier?: string, password?: string, authFactorToken?: string, onSessionExpired?: () => void): Promise<Error | undefined>
  logout
    ()
  muteChatConvo
    (convoId: string): Promise<Error | undefined>
  resumeSession
    (session: TTSession): Promise<Error | ComAtprotoServerGetSession.OutputSchema>
  signUp
    (service: string, email: string, handle: string, password: string, inviteCode?: string): Promise<Error | undefined>
  syncSession
    (session: TTSession): void
  unmuteChatConvo
    (convoId: string): Promise<Error | undefined>
  updateBlockToDisable
    (uri: string): Promise<Error | undefined>
  updateBlockToEnable
    (did: string): Promise<Error | string>
  updateChatConvoRead
    (convoId: string, messageId?: string): Promise<Error | TIChatConvo>
  updateCustomBookmarks
    (this: TIAtpWrapper, uri: string, cid?: string, tags?: Array<string>): Promise<Error | TTCidUri>
  updateDraft
    (this: TIAtpWrapper, id: string, draft: import("@atproto/api").AppBskyDraftDefs.Draft): Promise<Error | undefined>
  updateJwt
    (): Promise<Error | undefined>
  updateList
    (list: TTList, avatarBlobRef?: BlobRef): Promise<Error | undefined>
  updateListBlockToDisable
    (listUri: string): Promise<Error | undefined>
  updateListBlockToEnable
    (listUri: string): Promise<Error | string>
  updateListMuteToDisable
    (listUri: string): Promise<Error | undefined>
  updateListMuteToEnable
    (listUri: string): Promise<Error | undefined>
  updateMuteToDisable
    (did: string): Promise<Error | undefined>
  updateMuteToEnable
    (did: string): Promise<Error | undefined>
  updateNotificationPreferences
    (preferences: Partial<TTNotificationPreferences["preferences"]>): Promise<Error | TTNotificationPreferences>
  updateNotificationSeen
    (seenAtDate?: Date): Promise<Error | undefined>
  updatePinnedPost
    (uri?: string, cid?: string): Promise<Error | boolean>
  updatePostgate
    (this: TIAtpWrapper, post: string, allow: boolean, detachedEmbeddingUris?: Array<string>): Promise<Error | TTCidUri>
  updatePreferences 
    (preferences: Array<TTPreference>): Promise<Error | undefined>
  updateProfile
    (params: TTUpdateProfileParams): Promise<Error | undefined>
  updateProfileLinkRecords
    (links: Array<TTProfileLinkDraft>): Promise<Error | Array<TTCidUri>>
  updateQuoteMutes
    (subjects: Array<TIQuoteMuteSubject>): Promise<Error | TTCidUri>
  updateRecord
    (repo: string, collection: string, uri: string, record: { [k: string]: any }, validate?: boolean, swapCommit?: string, swapRecord?: string): Promise<Error | TTCidUri>
  updateRepostMutes
    (subjects: Array<TIRepostMuteSubject>): Promise<Error | TTCidUri>
  updateThreadgate
    (postUri: string, allowMention: boolean, allowFollower: boolean, allowFollowing: boolean, listUris?: Array<string>): Promise<Error | TTCidUri>
  updateThreadMuteToDisable
    (uri: string): Promise<Error | undefined>
  updateThreadMuteToEnable
    (uri: string): Promise<Error | undefined>
  updateStarterPack
    (starterPack: TIStarterPack): Promise<Error | undefined>
}
