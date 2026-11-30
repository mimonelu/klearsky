# DID の解決と所属 PDS

他のユーザーの DID は、did:plc なら plc.directory の監査ログから、それ以外なら外部リゾルバ（`dev.uniresolver.io`）から解決する（`fetchLogAudit`）。結果はハンドル履歴の表示、所属 PDS への直接アクセス（`fetchWithoutAgent`）、動画の Blob 取得に使う。

## 所属 PDS の取り出し

- `Util.getPdsEndpoint` に集約している。監査ログ、外部リゾルバの応答（`didDocument` を持つ）、DID ドキュメントそのもののどれでも受け取れる
- DID ドキュメントの `service` の順序は保証されない。先頭を使わず、ID（`#atproto_pds` または `<DID>#atproto_pds`）と型（`AtprotoPersonalDataServer`）で探す
- 監査ログは、無効化された操作を除いた最新の操作から読む。旧形式の作成操作（`type: "create"`）は `services` ではなく `service` に URL を持つ
- 自分のセッションの PDS の URL（`__pdsUrl`）も、getSession の `didDoc` から同じ関数で取り出す。@atproto/api が `persistSession` に渡すセッションには `didDoc` がないため、値が入るのは自動ログイン時（resumeSession の応答）だけ

## 取得の重複

結果はキャッシュする。加えて、同じ DID の取得が進行中ならその結果を共有する。プロフィールの表示時（ハンドル履歴と最終アクティビティ日時の取得）や、同じ人の動画が並んだ時に、同時に呼ばれるため。

## did:web を自前で解決しない理由（#67 で保留）

- ブラウザから `/.well-known/did.json` を取得するには、did.json 側で CORS が許可されている必要がある。Bluesky 自身のサービスは許可しているが、フィードジェネレーターなどには許可していないものが多い。アカウントでも許可されている保証はない
- fetch では、CORS で拒否されたのか通信障害なのかを区別できない
- 許可していないアカウントのために外部リゾルバを予備として残すことになり、外部依存を排除できない
- `com.atproto.identity.resolveDid` は AppView が未実装（501）で、代わりにならない（2026-11 時点）
- 再検討する場合の注意
  - 404 や HTML が返った場合（存在しない URL にトップページを返すサイトがある）は失敗として扱う。外部リゾルバでも結果は同じなので頼らない
  - `id` が DID と一致するかを確かめる
  - リダイレクトは、公式のリゾルバに合わせて追わない
