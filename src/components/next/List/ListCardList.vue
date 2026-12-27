<script lang="ts" setup>
import { computed, inject, reactive, type ComputedRef } from "vue"
import { useRouter } from "vue-router"
import ListCard from "@/components/next/List/ListCard.vue"
import LoadButton from "@/components/buttons/LoadButton.vue"
import Loader from "@/components/shells/Loader.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"

const emit = defineEmits<{(event: string, params: any): void}>()

const props = defineProps<{
  lists: Array<TTList>
  headerDisplay: boolean
  loaderDisplay: boolean
  isCompact: boolean
  processing?: boolean

  // マイリスト取得中のローダーを一覧内に表示するかどうか
  myListLoaderDisplay?: boolean
}>()

const mainState = inject("state") as MainState

const state = reactive<{
  lists: ComputedRef<Array<TTList>>
}>({
  lists: computed((): Array<TTList> => {
    return Array.from(props.lists)
      .sort((a: TTList, b: TTList): number => {
        const aTerm = a.name || a.indexedAt
        const bTerm = b.name || b.indexedAt
        return aTerm < bTerm ? - 1 : aTerm > bTerm ? 1 : 0
      })
  }),
})

const router = useRouter()

function fetchLists (direction: "new" | "old") {
  Util.blurElement()
  emit("fetch", direction)
}

async function updateMylist () {
  Util.blurElement()
  await mainState.myLists!.fetchAll()
  mainState.myFeeds!.synchronizeToMyList()

  // セッションキャッシュの更新
  mainState.myWorker!.setSessionCache("myList", mainState.myLists!.items)

  if (mainState.myLists!.isIncomplete) {
    mainState.openErrorPopup("myListIncomplete", "ListCardList/updateMylist")
  }
}

function openListEditPopup () {
  Util.blurElement()
  mainState.openListEditPopup({
    mode: "create",
    callback: addList,
  })
}

function addList (list: TTList) {
  // eslint-disable-next-line
  props.lists.unshift(list)

  // セッションキャッシュの更新
  mainState.myWorker!.setSessionCache("myList", mainState.myLists!.items)
}

function deleteList (list: TTList) {
  if (!mainState.myLists!.remove(list.uri)) return

  // セッションキャッシュの更新
  mainState.myWorker!.setSessionCache("myList", mainState.myLists!.items)
}

function clicked (list?: TTList) {
  emit("clicked", list)
}
</script>

<template>
  <div class="list-card-list">
    <!-- リストヘッダー -->
    <div
      v-if="headerDisplay"
      class="list-card-list__header group-parts"
    >
      <!-- マイリスト更新ボタン -->
      <button
        class="button--bordered list-card-list__update-button"
        :disabled="mainState.myLists!.isFetching"
        @click.prevent="updateMylist"
      >
        <SVGIcon name="refresh" />
        <span>{{ $t("listUpdate") }}</span>
      </button>

      <!-- マイリスト作成ボタン -->
      <button
        class="button list-card-list__create-button"
        @click.prevent="openListEditPopup"
      >
        <SVGIcon name="plus" />
        <span>{{ $t("listAdd") }}</span>
      </button>
    </div>

    <!-- マイリスト取得中 -->
    <div
      v-if="myListLoaderDisplay && mainState.myLists!.isFetching"
      class="list-card-list__loader"
    >
      <Loader />
    </div>

    <!-- マイリスト取得失敗メッセージ -->
    <div
      v-if="headerDisplay && !mainState.myLists!.isFetching && mainState.myLists!.isIncomplete"
      class="textlabel list-card-list__incomplete"
    >
      <div class="textlabel__text--alert">
        <SVGIcon name="alert" />{{ $t("myListIncomplete") }}
      </div>
    </div>

    <LoadButton
      v-if="loaderDisplay"
      direction="new"
      :processing="processing ?? false"
      @activate="fetchLists('new')"
    />

    <!-- 空リストメッセージ -->
    <div
      v-if="!processing && state.lists.length === 0 && !(headerDisplay && (mainState.myLists!.isFetching || mainState.myLists!.isIncomplete))"
      class="textlabel list-card-list__nolist"
    >
      <div class="textlabel__text">
        <SVGIcon name="alert" />{{ $t("noList") }}
      </div>
    </div>

    <div class="list-card-list__container">
      <ListCard
        v-for="list of state.lists"
        :key="list.uri"
        :list="list"
        :isCompact="isCompact"
        :menuDisplay="true"
        :detailDisplay="router.currentRoute.value.name === 'profile-list'"
        :orderButtonDisplay="false"
        @click="clicked(list)"
        @close="$emit('close')"
        @deleteList="deleteList as unknown"
        @onActivateMention="$emit('onActivateMention')"
        @onActivateHashTag="$emit('onActivateHashTag')"
      >
        <slot :list="list" />
      </ListCard>
    </div>
    <LoadButton
      v-if="loaderDisplay"
      direction="old"
      :processing="processing ?? false"
      @activate="fetchLists('old')"
    />
  </div>
</template>

<style lang="scss" scoped>
.list-card-list {
  display: flex;
  flex-direction: column;

  &__header {
    justify-content: flex-end;
    padding: 0.25rem;
  }

  // マイリスト更新ボタン
  // マイリスト作成ボタン
  &__update-button,
  &__create-button {
    font-size: 0.875rem;
  }

  &__loader {
    position: relative;
    min-height: 3rem;
  }

  &__incomplete,
  &__nolist {
    margin: 1rem;
  }

  &__container {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    grid-gap: 1px;
  }
}
</style>
