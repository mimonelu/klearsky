<script lang="ts" setup>
import { computed, inject, onBeforeMount, onBeforeUnmount, reactive, type ComputedRef } from "vue"
import hotkeys from "hotkeys-js"
import Loader from "@/components/shells/Loader.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"

const emit = defineEmits<{(event: string): void}>()

const props = defineProps<{
  did: string
  images: TTImagePopupPropsImages[]
  alts: string[]
  index: number
}>()

const $t = inject("$t") as Function

const mainState = inject("state") as MainState

const state = reactive<{
  isBlob: ComputedRef<boolean>
  blobs: Array<undefined | string>
  mode: boolean
  x: number
  y: number
  zoomed: boolean
}>({
  isBlob: computed((): boolean => {
    return props.images[props.index].largeUri.startsWith("blob:")
  }),
  blobs: [],
  mode: false,
  x: 0.5,
  y: 0.5,
  zoomed: false,
})

const blobUrls: string[] = []

let unmounted = false

// 直前の入力の種類（ `mousedown` がタッチ由来かの判定用）
let pointerType = ""

// タッチデバイスでは、画像のピンチや移動で背面のページが動かないよう、表示中は常にスクロールを止める
const isTouchDevice = window.matchMedia("(any-pointer: coarse)").matches

// iOS / iPadOS の判定（ `-webkit-touch-callout` は iOS 系の WebKit のみ対応）
const isIOS = window.CSS.supports("-webkit-touch-callout", "none")

// ページを固定した時のスクロール位置と URL
let lockedScrollY = 0
let lockedHref = ""

onBeforeMount(() => {
  if (isTouchDevice) hideScroll()
  if (isIOS) lockPage()
  updateZoomed()
  window.visualViewport?.addEventListener("resize", updateZoomed)

  hotkeys("esc", close)
  hotkeys("left", () => { showImage(- 1) })
  hotkeys("right", () => { showImage(1) })

  props.images.forEach(async (image: TTImagePopupPropsImages, index: number) => {
    state.blobs[index] = undefined
    if (image.blob == null) {
      return
    }
    const url = await mainState.atp.fetchBlobUrl(props.did, image.blob)
    if (url instanceof Error) {
      state.blobs[index] = props.images[index]?.largeUri
      return
    }

    // 取得中に破棄された場合は表示先がないため解放のみ行う
    if (unmounted) {
      URL.revokeObjectURL(url)
      return
    }

    blobUrls.push(url)
    state.blobs[index] = url
  })
})

onBeforeUnmount(() => {
  hotkeys.unbind("esc")
  hotkeys.unbind("left")
  hotkeys.unbind("right")
  showScroll()
  if (isIOS) unlockPage()
  window.visualViewport?.removeEventListener("resize", updateZoomed)
  unmounted = true
  blobUrls.forEach((url) => URL.revokeObjectURL(url))
})

// ブラウザ標準のピンチで拡大されているかを更新
function updateZoomed () {
  // 等倍に戻した時の誤差を許容する
  state.zoomed = (window.visualViewport?.scale ?? 1) > 1.01
}

function onPointerDown (event: PointerEvent) {
  pointerType = event.pointerType
}

// NOTICE: タッチ操作の拡大はブラウザ標準のピンチに任せるため、ドラッグはマウス操作でのみ行う
function startDrag (event: MouseEvent) {
  // タップ後にブラウザが発火する `mousedown` はスルー
  if (pointerType === "touch") return

  // 右クリックはスルー
  if (event.button !== 0) return

  state.mode = true
  state.x = (event.clientX / window.innerWidth)
  state.y = (event.clientY / window.innerHeight)
  hideScroll()
}

function moveDrag (event: MouseEvent) {
  if (!state.mode || event.buttons !== 1) return
  state.x = (event.clientX / window.innerWidth)
  state.y = (event.clientY / window.innerHeight)
}

function endDrag () {
  if (!state.mode) return
  state.x = 0.5
  state.y = 0.5
  state.mode = false
  if (!isTouchDevice) showScroll()
}

function showImage (indexAdding: number) {
  if (props.images[props.index + indexAdding] == null) return
  mainState.imagePopupProps.index = props.index + indexAdding
}

function setBackgroundImage () {
  Util.blurElement()
  if (state.isBlob) return
  if (mainState.currentSetting == null) return
  mainState.currentSetting.backgroundImage = props.images[props.index].largeUri
  mainState.saveSettings()
}

async function downloadImage (index: number) {
  Util.blurElement()
  const url = state.blobs[index] ?? props.images[index].largeUri
  const response = await Util.downloadImage(url)
  if (response instanceof Error) {
    mainState.openErrorPopup($t(response.message), "ImagePopup/downloadImage")
  }
}

function hideScroll () {
  // TODO: やや危険、別の方法を模索すること
  window.document.body.style.overflowX = "hidden"
  window.document.body.style.overflowY = "hidden"
}

function showScroll () {
  // TODO: やや危険、別の方法を模索すること
  window.document.body.style.overflowX = ""
  window.document.body.style.overflowY = ""
}

// NOTICE: iOS では `overflow: hidden` を指定しても、拡大中のドラッグで背面のページがスクロールするため、ページ自体を固定する
function lockPage () {
  lockedScrollY = window.scrollY
  lockedHref = window.location.href
  const body = window.document.body
  body.dataset.locked = "true"
  body.style.position = "fixed"
  body.style.top = `${- lockedScrollY}px`
  body.style.left = "0"
  body.style.width = "100%"
}

function unlockPage () {
  const body = window.document.body
  body.style.position = ""
  body.style.top = ""
  body.style.left = ""
  body.style.width = ""

  // 表示中にページが遷移していた場合は、元の位置に意味がないため戻さない
  if (window.location.href === lockedHref) {
    window.scrollTo({ left: 0, top: lockedScrollY, behavior: "instant" })
  }
  delete body.dataset.locked
}

