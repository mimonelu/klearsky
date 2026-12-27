<script lang="ts" setup>
import { inject } from "vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"

const mainState = inject("state") as MainState

function openMyFeedsPopup () {
  Util.blurElement()
  mainState.openMyFeedsPopup()
}

function openMyListPopup () {
  Util.blurElement()
  mainState.openMyListPopup()
}

function openLabelerListPopup () {
  Util.blurElement()
  mainState.openLabelerListPopup(mainState.myLabeler!.labelers)
}
</script>

<template>
  <div class="page-header-buttons">
    <!-- マイフィードポップアップトリガー -->
    <button
      type="button"
      @click.stop="openMyFeedsPopup"
    >
      <SVGIcon name="feed" />
    </button>

    <!-- マイリストポップアップトリガー -->
    <button
      type="button"
      class="page-header-buttons__my-list"
      :title="mainState.myLists!.isIncomplete ? $t('myListIncomplete') : undefined"
      @click.stop="openMyListPopup"
    >
      <SVGIcon name="list" />

      <!-- マイリスト取得失敗バッジ -->
      <div
        v-if="mainState.myLists!.isIncomplete"
        class="page-header-buttons__error-badge"
      >
        <SVGIcon name="cross" />
      </div>
    </button>

    <!-- ラベラー一覧ポップアップトリガー -->
    <button
      type="button"
      @click.stop="openLabelerListPopup"
    >
      <SVGIcon name="labeler" />
    </button>
  </div>
</template>

<style lang="scss" scoped>
.page-header-buttons {
  display: flex;
  align-items: center;

  &__my-list {
    position: relative;
  }

  // マイリスト取得失敗バッジ
  &__error-badge {
    background-color: rgb(var(--notice-color));
    border-radius: 50%;
    box-shadow: 0 0 0 2px rgb(var(--bg-color));
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    width: 1rem;
    height: 1rem;

    & > .svg-icon {
      fill: rgb(var(--white-color));
      font-size: 0.4375rem;
    }
  }
}
</style>
