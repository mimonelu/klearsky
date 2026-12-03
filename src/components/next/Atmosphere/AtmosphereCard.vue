<script lang="ts" setup>
import { computed, inject } from "vue"
import { format } from "date-fns/format"
import LabelTags from "@/components/buttons/LabelTags.vue"
import LazyImage from "@/components/images/LazyImage.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"
import { useSafeExternalUrl } from "@/composables/util/use-safe-external-url"

const props = defineProps<{
  view: TTAtmosphereView
}>()

const $t = inject("$t") as Function

// 件名と説明文の最大文字数。リンクカードの OGP と同じ値
// NOTICE: レキシコンに上限がないため、極端に長いものの描画の負担を防ぐ
const MAX_TITLE_LENGTH = 300
const MAX_DESCRIPTION_LENGTH = 1000

// ギャラリーの画像の最大枚数
const MAX_GALLERY_IMAGES = 3

const { onClickExternalLink } = useSafeExternalUrl()

// 記事は推薦の数、ギャラリーはお気に入りの数
const likeCount = computed((): undefined | number => {
  if (
    props.view.$type === "app.bsky.embed.external#viewArticle" ||
    props.view.$type === "app.bsky.embed.external#viewGallery"
  ) {
    return props.view.likeCount
  }
  return undefined
})

// ギャラリーの画像。AppView が選んだ数枚だけが入る
const galleryImages = computed((): Array<{ thumbnail: string, alt?: string }> => {
  if (props.view.$type !== "app.bsky.embed.external#viewGallery") {
    return []
  }
  return (props.view.items ?? [])
    .filter((item): item is { thumbnail: string, alt?: string, $type: string } => {
      return typeof (item as { thumbnail?: unknown }).thumbnail === "string"
    })
    .slice(0, MAX_GALLERY_IMAGES)
})

// 記事はカバー画像、配信はサムネイル
const image = computed((): undefined | string => {
  if (
    props.view.$type === "app.bsky.embed.external#viewArticle" ||
    props.view.$type === "app.bsky.embed.external#viewLivestream"
  ) {
    return props.view.image
  }
  return undefined
})

const labels = computed((): undefined | Array<TTLabel> => {
  return props.view.labels as undefined | Array<TTLabel>
})

const livestream = computed(() => {
  return props.view.$type === "app.bsky.embed.external#viewLivestream"
    ? props.view
    : undefined
})

// URL をドメインの前・ドメイン・ドメインの後に分ける。ドメインだけ目立たせるため
// NOTICE: 実際に開く URL と同じ解釈にするため、元の文字列ではなく `URL` で正規化した URL を分ける
// 元の文字列を正規表現で分けると、`\` や `@` を含む URL でブラウザが開くホストと異なる部分を目立たせてしまう
function splitUrl (uri?: string): undefined | { before: string, host: string, after: string } {
  const href = Util.safeExternalUrl(uri)
  const url = href != null ? Util.safeUrl(href) : undefined
  if (url == null || url.hostname === "") {
    return
  }
  const userInfo = url.username !== ""
    ? `${url.username}${url.password !== "" ? `:${url.password}` : ""}@`
    : ""
  const before = `${url.protocol}//${userInfo}`
  const after = `${url.port !== "" ? `:${url.port}` : ""}${url.pathname}${url.search}${url.hash}`

  // 組み立て直した結果が正規化した URL と一致しなければ分けない
  if (`${before}${url.hostname}${after}` !== url.href) {
    return
  }
  return { before, host: url.hostname, after }
}

const urlParts = computed(() => splitUrl(props.view.uri))

// 記事の発行元
const publisher = computed(() => {
  return props.view.$type === "app.bsky.embed.external#viewArticle"
    ? props.view.publisher
    : undefined
})

const title = computed(() => truncate(props.view.title, MAX_TITLE_LENGTH))
const description = computed(() => truncate(props.view.description, MAX_DESCRIPTION_LENGTH))
const publisherTitle = computed(() => truncate(publisher.value?.title, MAX_TITLE_LENGTH))
const publisherDescription = computed(() => truncate(publisher.value?.description, MAX_DESCRIPTION_LENGTH))

