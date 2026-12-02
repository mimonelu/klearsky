type TTSetting = {
  actorStatusLiveDisplay?: boolean
  atprotoProxyAppBsky?: string
  autoTranslation?: boolean
  autoTranslationIgnoreLanguage?: string
  backgroundImage?: string
  backgroundOpacity?: number
  chatFetchInterval?: number
  collectionsDisplay?: boolean
  colorTheme?: string
  contentLanguages?: Array<string>
  disableActionViaRepost?: Array<string>
  feedSearchKeywordHistory?: Array<string>
  fontAntialiasing?: boolean
  fontKerning?: boolean
  fontSize?: string
  globallineContentLanguages?: Array<string>
  globallineFollowersCountThreshold?: string
  globallineLayout?: "post" | "slim"
  globallinePostTypes?: Array<string>
  globallineSkipPostHasNoLanguage?: boolean
  hideNotificationBadge?: boolean
  hideNumberOfReaction?: boolean
  imageAutoPlay?: boolean
  imageFolding?: "none" | "recommended" | "all"
  imageMaxHeightRatio?: number
  lightning?: string
  linkcardEmbeddedControl?: Array<string>
  linkcardLayout?: "none" | "horizontal" | "vertical"
  mainAreaOpacity?: number
  myWords?: Array<string>
  notificationFetchInterval?: number
  postAnonymization?: boolean
  postLanguages?: Array<string>
  postSearchKeywordHistory?: Array<string>
  replyFolding?: Array<number>
  repostFolding?: Array<number>
  otherFolding?: Array<number>
  serviceStatusFetchInterval?: number
  starterPackSearchKeywordHistory?: Array<string>
  timeControl?: string
  timelineFetchInterval?: number
  uiLanguage?: string
  userSearchKeywordHistory?: Array<string>
  videoPreload?: "none" | "metadata"
  videoQuality?: "high" | "auto"
  wordMute?: Array<TIWordMute>
  [k: string]: any
}
