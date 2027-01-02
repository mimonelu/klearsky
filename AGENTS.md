# AGENTS.md

リポジトリルートに @AGENTS.local.md が存在する場合、作業開始前に読むこと。
開発環境や個人の作業方法に応じた指示を追加できる。

Klearsky は AT Protocol（Bluesky）向けの Web クライアント（Vue 3 + TypeScript + Vite の SPA）。
対外向けの説明は `README.md` / `README_JA.md` を参照。

## コマンド

| コマンド | 用途 |
|---|---|
| `npm run dev` | 開発サーバー（http://127.0.0.1:5173/）。OAuth のリダイレクト先が `127.0.0.1` のため、`localhost` ではログイン状態を共有しない |
| `npm run type-check` | 型チェック（`vue-tsc --build`）。**変更後は必ず実行** |
| `npm run build` | 型チェック＋本番ビルド（出力先は `docs/`） |
| `npm run lint` | ESLint（チェックのみ） |
| `npm run lint:fix` | ESLint（`--fix` はファイルを書き換えるため、ユーザーの許可なく使わない） |

- Node.js v22.23.4（`.nvmrc` で管理）
- 自動テストはない。検証は型チェックと実機確認で行う

## ブランチ・コミット

- PR のベースブランチは `staging`。`main` への push で Cloudflare Pages（本番）と GitHub Pages に、`staging` への push で Cloudflare Pages（ステージング）にデプロイされる
- リリース作業は `release/vX.Y.Z`、緊急修正は `hotfix/vX.Y.Z` ブランチ
- コミットメッセージは日本語 1 行。`Co-Authored-By` は付けない
- イシュー対応は番号を先頭に付ける（例: `#52 動画再生開始時に最高画質を選択するよう変更`）

## ディレクトリ

| パス | 内容 |
|---|---|
| `src/composables/atp-wrapper/` | AT Protocol API ラッパー。`create/` `delete/` `fetch/` `update/` `chat/` `session/` に 1 関数 1 ファイルで配置し、`index.ts` でクラスに束ねる |
| `src/composables/main-state.ts` | グローバル状態 `state`（`reactive`）。コンポーネントからは `inject("state")` で取得 |
| `src/composables/main-state/` | 状態のサブマネージャー（`MySession`, `MyChat`, `MyFeeds` 等のクラス） |
| `src/composables/main-view/` | `MainView.vue` のロジック（認証・起動・ナビゲーション等） |
| `src/composables/util/` | 汎用ユーティリティ。`Util` として集約 |
| `src/components/` | UI コンポーネント。新規機能は `components/next/<機能名>/` に置く |
| `src/views/` | ページ（ルーティングは `src/router/index.ts`、hash history） |
| `src/@types/` | アンビエント型定義（import 不要のグローバル型） |
| `src/translations/` | i18n（`ja`, `en`, `fr`, `ko`, `de`） |
| `src/consts/` | 定数・設定値の JSON |
| `src/worker/` | SharedWorker（タブ間セッション同期） |
| `dev-docs/` | 開発ドキュメント（下記索引） |
| `docs/` | **ビルド出力先（gitignore 対象）。ドキュメントを置かないこと** |

## コーディング規約

- 既存コードのスタイルに合わせる: インデント 2 スペース、ダブルクォート、セミコロンなし、関数名と `(` の間にスペース（`function foo ()`）
- Vue は `<script lang="ts" setup>`。`$t` と `state` は `inject` で取得する
- グローバル型は `src/@types/` に置き、型名に `TT` / `TI` プレフィックスを付ける
- `.d.ts` では top-level `import` を使わず、`import("@atproto/api").Foo` のようにインラインで参照する（top-level import はファイルをモジュール化してグローバル型が壊れる）。パッケージの `exports` にないサブパス（`@atproto/api/dist/...` 等）はエラーにならず `any` に化けるので使わない
- atp-wrapper の関数は第 1 引数に `this: TIAtpWrapper` を取る。エラーは throw せず `Error` を返す
- `main-state.ts` には状態の定義と初期化以外を書かない。ロジックは `main-state/` や `util/` に切り出す
- 文言を追加するときは全言語の翻訳ファイルにキーを追加する。訳文は短く（"This is" 等の冗長表現を避ける）

## ドキュメント索引（`dev-docs/`）

作業対象に関係するものを着手前に読むこと。