function truncate (text: unknown, maxLength: number): string {
  return typeof text === "string" ? Util.unicodeSubstring(text, 0, maxLength) : ""
}

function formatDate (value?: string): string {
  if (value == null) {
    return ""
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : format(date, "yyyy/MM/dd HH:mm")
}
</script>

<template>
  <div class="atmosphere-card">
    <!-- コンテンツ -->
    <a
      class="atmosphere-card__content"
      :href="Util.safeExternalUrl(view.uri)"
      rel="noreferrer"
      target="_blank"
      @click="onClickExternalLink($event, view.uri)"
    >
      <!-- 画像 -->
      <LazyImage
        v-if="image"
        class="atmosphere-card__image"
        :src="image"
        alt=""
      />

      <!-- ギャラリーの画像 -->
      <div
        v-if="galleryImages.length > 0"
        class="atmosphere-card__images"
      >
        <LazyImage
          v-for="galleryImage, index of galleryImages"
          :key="index"
          :src="galleryImage.thumbnail"
          :alt="galleryImage.alt"
        />
      </div>

      <!-- 本文 -->
      <div class="atmosphere-card__body">
        <!-- タイトル -->
        <div class="atmosphere-card__title">
          <!-- 配信の状態 -->
          <span
            v-if="livestream"
            class="atmosphere-card__live"
            :data-active="livestream.active === true"
            translate="no"
          >{{ $t(livestream.active === true ? "live" : "atmosphereLivestreamEnded") }}</span>
          <span>{{ title }}</span>
        </div>

        <!-- 説明 -->
        <div
          v-if="description"
          class="atmosphere-card__description"
        >{{ description }}</div>

        <!-- 数・日時 -->
        <ul class="atmosphere-card__meta">
          <!-- いいね数。記事は推薦の数、ギャラリーはお気に入りの数 -->
          <li
            v-if="likeCount != null"
            class="atmosphere-card__meta__like-count"
          >
            <SVGIcon name="like" />
            <span>{{ likeCount.toLocaleString() }}</span>
          </li>

          <!-- 配信は開始日時と終了日時。作成・更新日時は出さない -->
          <li v-if="livestream && (formatDate(livestream.startedAt) || formatDate(livestream.endedAt))">
            <SVGIcon name="clock" />
            <span>{{ formatDate(livestream.startedAt) }} - {{ formatDate(livestream.endedAt) }}</span>
          </li>

          <!-- 配信以外は更新日時、なければ作成日時 -->
          <li v-if="!livestream && (formatDate(view.updatedAt) || formatDate(view.createdAt))">
            <SVGIcon name="clock" />
            <span>{{ formatDate(view.updatedAt) || formatDate(view.createdAt) }}</span>
          </li>
        </ul>

        <!-- ラベル -->
        <LabelTags
          :labels="labels"
          :labelerDisplay="false"
          :automatedAccountDisplay="false"
          :unauthenticatedDisplay="false"
          :harmfulDisplay="true"
          :customDisplay="false"
        />

        <!-- URL -->
        <div
          class="atmosphere-card__url"
          translate="no"
        >
          <template v-if="urlParts">
            <span>{{ urlParts.before }}</span>
            <span class="atmosphere-card__url__host">{{ urlParts.host }}</span>
            <span>{{ urlParts.after }}</span>
          </template>
          <template v-else>{{ view.uri }}</template>
        </div>
      </div>
    </a>

    <!-- 記事の発行元 -->
    <a
      v-if="publisher"
      class="atmosphere-card__publisher"
      :href="Util.safeExternalUrl(publisher.uri)"
      rel="noreferrer"
      target="_blank"
      @click="onClickExternalLink($event, publisher.uri)"
    >
      <LazyImage
        v-if="publisher.logo"
        class="atmosphere-card__publisher__logo"
        :src="publisher.logo"
        alt=""
      />
      <div
        v-else
        class="atmosphere-card__publisher__logo atmosphere-card__publisher__logo--dummy"
      >
        <SVGIcon name="at" />
      </div>
      <div class="atmosphere-card__publisher__title">{{ publisherTitle }}</div>

      <!-- 購読者数・説明 -->
      <div
        v-if="publisher.subscriptionCount != null || publisherDescription"
        class="atmosphere-card__publisher__description"
      >
        <span
          v-if="publisher.subscriptionCount != null"
          class="atmosphere-card__publisher__subscription-count"
        >
          <SVGIcon name="people" />
          <span>{{ publisher.subscriptionCount.toLocaleString() }}</span>
        </span>
        <span
          v-if="publisherDescription"
          class="atmosphere-card__publisher__description__text"
        >{{ publisherDescription }}</span>
      </div>
    </a>
  </div>
</template>

<style lang="scss" scoped>
.atmosphere-card {
  border: 1px solid rgb(var(--fg-color), 0.25);
  border-radius: var(--border-radius-large);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  // コンテンツと発行元は別のリンクにし、それぞれでホバーする
  &__content,
  &__publisher {
    --alpha: 0.75;
    &:focus,
    &:hover {
      --alpha: 1.0;
    }
  }

  &__content {
    display: flex;
    flex-direction: column;
  }

  // 件名の行頭に置くため、インラインにする
  &__live {
    background-color: rgb(var(--notice-color));
    border-radius: var(--border-radius-small);
    color: rgb(var(--notice-fg-color));
    display: inline-block;
    font-size: 0.75em;
    font-weight: bold;
    margin-right: 0.5em;
    padding: 0.25em 0.5em;
    vertical-align: 0.125em;
    &[data-active="false"] {
      background-color: rgb(var(--fg-color), 0.25);
      color: rgb(var(--fg-color), 0.75);
    }
  }

  &__image {
    object-fit: cover;
    width: 100%;
    height: 32vmin;
  }

  &__images {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    grid-gap: 1px;
    overflow: hidden;

    & > .lazy-image {
      object-fit: cover;
      width: 100%;
      height: 32vmin;
    }
  }

  &__body {
    padding: 0.75em;
  }

  &__title {
    @include line-clamp(5);
    color: rgb(var(--fg-color));
    font-weight: bold;
    line-height: var(--line-height-middle);
    overflow-wrap: anywhere;
  }

  &__description {
    @include line-clamp(5);
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.75));
    font-size: 0.875em;
    line-height: var(--line-height-middle);
    overflow-wrap: anywhere;
  }

  &__meta {
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.5));
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    grid-gap: 0.25em 0.5em;

    & > li {
      display: flex;
      align-items: center;
      grid-gap: 0.375em;
      font-size: 0.875em;

      & > span {
        line-height: var(--line-height-middle);
      }
    }
    &__like-count {
      font-weight: bold;
    }

    .svg-icon {
      fill: rgb(var(--fg-color), calc(var(--alpha) * 0.5));
    }
  }

  &__url {
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.375));
    font-size: 0.75em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    &__host {
      color: rgb(var(--fg-color));
    }
  }

  &__publisher {
    border-top: 1px solid rgb(var(--fg-color), 0.125);
    display: grid;
    grid-gap: 0 0.5em;
    grid-template-areas:
      "logo title"
      "logo description";
    grid-template-columns: 2em 1fr;
    align-items: center;
    padding: 0.75em;

    &__logo {
      grid-area: logo;
      border-radius: var(--border-radius-small);
      object-fit: cover;
      width: 2em;
      height: 2em;

      &--dummy {
        background-color: rgb(var(--blue-color));
        display: flex;
        align-items: center;
        justify-content: center;

        & > .svg-icon {
          fill: rgb(var(--white-color));
        }
      }
    }

    &__title,
    &__description__text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__title {
      grid-area: title;
      color: rgb(var(--fg-color));
      font-size: 0.875em;
      font-weight: bold;
    }

    &__description {
      grid-area: description;
      color: rgb(var(--fg-color), calc(var(--alpha) * 0.75));
      display: flex;
      align-items: center;
      grid-gap: 0.5em;
      font-size: 0.75em;
      min-width: 0;
    }

    &__subscription-count {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      grid-gap: 0.25em;

      & > .svg-icon {
        fill: rgb(var(--fg-color), calc(var(--alpha) * 0.75));
      }
    }
  }
}
</style>
