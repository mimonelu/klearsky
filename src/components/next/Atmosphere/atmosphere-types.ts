// Atmosphere ポップアップで扱う種類と、対応するコレクション
// NOTICE: AppView（`app.bsky.unspecced.getAtmosphereRecordViews`）が表示用のデータを作れるコレクションに限る
// NOTICE: 発行元（`site.standard.publication`）は記事などと違ってブログそのもので、並べると軸が合わないため扱わない
export const ATMOSPHERE_TYPES: Array<{
  type: TTAtmosphereType
  collection: string
  icon: string
  label: string
}> = [
  {
    type: "article",
    collection: "site.standard.document",
    icon: "article",
    label: "atmosphereArticles",
  },
  {
    type: "gallery",
    collection: "social.grain.gallery",
    icon: "image",
    label: "atmosphereGalleries",
  },
  {
    type: "livestream",
    collection: "place.stream.livestream",
    icon: "video",
    label: "atmosphereLivestreams",
  },
]
