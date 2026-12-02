<script lang="ts" setup>
import { computed, inject, nextTick, reactive, ref, watch } from "vue"
import { RouterView, useRouter } from "vue-router"
import { differenceInDays } from "date-fns"
import ActivitySubscriptionItemTrigger from "@/components/next/ActivitySubscription/ActivitySubscriptionItemTrigger.vue"
import ActorStatusLivePanel from "@/components/next/ActorStatus/ActorStatusLivePanel.vue"
import AtmospherePopupTriggerList from "@/components/next/Atmosphere/AtmospherePopupTriggerList.vue"
import AuthorHandle from "@/components/labels/AuthorHandle.vue"
import AvatarButton from "@/components/next/Avatar/AvatarButton.vue"
import BlockButton from "@/components/next/UserBlock/BlockButton.vue"
import CollectionsContainer from "@/components/next/Collections/CollectionsContainer.vue"
import DisplayName from "@/components/labels/DisplayName.vue"
import FollowButton from "@/components/buttons/FollowButton.vue"
import HandleHistoryPopup from "@/components/popups/HandleHistoryPopup.vue"
import HtmlText from "@/components/labels/HtmlText.vue"
import LabelerSettingsPopupTrigger from "@/components/next/Labeler/LabelerSettingsPopupTrigger.vue"
import LabelerSubscribeToggle from "@/components/next/Labeler/LabelerSubscribeToggle.vue"
import LabelTags from "@/components/buttons/LabelTags.vue"
import LazyImage from "@/components/images/LazyImage.vue"
import KnownFollowers from "@/components/lists/KnownFollowers.vue"
import MuteButton from "@/components/next/UserMute/MuteButton.vue"
import MyProfileMenuButton from "@/components/next/MyProfileMenu/MyProfileMenuButton.vue"
import PageHeader from "@/components/shells/PageHeader.vue"
import PageHeaderButtons from "@/components/shells/PageHeaderButtons.vue"
import Popover from "@/components/popovers/Popover.vue"
import Post from "@/components/compositions/Post.vue"
import ProfileLinkList from "@/components/next/ProfileLink/ProfileLinkList.vue"
import QuoteMuteButton from "@/components/next/QuoteMute/QuoteMuteButton.vue"
import RepostMuteButton from "@/components/next/RepostMute/RepostMuteButton.vue"
import SVGIcon from "@/components/images/SVGIcon.vue"
import VerifierIcon from "@/components/next/Verification/VerifierIcon.vue"
import VerifiedIcon from "@/components/next/Verification/VerifiedIcon.vue"
import ViewerLabels from "@/components/labels/ViewerLabels.vue"
import Generations from "@/composables/main-state/generations"
import Util from "@/composables/util"
import { useContentLabels } from "@/composables/util/use-content-labels"

const router = useRouter()

const mainState = inject("state") as MainState

const svgIconNamesOfPostTabButton: { [k: string]: string } = {
  "profile-feeds": "post",
  "profile-feeds-with-replies": "posts",
  "profile-feeds-with-media": "image",
  "profile-feeds-with-video": "video",
  "profile-repost": "repost",
  "profile-like": "like",
}

const labelsOfPostTabButton: { [k: string]: string } = {
  "profile-feeds": "post",
  "profile-feeds-with-replies": "reply",
  "profile-feeds-with-media": "media",
  "profile-feeds-with-video": "video",
  "profile-repost": "reposts",
  "profile-like": "likes",
}

const state = reactive<{
  handleHistoryPopupDisplay: boolean
  profilePostPopoverDisplay: boolean
  profileFollowingPopoverDisplay: boolean
  profileFollowerPopoverDisplay: boolean
}>({
  handleHistoryPopupDisplay: false,
  profilePostPopoverDisplay: false,
  profileFollowingPopoverDisplay: false,
  profileFollowerPopoverDisplay: false,
})

const loaderDisplay = computed((): boolean => {
  return mainState.currentProfile == null && mainState.listLoaderDisplay
})

const svgIconNameOfPostTabButton = computed((): string => {
  return svgIconNamesOfPostTabButton[(router.currentRoute.value.name ?? "") as string] ?? "post"
})

const svgIconNamesOfSortTabButton: { [k: string]: string } = {
  latest: "fire",
  top: "star",
}

const labelsOfSortTabButton: { [k: string]: string } = {
  latest: "sortLatest",
  top: "sortTop",
}

function svgIconNameOfSortTabButton (sort: undefined | "latest" | "top"): string {
  return svgIconNamesOfSortTabButton[sort ?? ""] ?? "people"
}

function labelOfSortTabButton (sort: undefined | "latest" | "top", fallbackKey: string): string {
  return labelsOfSortTabButton[sort ?? ""] ?? fallbackKey
}

const labelOfPostTabButton = computed((): string => {
  return labelsOfPostTabButton[(router.currentRoute.value.name ?? "") as string] ?? "post"
})

const isPagePostFeeds = computed((): boolean => {
  return router.currentRoute.value.name === "profile-feeds"
})

const isPagePostFeedsWithReplies = computed((): boolean => {
  return router.currentRoute.value.name === "profile-feeds-with-replies"
})

const isPagePostFeedsWithMedia = computed((): boolean => {
  return router.currentRoute.value.name === "profile-feeds-with-media"
})

const isPagePostFeedsWithVideo = computed((): boolean => {
  return router.currentRoute.value.name === "profile-feeds-with-video"
})