function close () {
  Util.blurElement()
  emit("close")
}
</script>

<template>
  <div
    class="image-popup"
    :data-mode="state.mode"
    :data-zoomed="state.zoomed"
  >
    <!-- サムネイル画像 -->
    <div
      class="image"
      :style="`
        background-image: url(${
          images[index].blob != null
            ? state.blobs[index] != null
              ? '/img/void.png'
              : images[index].smallUri
            : images[index].smallUri
        });
        background-position: ${state.x * 100}% ${state.y * 100}%;
      `"
      @pointerdown="onPointerDown"
      @mousedown.prevent="startDrag"
      @mousemove.prevent="moveDrag"
      @mouseup="endDrag"
    >
      <!-- ラージ画像 -->
      <div
        class="image"
        :style="`
          background-image: url(${
            images[index].blob != null
              ? state.blobs[index] ?? ''
              : images[index].largeUri
          });
          background-position: ${state.x * 100}% ${state.y * 100}%;
        `"
      />
    </div>

    <!-- Alt -->
    <div class="alt">{{ alts[index] }}</div>

    <Loader v-if="images[index].blob != null && state.blobs[index] == null" />

    <!-- 前の画像ボタン -->
    <button
      class="floating-button previous-image-button"
      :disabled="index === 0"
      @click.prevent="showImage(- 1)"
    >
      <SVGIcon name="arrowLeft" />
    </button>

    <!-- 次の画像ボタン -->
    <button
      class="floating-button next-image-button"
      :disabled="index + 1 === images.length"
      @click.prevent="showImage(1)"
    >
      <SVGIcon name="arrowRight" />
    </button>

    <!-- 壁紙設定ボタン -->
    <button
      v-if="!state.isBlob"
      class="floating-button background-image-button"
      @click.prevent="setBackgroundImage"
    >
      <SVGIcon name="wallpaper" />
    </button>

    <!-- 画像を別タブで開くボタン -->
    <button
      class="floating-button open-image-button"
      @click.prevent="downloadImage(index)"
    >
      <SVGIcon name="openInNew" />
    </button>

    <!-- 閉じるボタン -->
    <button
      class="floating-button close-button"
      @click.prevent="close"
    >
      <SVGIcon name="cross" />
    </button>
  </div>
</template>

<style lang="scss" scoped>
.image-popup {
  background-color: rgb(0, 0, 0, 0.75);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overscroll-behavior: none;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 2;
  width: 100%;
  height: 100%;

  // 等倍の間はピンチのみ許可する
  &[data-zoomed="false"] {
    touch-action: pinch-zoom;
  }
}

// サムネイル画像 / ラージ画像
.image {
  background-position: 50% 50%;
  background-repeat: no-repeat;
  cursor: grabbing;
  overscroll-behavior: none;
  position: relative;
  width: 100%;
  height: 100%;

  // 補間アニメーションは重くなるため撤去
  // transition: background-position 100ms ease-out;

  [data-mode="false"] & {
    background-size: contain;
    cursor: grab;
  }
}

.loader {
  pointer-events: none;
}

.alt {
  color: white;
  line-height: var(--line-height-high);
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  white-space: nowrap;

  // 非SPレイアウト
  @include media-not-sp-layout() {
    padding: 1rem;
  }

  // SPレイアウト
  @include media-sp-layout() {
    font-size: 0.875rem;
    padding: 1rem 1rem calc(5rem + env(safe-area-inset-bottom));
  }

  &:empty,
  [data-mode="true"] & {
    display: none;
  }
}

// 壁紙設定ボタン / 画像を別タブで開くボタン / 閉じるボタン
.floating-button {
  background-color: rgb(0, 0, 0, 0.25);
  border-radius: var(--border-radius-middle);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  width: 4rem;
  min-height: 4rem;
  &:disabled,
  &[disabled="true"] {
    opacity: 0.25;
  }
  [data-mode="true"] & {
    display: none;
  }

  & > .svg-icon {
    fill: rgb(255, 255, 255, 0.75);
    font-size: 2rem;
  }

  &:focus, &:hover {
    background-color: rgb(0, 0, 0, 0.5);

    & > .svg-icon {
      fill: rgb(255, 255, 255);
    }
  }
}

// 前の画像ボタン
.previous-image-button {
  // 非SPレイアウト
  @include media-not-sp-layout() {
    left: 1rem;
  }

  // SPレイアウト
  @include media-sp-layout() {
    bottom: calc(1rem + env(safe-area-inset-bottom));
    left: 1rem;
  }
}

// 次の画像ボタン
.next-image-button {
  // 非SPレイアウト
  @include media-not-sp-layout() {
    right: 1rem;
  }

  // SPレイアウト
  @include media-sp-layout() {
    bottom: calc(1rem + env(safe-area-inset-bottom));
    left: 6rem;
  }
}

// 壁紙設定ボタン / 画像を別タブで開くボタン
.background-image-button,
.open-image-button {
  & > .svg-icon {
    fill: rgb(255, 255, 255, 0.25);
  }
}

// 壁紙設定ボタン
.background-image-button {
  top: 1rem;
  left: 1rem;
}

// 画像を別タブで開くボタン
.open-image-button {
  top: 1rem;
  left: 6rem;
}

// 閉じるボタン
.close-button {
  // 非SPレイアウト
  @include media-not-sp-layout() {
    top: 1rem;
    right: 1rem;
  }

  // SPレイアウト
  @include media-sp-layout() {
    bottom: calc(1rem + env(safe-area-inset-bottom));
    right: 1rem;
  }
}
</style>
