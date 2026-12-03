<script lang="ts" setup>
import { computed, inject } from "vue"
import { differenceInDays } from "date-fns"
import LazyImage from "@/components/images/LazyImage.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"
import { useSafeExternalUrl } from "@/composables/util/use-safe-external-url"
import CONSTS from "@/consts/consts.json"

const props = defineProps<{
  labels?: Array<TTLabel>
  labelerDisplay: boolean
  automatedAccountDisplay: boolean
  unauthenticatedDisplay: boolean
  harmfulDisplay: boolean
  customDisplay: boolean

  // 新規アカウントラベル用
  userCreatedAt?: string
  postIndexedAt?: string

  // Bridgy
  bridgyOriginalUrl?: string
}>()

const $t = inject("$t") as Function

const mainState = inject("state") as MainState

const { openInvalidUrlPopup } = useSafeExternalUrl()

const hasNoUnauthenticated = computed((): boolean => {
  if (props.labels == null) {
    return true
  }
  return mainState.hasLabel("!no-unauthenticated", props.labels)
})

const hasAutomatedAccount = computed((): boolean => {
  return props.labels?.some((label) => label.val === "bot") ?? false
})

const harmfulLabels = computed((): Array<TTLabel> => {
  return props.harmfulDisplay ? mainState.getHarmfulLabels(props.labels) : []
})

const labelerLabels = computed((): Array<undefined | TILabelSetting> => {
  return mainState.getLabelerLabels(props.labels)
    .map((label) => {
      return mainState.myLabeler!.labelMap[`${label.src}-${label.val}`]
    })

    // ラベラーラベルは「バッジを表示」「警告」「非表示」の設定で表示する
    // NOTICE: 「警告」も出すのは、ぼかしの理由とラベラー設定への入り口がタグしかない所（Atmosphere のカードなど）があるため
    .filter((labelSetting) => {
      if (labelSetting == null) {
        return false
      }
      const visibility =
        labelSetting.preference?.visibility ??
        labelSetting.definition.defaultSetting
      if (
        (
          labelSetting.isBadge &&
          (
            visibility === "inform" ||
            visibility === "show"
          )
        ) ||
        visibility === "warn" ||
        visibility === "hide"
      ) {
        return true
      }
      return false
    })
})

const customLabels = computed((): Array<TTLabel> => {
  return props.customDisplay ? mainState.getCustomLabels(props.labels) : []
})

// 新規アカウントフラグ
const isBeginner = computed((): boolean => {
  const now = props.postIndexedAt != null
    ? new Date(props.postIndexedAt)
    : new Date()
  return props.userCreatedAt != null
    ? differenceInDays(now, new Date(props.userCreatedAt)) <= 7
    : false
})

function openLabelerSettingsPopup (did?: string, focusIdentifier?: string) {
  const labeler = mainState.myLabeler!.labelers.find((labeler) => {
    return labeler.creator.did === did
  })
  if (labeler == null) {
    return
  }
  mainState.openLabelerSettingsPopup(labeler, focusIdentifier)
}

function getLabelerAvatar (label?: TILabelSetting): string {
  if (label == null) {
    return ""
  }
  return mainState.myLabeler!.labelers.find((labeler) => {
    return labeler.creator.did === label.did
  })?.creator.avatar ?? ""
}

async function openBridgyOriginalUrl () {
  const safeUrl = Util.safeExternalUrl(props.bridgyOriginalUrl)
  if (safeUrl == null) {
    openInvalidUrlPopup(props.bridgyOriginalUrl)
    return
  }
  if (await mainState.openConfirmationPopup({
    title: $t("confirmUrl"),
    text: $t("confirmUrlNotification"),
    detail: props.bridgyOriginalUrl,
  })) {
    window.open(safeUrl, "_blank")
  }
}
</script>