const isPageRepostList = computed((): boolean => {
  return router.currentRoute.value.name === "profile-repost"
})

const isPageLikeList = computed((): boolean => {
  return router.currentRoute.value.name === "profile-like"
})

const isPageFollowingList = computed((): boolean => {
  return router.currentRoute.value.name === "profile-following"
})

const isPageFollowerList = computed((): boolean => {
  return router.currentRoute.value.name === "profile-follower"
})

const isLabeler = computed((): boolean => {
  return mainState.currentProfile?.associated?.labeler ?? false
})

const numberOfPostsPerDay = computed((): undefined | number => {
  if (mainState.currentProfile?.createdAt == null) {
    return
  }
  const days = differenceInDays(
    new Date(),
    new Date(mainState.currentProfile.createdAt)
  )
  return days > 0
    ? Math.ceil(mainState.currentProfile.postsCount / days)
    : mainState.currentProfile.postsCount
})

// 登録時に使用したスターターパック
const joinedStarterPackUrl = computed((): undefined | string => {
  return mainState.currentProfile?.joinedViaStarterPack != null
    ? Util.officialUrl.starterPack(
      mainState.currentProfile.joinedViaStarterPack.creator.handle,
      mainState.currentProfile.joinedViaStarterPack.uri
    )
    : undefined
})

// ラベル対応

const hasNoUnauthenticated = computed((): boolean => {
  return mainState.hasLabel("!no-unauthenticated", mainState.currentProfile?.labels)
})

// ラベル対応
const {
  hasBlurContentLabel,
  hasBlurMediaLabel,
  hasHideLabel,
} = useContentLabels(
  computed(() => undefined),
  computed(() => mainState.currentProfile?.labels)
)

const hasBlurLabel = computed((): boolean => {
  return hasBlurContentLabel.value || hasBlurMediaLabel.value
})

// アクターステータス - LIVE
const hasLive = computed((): boolean => {
  return (
    mainState.currentProfile?.status?.isActive == true &&
    mainState.currentProfile?.status.status === "app.bsky.actor.status#live"
  )
})

function toggleFolding () {
  Util.blurElement()
  mainState.profileFolding = !mainState.profileFolding
  window.scrollTo({ left: 0, top: 0 })
}

function openImagePopup (uri: string) {
  if (uri === "") return
  mainState.imagePopupProps.images = [{
    largeUri: uri,
    smallUri: "",
  }]
  mainState.imagePopupProps.alts = [""]
  mainState.imagePopupProps.index = 0
  mainState.imagePopupProps.display = true
}

async function toggleNoUnauthenticated () {
  if (mainState.userProfile == null) {
    return
  }
  const params: TTUpdateProfileParams = {
    displayName: mainState.userProfile.displayName ?? "",
    description: mainState.userProfile.description ?? "",
    pronouns: mainState.userProfile.pronouns ?? "",
    labels: mainState.userProfile.labels
      ?.filter((label) => {
        return !label.ver
      })
      .map((label) => {
        return label.val
      }) ?? [],
    avatar: null,
    detachAvatar: [false],
    banner: null,
    detachBanner: [false],
  }

  // 外部公開状態の追加／削除
  if (hasNoUnauthenticated.value) {
    const index = params.labels.indexOf("!no-unauthenticated")
    if (index !== - 1) {
      params.labels.splice(index, 1)
    }
  } else {
    if (!params.labels.includes("!no-unauthenticated")) {
      params.labels.push("!no-unauthenticated")
    }
  }

  // 待機中に別のプロフィールへ遷移した場合に備え、世代番号を先に控えておく
  const generation = Generations.profile.current()

  mainState.centerLoaderDisplay = true
  await mainState.updateUserProfile(params)
  const did = mainState.atp.session?.did
  if (did != null) {
    await Util.wait(1000)
    await mainState.fetchCurrentProfile(did, generation)
  }
  mainState.centerLoaderDisplay = false
}

// おすすめアルゴリズムへの表示の拒否（未取得、または取得に失敗した場合は `undefined`）
// プロフィールのレスポンスに含まれないため、自分のプロフィールを表示した時にレコードを取得する
const hideFromAlgorithmicRecommendations = ref<undefined | boolean>(undefined)

// 自分のプロフィールを表示している場合のみ、利用中のアカウントの DID を返す
function getMyProfileDid (): undefined | string {
  return mainState.isMyProfile() ? mainState.atp.session?.did : undefined
}

watch(getMyProfileDid, async (did?: string) => {
  hideFromAlgorithmicRecommendations.value = undefined
  if (did == null) {
    return
  }
  const result = await mainState.atp.fetchContentVisibilityDeclaration()

  // 待機中に別のプロフィールやアカウントへ切り替わっていたら反映しない
  if (getMyProfileDid() !== did) {
    return
  }

  if (result instanceof Error) {
    return
  }
  hideFromAlgorithmicRecommendations.value = result
}, { immediate: true })

