// Atmosphere ポップアップで扱う種類（記事・ギャラリー・配信）
type TTAtmosphereType = "article" | "gallery" | "livestream"

// Atmosphere のレコードの表示用データ（`app.bsky.unspecced.getAtmosphereRecordViews` の `view`）
type TTAtmosphereView =
  | import("@atproto/api").$Typed<import("@atproto/api").AppBskyEmbedExternal.ViewArticle>
  | import("@atproto/api").$Typed<import("@atproto/api").AppBskyEmbedExternal.ViewArticlePublication>
  | import("@atproto/api").$Typed<import("@atproto/api").AppBskyEmbedExternal.ViewGallery>
  | import("@atproto/api").$Typed<import("@atproto/api").AppBskyEmbedExternal.ViewLivestream>

// `app.bsky.unspecced.getAtmosphereRecordViews` の結果の 1 件
// NOTICE: 表示できないレコードは空のオブジェクトになる
type TTAtmosphereRecordView = {
  view?: TTAtmosphereView
  associatedRefs?: Array<{ uri: string, cid: string }>
  associatedRecords?: Array<unknown>
}