<template>
  <div class="label-tags">
    <!-- 新規アカウントラベル -->
    <div
      v-if="isBeginner"
      class="tag--link label-tags__beginner-label"
    >
      <SVGIcon name="sprout" />
      <span>{{ $t(postIndexedAt != null ? "beginnerInPost" : "beginner") }}</span>
    </div>

    <!-- 外部公開状態ラベル -->
    <div
      v-if="unauthenticatedDisplay && !hasNoUnauthenticated"
      class="tag--link label-tags__unauthenticated-label"
    >
      <SVGIcon name="earth" />
      <span>{{ $t("unauthenticated") }}</span>
    </div>

    <!-- ラベラー -->
    <div
      v-if="labelerDisplay"
      class="tag--link label-tags__labeler"
    >
      <SVGIcon name="labeler" />
      <span>{{ $t("labeler") }}</span>
    </div>

    <!-- 自動化アカウント -->
    <div
      v-if="automatedAccountDisplay && hasAutomatedAccount"
      class="tag--link label-tags__automated-account"
    >
      <SVGIcon name="robot" />
      <span>{{ $t("bot") }}</span>
    </div>

    <!-- 有害なラベル -->
    <button
      v-for="label, labelIndex of harmfulLabels"
      :key="labelIndex"
      type="button"
      class="tag--link label-tags__harmful-label"
      @click.prevent.stop="openLabelerSettingsPopup(CONSTS.OFFICIAL_LABELER_DID, label.val)"
    >
      <SVGIcon :name="label.__isAuthorLabel ? 'person' : 'label'" />
      <span translate="no">{{ $t(label.val) }}</span>
    </button>

    <!-- ラベラーによるラベル -->
    <button
      v-for="label, labelIndex of labelerLabels"
      :key="labelIndex"
      type="button"
      class="tag--link label-tags__labelers-label"
      :title="label?.locale.description ?? ''"
      @click.prevent.stop="openLabelerSettingsPopup(label?.did, label?.definition.identifier)"
    >
      <LazyImage :src="getLabelerAvatar(label)" />
      <span translate="no">{{ $t(label?.locale.name) }}</span>
    </button>

    <!-- カスタムラベル -->
    <div
      v-for="label, labelIndex of customLabels"
      :key="labelIndex"
      class="tag--link label-tags__custom-label"
    >
      <SVGIcon name="label" />
      <span translate="no">{{ $t(label.val) }}</span>
    </div>

    <!-- Bridgy リンク -->
    <button
      v-if="bridgyOriginalUrl"
      type="button"
      class="tag--link label-tags__bridgy-link"
      @click.prevent.stop="openBridgyOriginalUrl"
    >
      <LazyImage src="img/bridgy.png" />
      <span translate="no">{{ $t("postViaBridgy") }}</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.label-tags {
  display: flex;
  flex-wrap: wrap;
  grid-gap: 0.25em;
  overflow: hidden;
  &:empty {
    display: contents;
  }

  // ラベラー
  &:deep(.label-tags__labeler) {
    --color: var(--label-color);
  }

  // 新規アカウントラベル
  &__beginner-label {
    --color: var(--accent-color);
    cursor: auto;
  }

  // 外部公開状態ラベル
  &__unauthenticated-label {
    --alpha: 1.0;
    --color: var(--accent-color);
    cursor: auto;
    font-weight: bold;
  }

  // 有害なラベル
  &__harmful-label {
    --color: var(--notice-color);
  }

  // ラベラーによるラベル
  &__labelers-label {
    --color: var(--label-color);
  }

  // 自動化アカウント
  &__automated-account {
    --color: var(--label-color);
    cursor: auto;
  }

  // カスタムラベル
  &__custom-label {
    --color: var(--fg-color);
    cursor: auto;

    & > .svg-icon {
      fill: rgb(var(--orange-color), var(--alpha, 1.0));
    }
  }

  // Bridgy リンク
  &__bridgy-link {
    --color: var(--accent-color);
  }
}
</style>