async function toggleHideFromAlgorithmicRecommendations () {
  const did = getMyProfileDid()
  if (did == null || hideFromAlgorithmicRecommendations.value == null) {
    return
  }
  const value = !hideFromAlgorithmicRecommendations.value
  mainState.centerLoaderDisplay = true

  // NOTICE: AtpAgent に更新用のメソッドがないため、直接レコードを更新している
  const result = await mainState.atp.updateRecord(
    did,
    "app.bsky.actor.contentVisibilityDeclaration",
    `at://${did}/app.bsky.actor.contentVisibilityDeclaration/self`,
    {
      "$type": "app.bsky.actor.contentVisibilityDeclaration",
      hideFromAlgorithmicRecommendations: value,
    }
  )

  mainState.centerLoaderDisplay = false
  if (result instanceof Error) {
    mainState.openErrorPopup(result, "ProfileView/toggleHideFromAlgorithmicRecommendations")
    return
  }

  // 待機中に別のプロフィールやアカウントへ切り替わっていたら反映しない
  if (getMyProfileDid() !== did) {
    return
  }

  hideFromAlgorithmicRecommendations.value = value
}

function openActorStatusEditPopup () {
  Util.blurElement()
  mainState.openActorStatusEditPopup()
}

function openActivitySubscriptionPermissionPopup () {
  Util.blurElement()
  mainState.openActivitySubscriptionPermissionPopup()
}

function openHandleHistoryPopup () {
  if (mainState.currentProfile?.__log == null) return
  state.handleHistoryPopupDisplay = true
}

function closeHandleHistoryPopup () {
  state.handleHistoryPopupDisplay = false
}

function openProfilePopover ($event: Event) {
  Util.blurElement()
  mainState.profilePopoverProps.isUser = mainState.isMyProfile()
  mainState.profilePopoverProps.user = mainState.currentProfile as TTProfile
  mainState.profilePopoverFrom = "profile-view"
  mainState.openProfilePopover($event.target)
}

function makeLabelWithSuffix (label: string, value?: number): string {
  if (!value) {
    return label
  }
  return `${value.toLocaleString()} ${label.toLowerCase()}`
}

// プロフィールポストポップオーバー

const postPopover = ref(null)

async function openProfilePostPopover ($event: Event) {
  Util.blurElement()
  state.profilePostPopoverDisplay = true
  await nextTick()
  if (postPopover.value == null) {
    return
  }
  (postPopover.value as typeof Popover).open(
    $event.target,
    {
      positionX: "left",
      positionY: "bottom",
      directionX: "right",
      directionY: "down",
      collideX: true,
      collideY: true,
      animationDirection: "down",
      isChild: false,
    }
  )
}

function closeProfilePostPopover () {
  state.profilePostPopoverDisplay = false
}

// プロフィールフォローイングポップオーバー

const followingPopover = ref(null)

async function openProfileFollowingPopover ($event: Event) {
  Util.blurElement()
  state.profileFollowingPopoverDisplay = true
  await nextTick()
  if (followingPopover.value == null) {
    return
  }
  (followingPopover.value as typeof Popover).open(
    $event.target,
    {
      positionX: "right",
      positionY: "bottom",
      directionX: "left",
      directionY: "down",
      collideX: true,
      collideY: true,
      animationDirection: "down",
      isChild: false,
    }
  )
}

function closeProfileFollowingPopover () {
  state.profileFollowingPopoverDisplay = false
}

// プロフィールフォロワーポップオーバー

const followerPopover = ref(null)

async function openProfileFollowerPopover ($event: Event) {
  Util.blurElement()
  state.profileFollowerPopoverDisplay = true
  await nextTick()
  if (followerPopover.value == null) {
    return
  }
  (followerPopover.value as typeof Popover).open(
    $event.target,
    {
      positionX: "right",
      positionY: "bottom",
      directionX: "left",
      directionY: "down",
      collideX: true,
      collideY: true,
      animationDirection: "down",
      isChild: false,
    }
  )
}

function closeProfileFollowerPopover () {
  state.profileFollowerPopoverDisplay = false
}

// 固定ポスト

function updateThisPostThread (newPosts: Array<TTPost>) {
  if (mainState.currentAuthorPostOfPinnedPost != null) {
    Util.updatePostProps(mainState.currentAuthorPostOfPinnedPost, newPosts[0])
  }
}

function removeThisPost () {
  mainState.currentAuthorPostOfPinnedPost = undefined
}
</script>

