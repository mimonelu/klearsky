# Atmosphere

プロフィールページで、対象アカウントの記事（Standard.site）・ギャラリー（Grain）・配信（Streamplace）をポップアップに一覧するもの（#138）。

> [!IMPORTANT]
> 表示用のデータの取得に `unspecced` の API（`app.bsky.unspecced.getAtmosphereRecordViews`）を使う。予告なく変わったり廃止されたりしうるため、将来の改修が前提になる。

## 構成

- `src/components/next/Atmosphere/AtmospherePopupTriggerList.vue` — プロフィールの Collections 欄の上に置く、種類ごとのボタン
- `src/components/next/Atmosphere/AtmospherePopup.vue` — 押したボタンの種類の一覧
- `src/components/next/Atmosphere/AtmosphereCard.vue` — 一覧の 1 件のカード
- `src/components/next/Atmosphere/atmosphere-types.ts` — 種類と、対応するコレクション
- `src/composables/atp-wrapper/fetch/fetch-atmosphere-record-views.ts` — 表示用のデータの取得

## ボタン

- 記事・ギャラリー・配信の 3 つを常に出し、そのアカウントが持たない種類は押せない状態にする。1 つだけだと見た目がさみしいため。どの種類も持たないアカウントには枠ごと出さない
- 持っているかは、プロフィール表示時に取得済みのコレクション一覧（`profile.__repo.collections`）でわかる。追加の通信はない
- Collections 欄の中ではなく外に置く。欄の中では、欄を開かないと届かず、開閉の状態も記憶されてしまうため

## 取得

1. 押されたボタンの種類のコレクションだけ、レコードの一覧（`com.atproto.repo.listRecords`）を 25 件ずつ取る
2. その URI を `getAtmosphereRecordViews` に渡して表示用のデータにする（1 回 25 件まで）。AppView が表示用の形にして返すため、サービスごとのレコードの解釈は持たない
3. 一覧の最後まで、スクロールで続きを取得する

- `@atproto/api` に型とメソッドがないため、XRPC を直接呼ぶ。表示用のデータの型は `app.bsky.embed.external` の `viewArticle` などを使う
- ログインが必要。段階公開の制限（フィーチャーゲート）はない（2026-12-02 確認）

## 並び順

- 新しい順。並び順を指定する手段はなく、表示用のデータは渡した順に返り、レコードの一覧はレコードキーの降順になる
- レコードキーは普通作成時刻から作られるため新しい順になるが、公開日時の順とは限らない（他のブログから移した記事など）

## 対象の種類

- 対象の種類は固定で持つ。AppView が表示用のデータを作れるのが、記事・発行元・ギャラリー・配信だけのため。AppView が対応する種類を増やしたら追従する
- 発行元（`site.standard.publication`）は出さない。記事などと違ってブログそのもので、並べると軸が合わないため。記事の表示用のデータには発行元の情報が入っている
- 発行元の「発見用フィードに出さない」設定（`showInDiscover`）は見ない。本人のプロフィールでの一覧は発見に当たらないため
- 記事とギャラリーに、非公開や下書きを表す項目はない

## カード

- 押すとサービスのページ（表示用のデータの `uri`）を別タブで開く。メニューは持たない
- デザインは仮。表示用のデータに入る項目と仮で出している項目は #138 のコメントにまとめてある
- 提供元のドメイン（`providerId`）は `@atproto/api` の型にないが、応答には入る（2026-12-02 確認）
- ギャラリーの画像（`items`）は AppView が選んだ数枚だけで、全部ではない

## 出さないもの

- AppView が表示用のデータを返さないもの（削除・停止されたアカウント、ブロック関係、テイクダウンなど）。空のオブジェクトとして返る
- ラベル設定で非表示またはぼかし対象のもの。レコードの自己ラベルもある。ぼかして表示する仕組みはカードのデザインと合わせて検討する
