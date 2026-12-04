<script lang="ts" setup>
import { computed, inject, onBeforeMount, onBeforeUnmount, reactive } from "vue"
import AtmosphereCard from "@/components/next/Atmosphere/AtmosphereCard.vue"
import LoadButton from "@/components/buttons/LoadButton.vue"
import NoContent from "@/components/labels/NoContent.vue"
import Popup from "@/components/popups/Popup.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"
import { ATMOSPHERE_TYPES } from "@/components/next/Atmosphere/atmosphere-types"

const emit = defineEmits<{(event: string): void}>()

const props = defineProps<{
  did?: string
  type?: TTAtmosphereType
}>()

const mainState = inject("state") as MainState

// 1 回に取得する件数。`getAtmosphereRecordViews` の 1 回あたりの上限に合わせる
const LIMIT = 25

// 1 回の読み込みで続けて取得する最大回数
const MAX_FETCH_COUNT = 3

const state = reactive<{
  processing: boolean
  views: Array<TTAtmosphereView>
  cursor?: string
  completed: boolean
}>({
  processing: false,
  views: [],
  cursor: undefined,
  completed: false,
})

// 出した表示用データの `uri`
// NOTICE: 同じ記事のレコードが別のレコードキーで複数あることがあるため、`uri` が同じものは最初の 1 件だけ出す
const seenUris = new Set<string>()

const typeItem = computed(() => {
  return ATMOSPHERE_TYPES.find((item) => item.type === props.type)
})

// 閉じた後に続きの取得やエラーポップアップを出さないためのフラグ
let unmounted = false

onBeforeMount(fetchContinuousResults)

onBeforeUnmount(() => {
  unmounted = true
})

function close () {
  emit("close")
}

// レコードの一覧を新しい順に取得し、表示用のデータに変換する
// NOTICE: 並び順を指定する手段はなく、レコードキーの降順（普通は作成時刻の新しい順）になる
async function fetchContinuousResults () {
  Util.blurElement()
  if (state.processing || state.completed) {
    return
  }
  const did = props.did
  const collection = typeItem.value?.collection
  if (did == null || collection == null) {
    return
  }
  state.processing = true

  // NOTICE: 表示できるものがないページ（AppView が表示用のデータを返さないレコードばかり）で止めると、
  // 空の一覧に続きを読み込むボタンだけが出て奇妙に見えるため、表示できるものが増えるまで続けて取得する
  for (let count = 0; count < MAX_FETCH_COUNT && !state.completed && !unmounted; count ++) {
    const addedCount = await fetchPage(did, collection)
    if (addedCount == null || addedCount > 0) {
      break
    }
  }
  state.processing = false
}

// 1 ページ分を取得し、出した表示用のデータの件数を返す。エラー時と閉じた後は `undefined` を返す
async function fetchPage (did: string, collection: string): Promise<undefined | number> {
  const records = await mainState.atp.fetchRecords(did, collection, LIMIT, state.cursor)
  if (unmounted) {
    return
  }
  if (records instanceof Error) {
    mainState.openErrorPopup(records, "AtmospherePopup/fetchPage")
    return
  }
  let addedCount = 0
  if (records.records.length > 0) {
    const recordViews = await mainState.atp.fetchAtmosphereRecordViews(
      records.records.map((record) => record.uri)
    )
    if (unmounted) {
      return
    }
    if (recordViews instanceof Error) {
      mainState.openErrorPopup(recordViews, "AtmospherePopup/fetchPage")
      return
    }
    for (const { view } of recordViews) {
      if (!isValidView(view) || seenUris.has(view.uri)) {
        continue
      }
      seenUris.add(view.uri)
      state.views.push(view)
      addedCount ++
    }
  }
  state.cursor = records.cursor
  state.completed = records.cursor == null || records.records.length < LIMIT
  return addedCount
}

// NOTICE: AppView が表示用のデータを返さないもの（削除・停止されたアカウント、ブロック関係、テイクダウンなど）は空の結果になる
function isValidView (view?: TTAtmosphereView): view is TTAtmosphereView {
  return view != null && typeof view.uri === "string" && typeof view.title === "string"
}
</script>

<template>
  <Popup
    class="atmosphere-popup"
    :hasCloseButton="true"
    @close="close"
    @scrolledToBottom="fetchContinuousResults"
  >
    <template #header>
      <h2>
        <SVGIcon :name="typeItem?.icon ?? 'at'" />
        <span>{{ $t(typeItem?.label ?? "atmosphere") }}</span>
      </h2>
    </template>
    <template #body>
      <NoContent v-if="
        !state.processing &&
        state.completed &&
        state.views.length === 0
      "/>

      <div
        v-if="state.views.length > 0"
        class="atmosphere-popup__list"
      >
        <AtmosphereCard
          v-for="view of state.views"
          :key="view.uri"
          :view="view"
        />
      </div>
    </template>
    <template #footer>
      <LoadButton
        v-if="!state.completed"
        direction="old"
        :processing="state.processing"
        @activate="fetchContinuousResults"
      />
    </template>
  </Popup>
</template>

<style lang="scss" scoped>
.atmosphere-popup:deep() {
  .popup {
    flex-grow: 1;
  }

  .popup-body {
    padding: 0.75rem;
  }
}

.atmosphere-popup__list {
  display: flex;
  flex-direction: column;
  grid-gap: 0.75rem;
}
</style>