<template>
  <div
    class="profile-view"
    :data-folding="mainState.profileFolding"
    :data-is-my-profile="mainState.isMyProfile()"
    :data-log-loaded="mainState.currentProfile?.__log != null"
  >
    <Portal to="router-view-wrapper-header">
      <PageHeader
        :hasBackButton="true"
        :title="mainState.currentProfile?.displayName || mainState.currentProfile?.handle"
      >
        <template #right>
          <PageHeaderButtons />
        </template>
      </PageHeader>
    </Portal>

    <!-- バナーコンテナ -->
    <div class="banner-container">
      <!-- バナー -->
      <div
        v-if="
          !!mainState.currentProfile?.banner &&
          !hasHideLabel
        "
        class="banner"
        :data-blur="hasBlurLabel"
        @click="openImagePopup(mainState.currentProfile?.banner ?? '')"
      >
        <LazyImage :src="mainState.currentProfile?.banner" />
      </div>
      <div
        v-else
        class="banner--filled"
      />

      <!-- バナーコンテナ内ボタンコンテナ -->
      <div class="banner-container__button-container">
        <template v-if="
          !mainState.isMyProfile() &&
          mainState.currentProfile != null
        ">
          <!-- モデレーションボタンコンテナ -->
          <div class="moderation-button-container group-parts">
            <!-- 引用リポストミュートトグル -->
            <QuoteMuteButton :did="mainState.currentProfile.did" />

            <!-- リポストミュートトグル -->
            <RepostMuteButton :did="mainState.currentProfile.did" />

            <!-- ミュートトグル -->
            <MuteButton
              :did="mainState.currentProfile.did"
              :viewer="mainState.currentProfile.viewer"
            />
          </div>

          <!-- ブロックトグル -->
          <BlockButton
            :did="mainState.currentProfile.did"
            :viewer="mainState.currentProfile.viewer"
          />
        </template>

        <!-- プロフィールポップオーバートグル -->
        <button
          class="button--bordered button--nolabel menu-button"
          @click.stop="openProfilePopover"
        >
          <SVGIcon name="menu" />
          <span>&#160;</span>
        </button>
      </div>
    </div>

    <div class="profile-view__top-wrapper">
      <div class="profile-view__top">
        <div class="profile-view__details">
          <div class="profile-view__details__top">
            <!-- アバターボタン -->
            <div class="profile-view__details__top__left">
              <AvatarButton
                :image="
                  hasHideLabel
                    ? '/img/void.png'
                    : mainState.currentProfile?.avatar ?? '/img/void.png'
                "
                :blur="hasBlurLabel && !hasHideLabel"
                :isLabeler="isLabeler"
                :actorStatus="mainState.currentProfile?.status"
                :data-ignore="hasHideLabel"
              />
            </div>

            <div class="profile-view__details__top__right">
              <!-- 折り畳みトグル -->
              <button
                v-if="!loaderDisplay"
                class="button--bordered folding-toggle"
                @click="toggleFolding"
              >
                <SVGIcon :name="mainState.profileFolding ? 'cursorDown' : 'cursorUp'" />
              </button>

              <!-- Viewer ラベル -->
              <ViewerLabels :viewer="mainState.currentProfile?.viewer" />

              <!-- ラベルタグ -->
              <LabelTags
                :labels="mainState.currentProfile?.labels"
                :labelerDisplay="isLabeler"
                :automatedAccountDisplay="true"
                :unauthenticatedDisplay="true"
                :harmfulDisplay="true"
                :customDisplay="true"
                :userCreatedAt="mainState.currentProfile?.createdAt"
              />

              <div class="profile-view__name">
                <!-- 表示名 -->
                <DisplayName
                  :displayName="mainState.currentProfile?.displayName ?? '&emsp;'"
                  :pronouns="mainState.currentProfile?.pronouns"
                  :anonymizable="false"
                />

                <!-- 認証者アイコン -->
                <VerifierIcon
                  :did="mainState.currentProfile?.did"
                  :displayName="mainState.currentProfile?.displayName"
                  :verification="mainState.currentProfile?.verification"
                />

                <!-- 認証済みアイコン -->
                <VerifiedIcon
                  :did="mainState.currentProfile?.did"
                  :displayName="mainState.currentProfile?.displayName"
                  :verification="mainState.currentProfile?.verification"
                />
              </div>

              <!-- ハンドル -->
              <div class="handle">
                <a @click.stop="openHandleHistoryPopup">
                  <SVGIcon name="history" />
                  <AuthorHandle
                    :handle="mainState.currentProfile?.handle ?? '&nbsp;'"
                    :anonymizable="false"
                  />
                </a>
              </div>
            </div>
          </div>
          <div class="profile-view__details__bottom">
            <!-- アクターステータス - LIVE -->
            <ActorStatusLivePanel
              v-if="hasLive"
              :status="mainState.currentProfile?.status"
            />

            <!-- ボタンコンテナ -->
            <div
              v-if="mainState.currentProfile != null"
              class="button-container"
            >
              <!-- 段落ちボタンコンテナ -->
              <div
                v-if="!mainState.isMyProfile()"
                class="button-container__dropoff"
              >
                <!-- フォロートグル -->
                <FollowButton
                  :viewer="mainState.currentProfile.viewer"
                  :did="mainState.currentProfile.did"
                  :declarationDid="mainState.currentProfile.did"
                />

                <!-- 個別購読ポップアップトリガー -->
                <ActivitySubscriptionItemTrigger :user="mainState.currentProfile" />

                <!-- Known Followers -->
                <KnownFollowers
                  v-if="mainState.currentProfile?.viewer?.knownFollowers?.followers != null"
                  :followers="mainState.currentProfile.viewer.knownFollowers.followers"
                />
              </div>

              <!-- 段落ちなしボタンコンテナ -->
              <div class="button-container__nodropoff">
                <!-- 利用中ユーザー用ボタンコンテナ -->
                <div
                  v-if="mainState.isMyProfile()"
                  class="my-profile-button-container"
                >
                  <!-- プロフィール編集ボタン -->
                  <RouterLink
                    to="/profile/edit"
                    class="button edit-button"
                  >
                    <SVGIcon name="edit" />
                    <span>{{ $t("editProfile") }}</span>
                  </RouterLink>

                  <!-- 利用中ユーザー用メニューボタン -->
                  <MyProfileMenuButton
                    :hasNoUnauthenticated="hasNoUnauthenticated"
                    :hideFromAlgorithmicRecommendations="hideFromAlgorithmicRecommendations"
                    :hasLive="hasLive"
                    :allowSubscriptions="mainState.currentProfile.associated?.activitySubscription?.allowSubscriptions ?? 'followers'"
                    @toggleNoUnauthenticated="toggleNoUnauthenticated"
                    @toggleHideFromAlgorithmicRecommendations="toggleHideFromAlgorithmicRecommendations"
                    @openActorStatusEditPopup="openActorStatusEditPopup"
                    @openActivitySubscriptionPermissionPopup="openActivitySubscriptionPermissionPopup"
                  />
                </div>
              </div>
            </div>

            <!-- ラベラー行 -->
            <div
              v-if="isLabeler"
              class="group-parts"
            >
              <!-- ラベラーサブスクライブトグル -->
              <LabelerSubscribeToggle :labeler="mainState.currentLabeler" />

              <!-- ラベラー設定ポップアップトリガー -->
              <LabelerSettingsPopupTrigger :labeler="mainState.currentLabeler" />
            </div>

            <!-- 説明文 -->
            <HtmlText
              v-if="
                !hasHideLabel &&
                !!mainState.currentProfile?.description
              "
              class="description"
              dir="auto"
              :text="mainState.currentProfile?.description ?? '&emsp;'"
            />

            <!-- プロフィールリンク -->
            <ProfileLinkList :links="mainState.currentProfile?.links" />

            <!-- Atmosphere -->
            <AtmospherePopupTriggerList />

            <!-- Collections -->
            <CollectionsContainer :key="mainState.currentProfile?.did" />

            <div class="statistics">
              <!-- ポスト数 -->
              <dl class="posts-count">
                <dt>{{ $t("postsCount") }}</dt>
                <dd>{{ mainState.currentProfile?.postsCount?.toLocaleString() }}</dd>
              </dl>

              <!-- 1日あたりの投稿数 -->
              <dl
                v-if="numberOfPostsPerDay != null"
                class="number-of-posts-per-day"
              >
                <dt>{{ $t("numberOfPostsPerDay") }}</dt>
                <dd>{{ numberOfPostsPerDay.toLocaleString() }}</dd>
              </dl>

              <!-- フォローイング数 -->
              <dl class="follows-count">
                <dt>{{ $t("followingCount") }}</dt>
                <dd>{{ mainState.currentProfile?.followsCount?.toLocaleString() }}</dd>
              </dl>

              <!-- フォロワー数 -->
              <dl class="followers-count">
                <dt>{{ $t("followersCount") }}</dt>
                <dd>{{ mainState.currentProfile?.followersCount?.toLocaleString() }}</dd>
              </dl>

              <!-- アカウント作成日時 -->
              <dl
                v-if="mainState.currentProfile?.createdAt != null"
                class="created-at"
              >
                <dt>{{ $t("startedAt") }}</dt>
                <dd>{{ mainState.formatDate(mainState.currentProfile.createdAt) }} ({{ differenceInDays(new Date(), new Date(mainState.currentProfile.createdAt)) }}{{ $t("daysAgo") }})</dd>

                <!-- 登録時に使用したスターターパック -->
                <dd v-if="joinedStarterPackUrl != null">
                  <a
                    class="button--plain joined-starter-pack"
                    :href="joinedStarterPackUrl"
                    rel="noreferrer"
                    target="_blank"
                    :title="$t('joinedStarterPack')"
                  >
                    <SVGIcon name="cards" />
                  </a>
                </dd>
              </dl>

              <!-- 最終アクティビティ日時 -->
              <dl
                v-if="mainState.currentAuthorLatestActivityDate != null"
                class="latest-activity-date"
              >
                <dt>{{ $t("latestActivityDate") }}</dt>
                <dd>{{ mainState.formatDate(mainState.currentAuthorLatestActivityDate) }}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- タブ -->
    <div
      class="tab-container"
      :data-disabled="loaderDisplay"
    >
      <!-- メインタブ -->
      <div class="tab">
        <!-- プロフィールポストポップオーバートリガー -->
        <button
          type="button"
          class="tab__button tab__button--post"
          :class="
            isPagePostFeeds ||
            isPagePostFeedsWithReplies ||
            isPagePostFeedsWithMedia ||
            isPagePostFeedsWithVideo ||
            isPageRepostList ||
            isPageLikeList
              ? 'router-link-active'
              : ''
          "
          to="{ path: '/profile/feeds', query: { account: mainState.currentProfile?.did } }"
          @click.stop.self="openProfilePostPopover"
        >
          <SVGIcon :name="svgIconNameOfPostTabButton" />
          <span>{{ $t(labelOfPostTabButton) }}</span>
          <SVGIcon :name="state.profilePostPopoverDisplay ? 'cursorUp' : 'cursorDown'" />

          <!-- プロフィールポストポップオーバー -->
          <Popover
            v-if="state.profilePostPopoverDisplay"
            class="profile-post-popover"
            ref="postPopover"
            @close="closeProfilePostPopover"
          >
            <menu class="list-menu">
              <!-- ポストページリンク -->
              <Component
                :is="isPagePostFeeds ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPagePostFeeds"
                :to="{ path: '/profile/feeds', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="post" />
                <span>{{ $t("posts") }}</span>
              </Component>

              <!-- リプライ付きポストページリンク -->
              <Component
                :is="isPagePostFeedsWithReplies ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPagePostFeedsWithReplies"
                :to="{ path: '/profile/feeds-with-replies', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="posts" />
                <span>{{ $t("postWithReplies") }}</span>
              </Component>

              <!-- メディア一覧ページリンク -->
              <Component
                :is="isPagePostFeedsWithMedia ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPagePostFeedsWithMedia"
                :to="{ path: '/profile/feeds-with-media', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="image" />
                <span>{{ $t("postWithMedia") }}</span>
              </Component>

              <!-- 動画一覧ページリンク -->
              <Component
                :is="isPagePostFeedsWithVideo ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPagePostFeedsWithVideo"
                :to="{ path: '/profile/feeds-with-video', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="video" />
                <span>{{ $t("postWithVideo") }}</span>
              </Component>

              <!-- リポスト一覧ページリンク -->
              <Component
                :is="isPageRepostList ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPageRepostList"
                :to="{ path: '/profile/repost', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="repost" />
                <span>{{ $t("reposts") }}</span>
              </Component>

              <!-- いいね一覧ページリンク -->
              <Component
                v-if="mainState.isMyProfile()"
                :is="isPageLikeList ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="isPageLikeList"
                :to="{ path: '/profile/like', query: { account: mainState.currentProfile?.did } }"
                @click.stop="closeProfilePostPopover"
              >
                <SVGIcon name="like" />
                <span>{{ $t("likes") }}</span>
              </Component>
            </menu>
          </Popover>
        </button>

        <!-- カスタムフィードタブボタン -->
        <RouterLink
          class="tab__button tab__button--feed"
          :to="{ path: '/profile/feed-generators', query: { account: mainState.currentProfile?.did } }"
          :title="$t('customFeeds')"
          :data-disabled="!mainState.currentProfile?.associated?.feedgens"
        >
          <SVGIcon name="feed" />
          <span>{{ makeLabelWithSuffix($t("feeds"), mainState.currentProfile?.associated?.feedgens) }}</span>
        </RouterLink>

        <!-- リストタブボタン -->
        <RouterLink
          class="tab__button tab__button--list"
          :to="{ path: '/profile/list', query: { account: mainState.currentProfile?.did } }"
          :title="$t('lists')"
          :data-disabled="!mainState.currentProfile?.associated?.lists"
        >
          <SVGIcon name="list" />
          <span>{{ makeLabelWithSuffix($t("lists"), mainState.currentProfile?.associated?.lists) }}</span>
        </RouterLink>

        <!-- スターターパックタブボタン -->
        <RouterLink
          class="tab__button tab__button--starter-pack"
          :to="{ path: '/profile/starterPacks', query: { account: mainState.currentProfile?.did } }"
          :title="$t('starterPacks')"
          :data-disabled="!mainState.currentProfile?.associated?.starterPacks"
        >
          <SVGIcon name="cards" />
          <span>{{ makeLabelWithSuffix($t("packs"), mainState.currentProfile?.associated?.starterPacks) }}</span>
        </RouterLink>
      </div>

      <!-- ユーザータブ -->
      <div class="tab">
        <!-- 関連ユーザータブボタン -->
        <RouterLink
          class="tab__button"
          :to="{ path: '/profile/suggested-follows', query: { account: mainState.currentProfile?.did } }"
          :title="$t('suggestedFollows')"
        >
          <SVGIcon name="star" />
          <span>{{ $t("suggestedFollows") }}</span>
        </RouterLink>

        <!-- フォローイングタブボタン -->
        <button
          type="button"
          class="tab__button tab__button--post"
          :class="isPageFollowingList ? 'router-link-active' : ''"
          @click.stop.self="openProfileFollowingPopover"
        >
          <SVGIcon :name="svgIconNameOfSortTabButton(mainState.currentFollowingsSort)" />
          <span>{{ $t(labelOfSortTabButton(mainState.currentFollowingsSort, 'followings')) }}</span>
          <SVGIcon :name="state.profileFollowingPopoverDisplay ? 'cursorUp' : 'cursorDown'" />

          <!-- プロフィールフォローイングポップオーバー -->
          <Popover
            v-if="state.profileFollowingPopoverDisplay"
            class="profile-following-popover"
            ref="followingPopover"
            @close="closeProfileFollowingPopover"
          >
            <menu class="list-menu">
              <!-- 新着順 -->
              <Component
                :is="mainState.currentFollowingsSort === 'latest' ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="mainState.currentFollowingsSort === 'latest'"
                :to="{
                  path: '/profile/following',
                  query: {
                    account: mainState.currentProfile?.did,
                    sort: 'latest',
                  },
                }"
                @click.stop="closeProfileFollowingPopover"
              >
                <SVGIcon name="fire" />
                <span>{{ $t("sortLatest") }}</span>
              </Component>

              <!-- 人気順 -->
              <Component
                :is="mainState.currentFollowingsSort === 'top' ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="mainState.currentFollowingsSort === 'top'"
                :to="{
                  path: '/profile/following',
                  query: {
                    account: mainState.currentProfile?.did,
                    sort: 'top',
                  },
                }"
                @click.stop="closeProfileFollowingPopover"
              >
                <SVGIcon name="star" />
                <span>{{ $t("sortTop") }}</span>
              </Component>
            </menu>
          </Popover>
        </button>

        <!-- フォロワータブボタン -->
        <button
          type="button"
          class="tab__button tab__button--post"
          :class="isPageFollowerList ? 'router-link-active' : ''"
          @click.stop.self="openProfileFollowerPopover"
        >
          <SVGIcon :name="svgIconNameOfSortTabButton(mainState.currentFollowersSort)" />
          <span>{{ $t(labelOfSortTabButton(mainState.currentFollowersSort, 'followers')) }}</span>
          <SVGIcon :name="state.profileFollowerPopoverDisplay ? 'cursorUp' : 'cursorDown'" />

          <!-- プロフィールフォロワーポップオーバー -->
          <Popover
            v-if="state.profileFollowerPopoverDisplay"
            class="profile-follower-popover"
            ref="followerPopover"
            @close="closeProfileFollowerPopover"
          >
            <menu class="list-menu">
              <!-- 新着順 -->
              <Component
                :is="mainState.currentFollowersSort === 'latest' ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="mainState.currentFollowersSort === 'latest'"
                :to="{
                  path: '/profile/follower',
                  query: {
                    account: mainState.currentProfile?.did,
                    sort: 'latest',
                  },
                }"
                @click.stop="closeProfileFollowerPopover"
              >
                <SVGIcon name="fire" />
                <span>{{ $t("sortLatest") }}</span>
              </Component>

              <!-- 人気順 -->
              <Component
                :is="mainState.currentFollowersSort === 'top' ? 'div' : 'RouterLink'"
                class="list-menu__item"
                :disabled="mainState.currentFollowersSort === 'top'"
                :to="{
                  path: '/profile/follower',
                  query: {
                    account: mainState.currentProfile?.did,
                    sort: 'top',
                  },
                }"
                @click.stop="closeProfileFollowerPopover"
              >
                <SVGIcon name="star" />
                <span>{{ $t("sortTop") }}</span>
              </Component>
            </menu>
          </Popover>
        </button>
      </div>
    </div>

    <!-- 固定ポスト -->
    <Post
      v-if="
        isPagePostFeeds &&
        mainState.currentAuthorPostOfPinnedPost != null
      "
      :key="mainState.currentAuthorPostOfPinnedPost.uri"
      position="post"
      :post="mainState.currentAuthorPostOfPinnedPost"
      class="pinned-post"
      @updateThisPostThread="updateThisPostThread as unknown"
      @removeThisPost="removeThisPost as unknown"
    >
      <template #post-before>
        <div class="pinned-post__header">
          <SVGIcon name="pinOutline" />
          <span>{{ $t("pinnedPost") }}</span>
        </div>
      </template>
    </Post>

    <RouterView class="profile-view__router-view" />

    <!-- ハンドル履歴ポップアップ -->
    <Transition>
      <HandleHistoryPopup
        v-if="state.handleHistoryPopupDisplay"
        :log="mainState.currentProfile?.__log"
        @close="closeHandleHistoryPopup"
      />
    </Transition>
  </div>