- [features/oauth.md](dev-docs/features/oauth.md) — OAuth ログイン・パスワード認証のトークン更新・セッション管理・マルチアカウント
- [features/chat.md](dev-docs/features/chat.md) — チャットの構成、`getLog` による新着監視、カーソル管理
- [features/post-draft.md](dev-docs/features/post-draft.md) — ポスト下書きと IndexedDB メディアストア、送信ポップアップのポスト言語（設定と分ける理由、言語のない下書きの扱い）
- [features/profile-links.md](dev-docs/features/profile-links.md) — プロフィールリンクの保存手順、死にレコード、favicon とタイトル候補の取得。プロフィール更新処理を変更する時にも読む
- [features/search.md](dev-docs/features/search.md) — 投稿検索の現状実装と searchPostsV2 移行の検討、日本語のみのクエリーで OR が効かないサーバー側の挙動
- [features/service-status.md](dev-docs/features/service-status.md) — Bluesky 公式のステータスページの監視、障害表示の条件、ログイン画面での表示、実機確認の方法
- [features/stale-response.md](dev-docs/features/stale-response.md) — 遷移後に届いた古いレスポンスの破棄（世代番号）。非同期で画面の状態を書き換える処理を追加・変更する時に読む
- [features/post-embed.md](dev-docs/features/post-embed.md) — ポストの embed（View と生レコード、引用先）の読み方と `__custom` の扱い。ポストの添付や引用の処理を追加・変更する時に読む
- [features/feed-reason.md](dev-docs/features/feed-reason.md) — フィードの `reason`（リポストとピン留めのユニオン）の判定と格納先。フィードのリポスト判定を追加・変更する時に読む
- [features/feed-merge.md](dev-docs/features/feed-merge.md) — フィードのマージ（`mergeFeeds`）の欠落判定、既存項目の更新、残る制限。フィードの取得やマージの処理を追加・変更する時に読む
- [features/repost-mute.md](dev-docs/features/repost-mute.md) — リポストミュート・引用リポストミュートの保存先と判定、公式の範囲指定ミュートを使わない理由
- [features/collections.md](dev-docs/features/collections.md) — プロフィールの Collections 欄（リポジトリのコレクションを NSID のドメインごとに列挙）、既定で閉じる理由、リンク先とアイコンにアカウントを使う理由
- [features/atmosphere.md](dev-docs/features/atmosphere.md) — プロフィールの Atmosphere（記事・ギャラリー・配信のポップアップ）、`unspecced` の表示用データの取得、並び順、対象の種類と発行元を出さない理由。Atmosphere の表示を変更する時に読む
- [features/memory.md](dev-docs/features/memory.md) — メモリ使用量の計測手順と結果の読み方、リアクティブの依存の内訳、動画の再生器のコスト。メモリ削減の効果を確かめる時と、動画の再生処理を変更する時に読む
- [features/video-upload.md](dev-docs/features/video-upload.md) — 動画のアップロード（`createVideo`）のトークン、本文の読み方、失敗の理由の表示、処理済みの動画（409）。動画の投稿処理を変更する時に読む
- [features/font.md](dev-docs/features/font.md) — 全体のフォントの指定順序、日本語表示時だけの和文フォント、欧文に Inter を使わない理由。フォントの指定を変更する時に読む
- [features/view-count.md](dev-docs/features/view-count.md) — 自分のポストの閲覧数（`viewCount`）の返り方、表示位置と条件、省かれた応答での値の扱い。閲覧数の表示を変更する時に読む
- [features/link-card.md](dev-docs/features/link-card.md) — リンクカードの Atmosphere レコードの参照（`associatedRefs`）を投稿時に書く理由と取得元、発行元へのリンクで standard.site の欄を出さない条件、表示側で返る項目。リンクカードの作成や表示を変更する時に読む
- [features/did-resolution.md](dev-docs/features/did-resolution.md) — 他のユーザーの DID の解決（監査ログと外部リゾルバ）、所属 PDS の取り出し方、did:web を自前で解決しない理由。DID や所属 PDS を扱う処理を変更する時に読む
- [features/my-lists.md](dev-docs/features/my-lists.md) — マイリストの取得方法（まとめての取得と個別の取得の使い分け）、取得に失敗して欠けた一覧の扱いとタブ間の共有。マイリストの取得や共有を変更する時に読む
- [features/image-popup.md](dev-docs/features/image-popup.md) — 画像ポップアップの拡大（マウスは原寸表示、タッチはブラウザ標準のピンチ）、ピンチを自前で実装しない理由、viewport でズームを禁止しない理由。画像ポップアップの操作や viewport の指定を変更する時に読む
- [references/atproto-spaces.md](dev-docs/references/atproto-spaces.md) — Atproto Spaces（非公開データ）の仕組み、OAuth の権限（今の権限では使えず、変更が必須）、Klearsky で使う場合の方針（自分のデータだけを扱う）と制約。非公開データや `space:` の権限を扱う時に読む

## ドキュメントの更新ルール

- `dev-docs/` は AI が管理する
- 設計判断や注意点など、コードから読み取れない知見は `dev-docs/` に残す
- 実装の細部は書かない。コードを読めば分かる
- 作業メモにしない。実機確認の状況（どのブラウザで確認済み・未確認か）や調査の経過は書かず、結論と理由だけを残す
- 機能ごとの実装メモは `features/` に置き、本ファイルの索引に追記する。外部仕様の調査結果そのものは置かず、Klearsky に関わる判断や注意点だけを残す
- 未実装の機能に関わる外部仕様の調査結果は `references/` に置き、本ファイルの索引に追記する。調査日を明記し、Klearsky で使う場合の要件と制約を添える。実装したら、判断や注意点を `features/` に移す
- 本ファイルには全作業で必要な情報だけを書き、詳細は `dev-docs/` に分離する
