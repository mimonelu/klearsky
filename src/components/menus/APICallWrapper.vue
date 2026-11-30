<script lang="ts" setup>
import { inject, nextTick, reactive, ref } from "vue"
import Popover from "@/components/popovers/Popover.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import Util from "@/composables/util"

const emit = defineEmits<{(event: string): void}>()

const props = defineProps<{
  user: TTUser
  container?: HTMLElement
}>()

const mainState = inject("state") as MainState

const state = reactive<{
  display: boolean
}>({
  display: false,
})

const trigger = ref(null)

const popover = ref(null)

async function open () {
  state.display = true
  await nextTick()
  if (trigger.value == null || popover.value == null) {
    return
  }
  (popover.value as typeof Popover).open(
    trigger.value,
    {
      positionX: "left",
      positionY: "middle",
      directionX: "left",
      directionY: "middle",
      collideX: true,
      collideY: true,
      animationDirection: "left",
      isChild: true,
    }
  )
}

function close () {
  state.display = false
}

async function activate (type: string) {
  emit("close")
  if (mainState.atp.agent == null) {
    return
  }
  let response: Error | undefined | Response = undefined
  mainState.loaderDisplay = true
  switch (type) {
    case "getRecommendedDidCredentials": {
      response = await mainState.atp.agent.com.atproto.identity
        .getRecommendedDidCredentials()
          .then((value) => value)
          .catch((error) => error)
      break
    }
    case "resolveHandle": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.identity.resolveHandle",
        did: props.user.did,
        query: { handle: props.user.handle },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    case "describeRepo": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.repo.describeRepo",
        did: props.user.did,
        query: { repo: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    case "listMissingBlobs": {
      response = await mainState.atp.agent.com.atproto.repo
        .listMissingBlobs()
          .then((value) => value)
          .catch((error) => error)
      break
    }
    case "listRecords": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.repo.listRecords",
        did: props.user.did,
        query: {
          collection: "app.bsky.feed.post",
          repo: props.user.did,
        },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    case "checkAccountStatus": {
      response = await mainState.atp.agent.com.atproto.server
        .checkAccountStatus()
          .then((value) => value)
          .catch((error) => error)
      break
    }
    /* NOTICE: 重量過多のためコメントアウト
    case "getCheckout": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.getCheckout",
        did: props.user.did,
        query: { did: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    */
    case "getHead": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.getHead",
        did: props.user.did,
        query: { did: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    case "getLatestCommit": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.getLatestCommit",
        did: props.user.did,
        query: { did: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    /* NOTICE: 重量過多のためコメントアウト
    case "getRepo": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.getRepo",
        did: props.user.did,
        query: { did: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    */
    case "listBlobs": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.listBlobs",
        did: props.user.did,
        query: { did: props.user.did },
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
    case "listRepos": {
      response = await mainState.atp.fetchWithoutAgent({
        path: "com.atproto.sync.listRepos",
        did: props.user.did,
        query: {},
      })
        .then((value) => value)
        .catch((error) => error)
      break
    }
  }
  mainState.loaderDisplay = false
  if (response == null) {
    mainState.openErrorPopup("apiError", "APICallWrapper/activate")
    return
  }
  if (response instanceof Error) {
    mainState.openErrorPopup(response, "APICallWrapper/activate")
    return
  }
  const url = response.url
  let json: any = response
  if (response instanceof Response) {
    json = await response.json()
      .then((value) => value)
      .catch((error) => error)
    if (json instanceof Error) {
      mainState.openErrorPopup(json, "APICallWrapper/activate")
      return
    }
  }
  Util.displayJson(json, url)
}
</script>

<template>
  <button
    class="menu-ticker__sub-trigger"
    ref="trigger"
    @click.prevent.stop
    @mouseenter="open"
    @mouseleave="close"
  >
    <SVGIcon name="cursorLeft" />
    <span>{{ $t("callApi") }}</span>

    <!-- APIコールメニュー -->
    <Popover
      v-if="state.display"
      ref="popover"
      @close="close"
    >
      <menu class="list-menu">
        <!-- resolveHandle -->
        <button @click.prevent.stop="activate('resolveHandle')">
          <SVGIcon name="at" />
          <span translate="no">resolveHandle</span>
        </button>

        <!-- describeRepo -->
        <button @click.prevent.stop="activate('describeRepo')">
          <SVGIcon name="at" />
          <span translate="no">describeRepo</span>
        </button>

        <!-- listRecords -->
        <button @click.prevent.stop="activate('listRecords')">
          <SVGIcon name="at" />
          <span translate="no">listRecords (post)</span>
        </button>

        <!-- getCheckout -->
        <!-- NOTICE: 重量過多のためコメントアウト
        <button @click.prevent.stop="activate('getCheckout')">
          <SVGIcon name="at" />
          <span translate="no">getCheckout</span>
        </button>
        -->

        <!-- getHead -->
        <button @click.prevent.stop="activate('getHead')">
          <SVGIcon name="at" />
          <span translate="no">getHead</span>
        </button>

        <!-- getLatestCommit -->
        <button @click.prevent.stop="activate('getLatestCommit')">
          <SVGIcon name="at" />
          <span translate="no">getLatestCommit</span>
        </button>

        <!-- getRepo -->
        <!-- NOTICE: 重量過多のためコメントアウト
        <button @click.prevent.stop="activate('getRepo')">
          <SVGIcon name="at" />
          <span translate="no">getRepo</span>
        </button>
        -->

        <!-- listBlobs -->
        <button @click.prevent.stop="activate('listBlobs')">
          <SVGIcon name="at" />
          <span translate="no">listBlobs</span>
        </button>

        <!-- listRepos -->
        <button @click.prevent.stop="activate('listRepos')">
          <SVGIcon name="at" />
          <span translate="no">listRepos</span>
        </button>

        <template v-if="user.did === mainState.atp.data.did">
          <div class="list-menu__header">Yours</div>
          <hr />

          <!-- getRecommendedDidCredentials -->
          <button @click.prevent.stop="activate('getRecommendedDidCredentials')">
            <SVGIcon name="at" />
            <span translate="no">getRecommendedDidCred.</span>
          </button>

          <!-- listMissingBlobs -->
          <button @click.prevent.stop="activate('listMissingBlobs')">
            <SVGIcon name="at" />
            <span translate="no">listMissingBlobs</span>
          </button>

          <!-- checkAccountStatus -->
          <button @click.prevent.stop="activate('checkAccountStatus')">
            <SVGIcon name="at" />
            <span translate="no">checkAccountStatus</span>
          </button>
        </template>
      </menu>
    </Popover>
  </button>
</template>

<style lang="scss" scoped>
.popover {
  &:deep() {
    & > .popover__content {
      padding: 0.5rem;
    }
  }
}
</style>