</template>

<style lang="scss" scoped>
.profile-view {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  position: relative;

  --avatar-size: 10rem;

  // SPレイアウト
  @include media-sp-layout() {
    --avatar-size: 5rem;
  }

  // 非SPレイアウト
  @include media-not-sp-layout() {
    --avatar-size: 10rem;
  }

  // 折り畳み
  &[data-folding="true"] {
    .banner,
    .banner--filled,
    .banner-container__button-container,
    .label-tags,
    .known-followers,
    .profile-view__details__bottom {
      display: none;
    }

    .profile-view__details,
    .avatar-button {
      --avatar-size: 3.5rem;
      position: unset;
    }
  }

  &__top-wrapper {
    position: relative;
  }

  &__top {
    display: flex;
    flex-direction: column;
    grid-gap: 0.5rem;
    padding: 1rem;
    position: relative;
  }

  &__details {
    display: flex;
    flex-direction: column;
    grid-gap: 1rem;

    &__top {
      display: grid;
      grid-template-columns: var(--avatar-size) 1fr;
      grid-gap: 1rem;
      position: relative;

      &__right {
        flex-grow: 1;
        overflow: hidden;
      }
    }

    &__bottom {
      display: flex;
      flex-direction: column;
      grid-gap: 1rem;
    }
  }

  &__name {
    .display-name {
      display: inline;
      vertical-align: middle;
      word-break: break-all;
    }

    // 認証者アイコン
    // 認証済みアイコン
    .verifier-icon,
    .verified-icon {
      display: inline-block;
      font-size: 1.25rem;
      margin-left: 0.5rem;
      vertical-align: middle;
    }
  }
}

