# Atproto Spaces（非公開データ）

AT Protocol に追加された、アクセス制御付きのデータの仕組み。旧称は permissioned data protocol。ブックマークや下書きのような個人用のデータ、限定公開のポスト、グループのフォーラムやチャットなどを想定している。

調査日: 2026-12-01（公開ベータの開始日）。仕様は変わりうるため、使う前に一次情報で確かめ直すこと。

> [!IMPORTANT]
> **Spaces を使うには OAuth の権限の変更が必須。** 今 Klearsky が要求している `transition:generic` では、space に一切アクセスできない（参照実装が意図して許可していない）。`client-metadata.json` の `scope` に `space:` の権限を追加し、既存のユーザー全員に再認可してもらう必要がある。パスワードでのログイン（アプリパスワード）では、権限に関係なく使えない。詳しくは [OAuth の権限](#oauth-の権限)。

## ひとことで

権限の仕組みだけでなく、非公開データの置き場所ごと新しく定めたプロトコル。既存の公開リポジトリのデータに後から権限を付けるものではない。Discord のサーバーにたとえると次のようになる。

- **箱**: space は、持ち主（authority の DID）、種類（space type）、名前（space key）で決まる入れ物
- **中身**: 持ち主のところには集まらない。各メンバーが自分の PDS に「その箱専用のリポジトリ」を持ち、自分の投稿はそこに書く
- **門番**: 持ち主の PDS が誰に読ませるかを決め、通行証（space credential）を発行する。他のメンバーの分を読む時は、通行証を各メンバーの PDS に見せる
- **自分の分**: 通行証なしで、自分のセッションで読み書きできる

| | 公開リポジトリ | space |
|---|---|---|
| リポジトリの数 | 1 人 1 つ | 1 人につき space ごとに 1 つ |
| 読める人 | 誰でも | 持ち主が許可した人 |
| 配信 | relay・firehose | なし（各 PDS から直接取る） |
| URI | `at://` | `at:space/` |

権限は 2 段ある。

- **持ち主 → ユーザー**: 誰がその箱を読めるか。持ち主が space の[ポリシー](#ポリシー)で決める
- **ユーザー → アプリ**: アプリがどの箱に触れてよいか。ユーザーが [OAuth の `space:` 権限](#oauth-の権限)で許可する

使い道の例: 自分だけの非公開ブックマーク（`personalspace`）、メンバー一覧で管理する限定グループ（`memberspace`）、外部のアプリが購読者かどうかを判断する有料記事（`managedspace`）

## 状況

- 2026-08-20 にアルファ、2026-12-01 に公開ベータを開始した。公開ベータは「実際のユーザーがいる本番アプリ向け」とされ、以後のプロトコル変更は最小限にするとしている
- 一般ユーザーへの紹介は 2027 年初頭から。正式版の時期は未定
- PDS の参照実装は 0.6.0 で対応した。Bluesky が運営する PDS も同時に更新され、`com.atproto.space.*` が応答することを確かめた（2026-12-01）
- 各アカウントの DID ドキュメントに鍵 `#atproto_kem` が追加される（PDS の移行処理で自動）
- Bluesky 本体（`app.bsky`）で何に使うかは発表されていない
- **暗号化ではなくアクセス制御**。PDS や許可されたアプリは中身を読める。E2EE は対象外

## 概念

- **Space**: authority（DID）、space type（NSID）、space key（`skey`）の 3 つで識別する
  - URI は `at:space/{authority}/{spaceType}/{skey}`。レコードは `at:space/{authority}/{spaceType}/{skey}/{authorDid}/{collection}/{rkey}`
  - `at://` 形式はない。authority と author にハンドルは使えない
- **Space type**: `"type": "space"` の Lexicon で宣言する。`key`、同意画面に出す `title`（`title:lang` で多言語）、想定するコレクションの一覧 `collections` を持つ。OAuth の同意の単位になる
- **Space repo**: アカウントごと・space ごとのリポジトリで、本人の PDS に置かれる。初回の書き込みで自動的に作られる（自分が authority の space だけは、先に `createSpace` で space を作っておく必要がある）。削除はなく、`clearRecords` で空にする
- **Space host**: authority の PDS。誰に読ませるかを決め、書き込んだアカウントの一覧（writer set）を持つ
  - writer set に入るのは **書き込んだことのあるアカウントだけ**。読めるだけのアカウントは、プロトコルの上では列挙されない
  - 基本の 3 ポリシー（後述）では、書き込み権限がなくても本人の space repo には書けてしまう。権限は writer set に載るかどうかだけを左右する。表示に何を含めるかはアプリが決める
- コミットは署名されず、MAC（HMAC）で改ざんを検出する。鍵の共有に `#atproto_kem` を使う
- レコードは 1 件 1 MiB まで。書き込みのレート制限は公開リポジトリとは別枠（`space-write-hour` / `space-write-day`）
- Blob は通常の `com.atproto.repo.uploadBlob` でアップロードし、読むときは `com.atproto.space.getBlob` を使う
- 公開リポジトリとは別物なので、space のコレクションは `describeRepo` に出ない（Collections 欄にも出ない）

## ポリシー

space の作成時にポリシーを指定する。すべての PDS が次の 3 種に対応する。

| ポリシー | 読める人 |
|---|---|
| `com.atproto.personalspace.policy` | authority 本人だけ（ブックマークや下書き向け） |
| `com.atproto.memberspace.policy` | PDS が管理するメンバー一覧に載った人 |
| `com.atproto.managedspace.policy` | 外部のアプリ（`managingApp`）に `checkAccess` で問い合わせて決める（フォロワー限定や有料購読向け） |

`memberspace` の設定項目:

- `publicRead`: 誰でも読める。delegation token が不要になる
- `publicWrite`: 誰の書き込みも writer set に載せる
- `allowedApps`: 読めるアプリを OAuth の client ID で限定する。指定すると client attestation が必須になる
- `publishPolicy` / `publishMembers`: ポリシー（`com.atproto.space.policy`）やメンバー一覧（`com.atproto.memberspace.member`）を、space を読める人に見えるよう、authority の space repo にレコードとして書き出す（一般公開ではない）。authority 以外の repo にある同じ型のレコードは信用しない

## 認証の流れ

- **自分の space repo**: ユーザーのセッションで自分の PDS を直接呼ぶ。追加の資格情報は要らない
- **他人の space repo**:
  1. 自分の PDS の `com.atproto.space.getDelegationToken` で delegation token を得る（1 回限り、既定 60 秒。OAuth の `read` 権限が必要）
  2. space host の `com.atproto.space.authorizeSpaceSync` に、token と P-256 の `did:key`（`credentialKey`）を渡す。必要なら client attestation も渡す
  3. space credential（JWT、既定 10 分、最大 60 分、何度でも使える）を受け取る
  4. 各メンバーの PDS に `Authorization: Atproto-Space-Credential <credential>` と `Atproto-Space-Audience: <repo の DID>` を付け、2 つのヘッダーに RFC 9421 の HTTP Message Signature（`ecdsa-p256-sha256`、`credentialKey` の秘密鍵）を添えて読む。space host への要求（`listWriters` など）では、Audience に authority の DID を入れる
- space credential で `getRecord` `getLatestCommit` `getRepo` `listRepoOps` を呼ぶ時は、`Accept-Signature` ヘッダーで MAC を要求しないとエラーになる（使い捨ての P-256 公開鍵を `did:key` で送る）。`listRecords` は MAC の対象外
- 書き込みは本人のセッションでしか行えない（space credential では書けない）
- **アプリパスワードは使えない**。フルパスワードのセッションは PDS によっては通るが、非推奨で廃止予定
- **client attestation** は、client ID の JWKS で署名した JWT。鍵を公開する機密クライアント（confidential client）しか作れない

## OAuth の権限

```
space:<spaceType>[?authority=<did>][&skey=<skey>][&collection=<nsid>...][&action=<action>...][&manage=<op>...]
```

| パラメーター | 既定値 | 値 |
|---|---|---|
| `spaceType` | 必須 | space type の NSID、または `*` |
| `authority` | `self`（ユーザー自身） | DID、`self`、`*` |
| `skey` | `*` | space key、`*` |
| `collection` | space type の `collections` | NSID、`*` |
| `action` | `read` `create` `update` `delete` | `read_self` `read` `create` `update` `delete` |
| `manage` | なし | `create` `update` `delete`（space 自体の作成・設定変更・削除） |

- `read` は space 全体を読む権限で、delegation token の取得を含む。`read_self` は自分の repo だけで、token を取れない
- 読み取りはコレクションで絞れない（space 単位で全部か無しか）
- `authority` の既定は `self`。他人の space を読むには DID か `*` の指定が要る
- `spaceType=*` は permission set に入れられず、単独のスコープとしてだけ要求できる。`*` には `collections` がないので、`collection` を書かない限り書き込み先がない。`spaceType` と `authority` の両方を `*` にすると、同意画面で強い警告が出る
- 例
  - `space:*?authority=*&action=read_self`: 自分の space をすべて列挙し、自分の repo を読む
  - `space:com.example.forum?authority=*&action=read`: 参加しているフォーラムを読むだけ
- permission set（`include:`）でまとめて要求できる。Colibri は独自の permission set（`include:social.colibri.beta.permission*`）を要求している（中身は未確認）
- **`transition:generic` では space にアクセスできない**。`@atproto/oauth-scopes` 0.6.0 は、`transition:generic` が permissioned data より前のものだとして、space の権限を何も追加しない。`space:` の権限を明示して要求する必要がある

## API

Lexicon は `com.atproto.space.*`、`com.atproto.memberspace.*`、`com.atproto.managedspace.*`、`com.atproto.personalspace.*`。

クライアントが自分の PDS に対して呼ぶもの:

- space の管理: `createSpace` `getSpace` `updateSpace` `deleteSpace` `listSpaces`
  - `listSpaces` が返すのは、**自分が書き込んだか authority である space だけ**。招待されているがまだ書いていない space は見つからない。招待の受け渡しはアプリ側の仕組みに頼る
- レコード: `createRecord` `putRecord` `deleteRecord` `applyWrites` `clearRecords` `getRecord` `listRecords` `getBlob` `listBlobs`
- 同期: `getRepo`（STAR 形式）`getLatestCommit` `listRepoOps`
- 資格情報: `getDelegationToken`
- メンバー管理（`memberspace`、authority のみ）: `putMembers` `removeMembers` `listMembers`
- 移行: `exportSpaceMeta` `importSpaceMeta` `importRepo`

space host に対して呼ぶもの: `authorizeSpaceSync` `listWriters` `removeWriter`

サーバー間の通知: `notifyRepoUpdate`（PDS → space host）、`notifySpaceUpdate` と `confirmRegistration`（space host → 同期サービス）、`notifyCredentialsRevoked`、`managedspace.checkAccess`

## モデレーション

- ラベルは space の中に `com.atproto.label.record` のレコードとして書く。別の space のレコードを指すラベルは無視する
- authority は `!takedown` ラベルでコンテンツを取り除ける。クライアントはこれを尊重する
- 公開のラベラーは、非公開の space のレコードに公開ラベルを付けない（存在自体が漏れるため）
- 停止・削除されたアカウントのデータは表示しない。authority が停止されると、その space 全体が止まる（削除ではないので、データは消さなくてよい）
- space が削除されたら（`SpaceDeleted`）、手元のコピーを消す

## SDK

- `@atproto/api` 0.32.11 で `com.atproto.space.*` などの型とメソッドが入った（Klearsky は 0.32.3）。PDS を呼ぶだけなら使えるが、space credential の取得、HTTP 署名、MAC の検証は含まれない
- `@atproto/lex-space` 0.1.0 は、`@atproto/lex` の `Client` を前提とする高水準の SDK
  - `SpaceClient`（読み書き）、`SpaceReader`（読み取り）、`SpaceManager`（管理）、`listSpaces`
  - 資格情報の取得と更新、送り先の振り分け、MAC の検証を受け持つ
  - `engines` は Node.js 22 以上。ブラウザで動くかは明記されていない
- `jetstream-spaces`（Go）は、space の更新をまとめて流すサーバー向けのサービス。ブラウザ向けではない
  - アプリが自前で動かし、自分のユーザーから借りた読み取り権限で、そのユーザーが読める space だけを流す。Bluesky が運営する公開の Jetstream（firehose）には space のデータは流れない
- space 全体を集約する relay や firehose はない。各メンバーの PDS から取ってくる

## Klearsky で使う場合

ひとことで言うと、**ユーザーが Spaces に書いた自分のデータを読み書きできる**。他のメンバーのデータは扱わない。

### 方針: 他のメンバーのデータは読まない

扱うのはユーザー自身の space repo だけにする（2026-12-01 決定）。他のメンバーの repo を読むには次のすべてが要り、コストが高すぎるため。

- 通行証の取得と更新（delegation token の交換、使い捨ての P-256 鍵の生成）と、リクエストごとの RFC 9421 の署名
- 1 件ずつの取得での MAC の要求（`Accept-Signature`）
- writer set のメンバーの PDS を 1 つずつ巡回すること。大きな space をブラウザだけで扱うのは現実的でない。更新の通知を受けるにはサーバーが要るので、ブラウザでは定期的な再取得になる
- 誰に何を見せるかという、アプリの層の取り決め（space 内に書き出されたメンバー一覧など）の理解

加えて、`allowedApps` を指定した space はそもそも読めない。Klearsky は公開クライアント（`token_endpoint_auth_method: none`）なので client attestation を作れない。`managedspace` は管理アプリの判断次第になる。

この方針なら `@atproto/lex-space` は要らない。`listSpaces` と自分の repo の読み書きは、`@atproto/api`（0.32.11 以降）の Agent でユーザーの PDS を呼ぶだけで済む。lex-space は `@atproto/lex` の `Client` が前提で、入れると API クライアントが 2 系統になる。

### 要件と制約

- **OAuth でログインした時だけ使える**。パスワードでのログインでは使えない
- **OAuth の権限の変更が必須**。`client-metadata.json` の `scope` に `space:` の権限を追加する（今は `atproto transition:email transition:generic transition:chat.bsky` で、どれも space に届かない）。既存のユーザー全員に再認可が必要
- 自分の repo だけなら `read_self` で足り、`read` は要らない。`space:*?authority=*&action=read_self` で、すべての space の列挙と自分の repo の読み取りができる。ただし `spaceType` と `authority` がともに `*` なので、同意画面で警告が出る。書き込むには space type を具体的に指定する。自分が authority の space を新しく作るには `manage=create` も要る
- `listSpaces` に出るのは、自分が書き込んだか authority である space だけ。招待されただけの space は列挙できない
- **他のユーザーがどの space にいるかは知る手段がない**（プロフィールページなどに出せない）。`listSpaces` は認証したアカウント自身の分しか返さず、他人を指定する手段がない。逆に、ある space に誰がいるかは writer set や space 内に書き出されたメンバー一覧でわかるが、その space の URI を知っていて、通行証を得られる（普通はメンバーである）ことが前提になる。ネットワーク全体の space の一覧もない（relay がないため）。わかるのは、公開リポジトリのレコードから「そのアプリを使っている」ことまで（Collections 欄）
- CORS: Bluesky の PDS は space のメソッドに `access-control-allow-origin: *` を返す（GET で確認、プリフライトは未確認）。他の PDS は未確認
- 中身を意味のある形で表示するには、space type ごとの Lexicon を理解する必要がある。汎用に見せられるのはレコードの生データ程度

## 未確認

- Bluesky 以外の PDS（Blacksky、Eurosky など）の対応時期と CORS
- Bluesky 本体が space を何に使うか

## 一次情報

- 提案（仕様の本体）: https://github.com/bluesky-social/proposals/tree/main/0016-permissioned-data
- 仕様: https://atproto.com/specs/space 、https://atproto.com/specs/permission
- ガイド: https://atproto.com/guides/spaces 、https://atproto.com/guides/spaces-data 、https://atproto.com/guides/space-sync
- アルファの告知: https://atproto.com/blog/atproto-spaces-alpha
- 公開ベータの告知: https://atproto.com/blog/getting-ready-for-the-spaces-public-beta
- モデレーション: https://atproto.com/blog/moderation-in-spaces
- Lexicon: `bluesky-social/atproto` の `lexicons/com/atproto/space/` ほか
- SDK: `bluesky-social/atproto` の `packages/lex/lex-space/README.md`
