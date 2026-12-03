<script lang="ts" setup>
import { computed, inject, onBeforeMount, reactive } from "vue"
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

// 出したか判定済みの表示用データの `uri`
// NOTICE: 同じ記事のレコードが別のレコードキーで複数あることがあるため、`uri` が同じものは最初の 1 件だけで判定する
// ラベルで出さなかったものも含める。重複したもう一方のレコードにはラベルが付いておらず、出てしまうことがあるため
const seenUris = new Set<string>()

const typeItem = computed(() => {
  return ATMOSPHERE_TYPES.find((item) => item.type === props.type)
})

onBeforeMount(fetchContinuousResults)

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
  const records = await mainState.atp.fetchRecords(did, collection, LIMIT, state.cursor)
  if (records instanceof Error) {
    state.processing = false
    mainState.openErrorPopup(records, "AtmospherePopup/fetchContinuousResults")
    return
  }
  if (records.records.length > 0) {
    const recordViews = await mainState.atp.fetchAtmosphereRecordViews(
      records.records.map((record) => record.uri)
    )
    if (recordViews instanceof Error) {
      state.processing = false
      mainState.openErrorPopup(recordViews, "AtmospherePopup/fetchContinuousResults")
      return
    }
    for (const { view } of recordViews) {
      if (!isValidView(view) || seenUris.has(view.uri)) {
        continue
      }
      seenUris.add(view.uri)
      if (canDisplay(view)) {
        state.views.push(view)
      }
    }
  }
  state.cursor = records.cursor
  state.completed = records.cursor == null || records.records.length < LIMIT
  state.processing = false
}

// 有効な表示用データか
// NOTICE: AppView が表示用のデータを返さないもの（削除・停止されたアカウント、ブロック関係、テイクダウンなど）は空の結果になる
function isValidView (view?: TTAtmosphereView): view is TTAtmosphereView {
  return view != null && typeof view.uri === "string" && typeof view.title === "string"
}

// 表示できる表示用データか
// NOTICE: ラベル設定で非表示またはぼかし対象のものは出さない。ぼかして表示する仕組みはカードのデザインと合わせて検討する
function canDisplay (view: TTAtmosphereView): boolean {
  const labels = mainState.myLabeler!.getSpecificLabels(
    (view.labels ?? []) as Array<TTLabel>,
    ["hide", "warn"],
    ["none", "content", "media"]
  )
  return labels.length === 0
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
          v-for="view, index of state.views"
          :key="index"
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