// バナーコンテナ
.banner-container {
  position: relative;

  // バナーコンテナ内ボタンコンテナ
  &__button-container {
    display: flex;
    grid-gap: 0.5rem;
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
  }
}

// バナー
.banner,
.banner--filled {
  aspect-ratio: 3 / 1;
}
.banner {
  cursor: pointer;
  object-fit: cover;
  overflow: hidden;
  &[data-blur="true"] .lazy-image {
    filter: blur(1rem);
  }
}
.banner,
.banner--filled {
  background-color: rgb(var(--bg-sub-color));
}

// プロフィールポップオーバートグル
.menu-button {
  background-color: rgb(var(--bg-color));
  min-width: 4rem;
  max-width: 4rem;
}

// アバターボタン
.avatar-button {
  font-size: var(--avatar-size);
  &[data-ignore="true"] {
    pointer-events: none;
  }

  // 非SPレイアウト
  .profile-view[data-folding="false"] & {
    @include media-not-sp-layout() {
      margin-top: calc(var(--avatar-size) * -0.5 - 1rem);
    }
  }
}

// 折り畳みトグル
.folding-toggle {
  float: right;
  margin-left: 0.5rem;
  padding: 0.375em 1em;
}

// Viewer ラベル
.viewer-labels {
  font-size: 0.75rem;
  margin-bottom: 0.5rem;
  &:empty {
    display: contents;
  }
}

