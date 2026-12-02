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

const { onClickExternalLink } = useSafeExternalUrl()

// 提供元のドメイン
// NOTICE: `@atproto/api` の型にはまだないが、応答には含まれる
const providerId = computed((): undefined | string => {
  const value = (props.view as { providerId?: unknown }).providerId
  return typeof value === "string" ? value : undefined
})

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
  return (props.view.items ?? []).filter((item): item is { thumbnail: string, alt?: string, $type: string } => {
    return typeof (item as { thumbnail?: unknown }).thumbnail === "string"
  })
})

const labels = computed((): undefined | Array<TTLabel> => {
  return props.view.labels as undefined | Array<TTLabel>
})

const livestream = computed(() => {
  return props.view.$type === "app.bsky.embed.external#viewLivestream"
    ? props.view
    : undefined
})

function formatDate (value?: string): string {
  if (value == null) {
    return ""
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : format(date, "yyyy/MM/dd HH:mm")
}
</script>

<template>
  <a
    class="atmosphere-card"
    :href="Util.safeExternalUrl(view.uri)"
    rel="noreferrer"
    target="_blank"
    :title="view.uri"
    @click="onClickExternalLink($event, view.uri)"
  >
    <!-- 提供元・配信中 -->
    <div
      v-if="providerId || livestream?.active"
      class="atmosphere-card__header"
    >
      <span
        v-if="livestream?.active"
        class="atmosphere-card__live"
        translate="no"
      >{{ $t("live") }}</span>
      <span
        v-if="providerId"
        class="atmosphere-card__provider"
        translate="no"
      >{{ providerId }}</span>
    </div>

    <!-- タイトル -->
    <div class="atmosphere-card__title">{{ view.title }}</div>

    <!-- 説明 -->
    <div
      v-if="view.description"
      class="atmosphere-card__description"
    >{{ view.description }}</div>

    <!-- ギャラリーの画像 -->
    <div
      v-if="galleryImages.length > 0"
      class="atmosphere-card__images"
    >
      <LazyImage
        v-for="image, index of galleryImages"
        :key="index"
        :src="image.thumbnail"
        :alt="image.alt"
      />
    </div>

    <!-- 日時・数 -->
    <div class="atmosphere-card__meta">
      <span v-if="formatDate(view.createdAt)">
        <SVGIcon name="clock" />
        <span>{{ formatDate(view.createdAt) }}</span>
      </span>
      <span v-if="formatDate(view.updatedAt)">
        {{ $t("atmosphereUpdatedAt") }}: {{ formatDate(view.updatedAt) }}
      </span>
      <span v-if="formatDate(livestream?.startedAt)">
        {{ $t("atmosphereStartedAt") }}: {{ formatDate(livestream?.startedAt) }}
      </span>
      <span v-if="formatDate(livestream?.endedAt)">
        {{ $t("atmosphereEndedAt") }}: {{ formatDate(livestream?.endedAt) }}
      </span>
      <span v-if="likeCount != null">
        <SVGIcon :name="view.$type === 'app.bsky.embed.external#viewArticle' ? 'thumbUp' : 'like'" />
        <span>{{ likeCount.toLocaleString() }}</span>
      </span>
    </div>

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
    >{{ view.uri }}</div>
  </a>
</template>

<style lang="scss" scoped>
// TODO: デザインは後で決める
// NOTICE: 背景色は付けず、ホバー時は文字のアルファ値を上げる。タイトルは常に不透明
.atmosphere-card {
  --alpha: 0.75;
  display: flex;
  flex-direction: column;
  grid-gap: 0.25rem;
  padding: 0.75rem 1rem;
  &:focus,
  &:hover {
    --alpha: 1.0;
  }

  &__header {
    display: flex;
    align-items: center;
    grid-gap: 0.5em;
    font-size: 0.875em;
  }

  &__live {
    background-color: rgb(var(--notice-color));
    border-radius: var(--border-radius-small);
    color: rgb(var(--notice-fg-color));
    font-weight: bold;
    padding: 0 0.5em;
  }

  &__provider {
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.5));
  }

  &__title {
    color: rgb(var(--fg-color));
    font-weight: bold;
    overflow-wrap: anywhere;
  }

  &__description {
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.75));
    font-size: 0.875em;
    overflow-wrap: anywhere;
  }

  &__images {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-gap: 0.25rem;

    & > .lazy-image {
      aspect-ratio: 1 / 1;
      border-radius: var(--border-radius-small);
      object-fit: cover;
      width: 100%;
    }
  }

  &__meta {
    color: rgb(var(--fg-color), calc(var(--alpha) * 0.5));
    display: flex;
    flex-wrap: wrap;
    grid-gap: 0.25em 1em;
    font-size: 0.875em;

    & > span {
      display: flex;
      align-items: center;
      grid-gap: 0.25em;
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
  }
}
</style>
