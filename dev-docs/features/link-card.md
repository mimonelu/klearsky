# リンクカードと Atmosphere レコード

リンク先に対応する Atmosphere レコード（Standard.site の記事 `site.standard.document` と発行元 `site.standard.publication` など）があると、AppView はリンクカードの View に記事の情報を付けて返す（#128、#133）。

## 付く条件

ポストのレコードの `external.associatedRefs` に、レコードの参照（strongRef）を書いたポストだけに付く。書かないと、同じ記事のリンクでも普通のリンクカードになる。どのクライアントで見ても同じ。

## 投稿時の参照の取得

cardyb の `/v1/extract`（OGP の取得に使っているもの）が返す `associated_refs` をそのまま書いている。`getEmbedExternalView` の `associatedRefs` と同じ参照が返り、対応するレコードが無いページでは `null` になる。

公式の `app.bsky.embed.getEmbedExternalView` は使っていない。記事レコードの AT URI（ページの HTML の `<link rel="site.standard.document">` などにある）を呼び出し側で渡す必要があり、URL だけでは空の応答になる。ブラウザーで動く Klearsky は他サイトの HTML を読めない。cardyb の応答は公開仕様ではないため、形が変わる可能性がある。

アクターステータスのリンクカードにも同じ参照を書いている。

## 表示側で返る項目（2026-11-30 時点）

- ポストの取得では `viewExternal` に `createdAt`、`readingTime`、`source`（発行元の名前・アイコン・テーマ色）、`associatedProfiles` などが返る。テーマ色と `updatedAt` は無いことがある
- レキシコンには `view.data`（記事・発行元・ギャラリー・ライブ配信のユニオン）があるが、ポストの取得ではまだ返らない。`getEmbedExternalView` と cardyb では返る
- `title` と `description` は、ポストのレコードではなく記事レコードの値で返る