// ラベルタグ
.label-tags {
  --alpha: 0.75;
  font-size: 0.75rem;
  margin-bottom: 0.25rem;
}

// 表示名
.display-name {
  display: contents;
  pointer-events: none;

  &:deep() {
    & > span {
      white-space: pre-line;
      word-break: break-all;
    }

    .display-name__name {
      font-size: 1.5rem;
    }
  }
}

// ハンドル
.handle {
  display: flex;
  margin-top: 0.25rem;

  & > a {
    display: flex;
    align-items: center;
    grid-gap: 0.375rem;
    overflow: hidden;

    & > .svg-icon {
      fill: rgb(var(--fg-color), 0.5);
    }
    [data-log-loaded="true"] & {
      & > .svg-icon {
        fill: rgb(var(--accent-color), 0.875);
      }
      &:focus, &:hover {
        & > .svg-icon {
          fill: rgb(var(--accent-color));
        }
      }
    }
    [data-log-loaded="false"] & > .svg-icon {
      display: none;
    }

    & > .author-handle {
      color: rgb(var(--fg-color), 0.5);
      font-size: 1rem;
      font-weight: bold;
      line-height: var(--line-height-middle);
      overflow: hidden;
      text-overflow: ellipsis;
      user-select: text;
      white-space: nowrap;
    }
    [data-log-loaded="true"] & > .author-handle {
      color: rgb(var(--accent-color), 0.875);
      cursor: pointer;
      &:focus, &:hover {
        color: rgb(var(--accent-color));
      }
    }
  }
}

