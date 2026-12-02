<script lang="ts" setup>
import { computed, inject } from "vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import { ATMOSPHERE_TYPES } from "@/components/next/Atmosphere/atmosphere-types"

const $t = inject("$t") as Function

const mainState = inject("state") as MainState

// すべての種類と、プロフィールのアカウントがその種類を持つかどうか
// NOTICE: 見た目を揃えるため、持たない種類も押せない状態で表示する
// NOTICE: コレクションはプロフィール表示時に取得済みの `describeRepo` の結果を使うため、追加の通信はない
const items = computed(() => {
  const collections = mainState.currentProfile?.__repo?.collections
  return ATMOSPHERE_TYPES.map((item) => ({
    ...item,
    available: Array.isArray(collections) && collections.includes(item.collection),
  }))
})

// いずれかの種類を持つ場合だけ表示する
const display = computed((): boolean => {
  return items.value.some((item) => item.available)
})

function openAtmospherePopup (type: TTAtmosphereType) {
  const did = mainState.currentProfile?.did
  if (did == null) {
    return
  }
  mainState.openAtmospherePopup(did, type)
}
</script>

<template>
  <div
    v-if="display"
    class="atmosphere-popup-trigger-list"
  >
    <div
      class="atmosphere-popup-trigger-list__label"
      translate="no"
    >
      <SVGIcon name="at" />
      <span>{{ $t("atmosphere") }}</span>
    </div>
    <div class="atmosphere-popup-trigger-list__buttons">
      <button
        v-for="item of items"
        :key="item.type"
        type="button"
        class="button--plain atmosphere-popup-trigger-list__button"
        :disabled="!item.available"
        @click.stop="openAtmospherePopup(item.type)"
      >
        <SVGIcon :name="item.icon" />
        <span>{{ $t(item.label) }}</span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.atmosphere-popup-trigger-list {
  border: 1px solid rgb(var(--fg-color), 0.125);
  border-radius: var(--border-radius-middle);
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  // NOTICE: Collections 欄の見出し（`.button--plain`）に合わせる
  &__label {
    color: rgb(var(--fg-color), 0.875);
    display: flex;
    align-items: center;
    grid-gap: 0.5em;
    margin: 0 1rem;
    padding: 0.5em 0;

    & > .svg-icon {
      fill: rgb(var(--fg-color), 0.875);
      font-size: 0.875em;
    }

    & > span {
      font-weight: bold;
      line-height: var(--line-height-high);
    }
  }

  // 段落ちはラベルとボタンの間だけにし、ボタン同士では折り返さない
  // NOTICE: 横幅が足りない時は、ボタンを縮めて文言を省略する
  &__buttons {
    display: flex;
    flex-grow: 1;
    min-width: 0;
  }

  &__button {
    --fg-color: var(--accent-color);
    background-color: rgb(var(--fg-color), 0.125);
    border-radius: 0;
    flex-grow: 1;
    min-width: 0;
    padding: 0.625em 0.75em;
    &:focus,
    &:hover {
      background-color: rgb(var(--accent-color), 0.25);
    }

    & > .svg-icon {
      fill: rgb(var(--fg-color), 0.5);
    }

    & > span {
      font-size: 0.875em;
      font-weight: bold;
      line-height: var(--line-height-low);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
</style>