// ボタンコンテナ
.button-container {
  display: flex;
  align-items: flex-start;
  grid-gap: 0.5rem;

  // 段落ちボタンコンテナ
  &__dropoff {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    grid-gap: 0.5rem;
  }

  // 段落ちなしボタンコンテナ
  &__nodropoff {
    display: flex;
    justify-content: space-between;
    flex-grow: 1;
    grid-gap: 0.5rem;
  }
}

// 利用中ユーザー用ボタンコンテナ
.my-profile-button-container {
  display: flex;
  grid-gap: 0.5rem;
}

// Known Followers
.known-followers {
  font-size: 2rem;
}

.edit-button,
.follow-button,
.mute-button,
.block-button,
.menu-button {
  &:deep() {
    & > span {
      font-size: 0.875rem;
    }

    & > .svg-icon {
      font-size: 1rem;
    }
  }
}
.edit-button {
  & > .svg-icon {
    font-size: 0.875rem;
  }
}

.block-button {
  min-width: 3rem;
  max-width: 3rem;
}

// ラベラーサブスクライブトグル
// ラベラー設定ポップアップトリガー
.labeler-subscribe-toggle:deep(),
.labeler-settings-popup-trigger:deep() {
  & > span {
    font-size: 0.875rem;
  }
}

.description {
  background-color: rgb(var(--fg-color), 0.0625);
  border-radius: var(--border-radius-middle);
  padding: 1rem;
  line-height: var(--line-height-high);
  user-select: text;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.statistics {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  grid-gap: 0.5rem;
  padding-right: 2rem;
  position: relative;

  dl {
    display: flex;
    align-items: baseline;
    grid-gap: 0.25rem;
    overflow: hidden;

    & > dt {
      color: rgb(var(--fg-color), 0.5);
      font-size: 0.875rem;
      line-height: var(--line-height-middle);
    }

    & > dd {
      color: rgb(var(--fg-color), 0.75);
      font-weight: bold;
    }
  }
}

// 登録時に使用したスターターパック
.joined-starter-pack {
  --fg-color: var(--starter-pack-color);
  margin: -0.5em -0.5em -0.5em -0.25em;
  padding: 0.5em;
}

.tab-container {
  background-color: rgb(var(--bg-color), var(--main-area-opacity));
  // BORDERED_DESIGN: border-top: 1px solid rgb(var(--fg-color), 0.25);
  // BORDERED_DESIGN: border-bottom: 1px solid rgb(var(--fg-color), 0.25);
  position: sticky;
  top: 3rem;
  z-index: 2;
  &[data-disabled="true"] {
    pointer-events: none;
  }

  // SPレイアウトではタブボタンを小さめに
  @include media-sp-layout() {
    .tab__button {
      grid-gap: 0.375rem;

      & > .svg-icon,
      & > span {
        font-size: 0.875rem;
      }
    }
  }

  .tab__button--post {
    min-width: 28.75%;
  }
}

.profile-post-popover,
.profile-following-popover,
.profile-follower-popover {
  &:deep() {
    & > .popover__content {
      padding: 0.5rem;
    }
  }
}

// 固定ポスト
.pinned-post {
  background-color: rgb(var(--pinned-post-color), 0.125);

  &__header {
    display: flex;
    align-items: center;
    grid-gap: 0.5em;
    font-size: 0.875em;
    margin-bottom: 0.75em;
    overflow: hidden;
    white-space: nowrap;

    & > .svg-icon {
      fill: rgb(var(--pinned-post-color));
    }

    & > span {
      color: rgb(var(--pinned-post-color));
      font-weight: bold;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.feed-list,
.user-box-list {
  flex-grow: 1;
}
</style>
