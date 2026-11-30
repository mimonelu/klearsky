import blurElement from "@/composables/util/blur-element"
import cache from "@/composables/util/cache"
import cipher from "@/composables/util/cipher"
import debounce from "@/composables/util/debounce"
import sanitizePostsOrFeeds from "@/composables/util/sanitize-posts-or-feeds"
import createEmbed from "@/composables/util/create-embed"
import createGeneration from "@/composables/util/create-generation"
import displayJson from "@/composables/util/display-json"
import downloadBlob from "@/composables/util/download-blob"
import downloadImage from "@/composables/util/download-image"
import fetchProfileLinkIcon from "@/composables/util/fetch-profile-link-icon"
import fetchServiceStatus from "@/composables/util/fetch-service-status"
import fetchWithTimeout from "@/composables/util/fetch-with-timeout"
import getAspectRatio from "@/composables/util/get-aspect-ratio"
import getBlobCid from "@/composables/util/get-blob-cid"
import getGraphemeLength from "@/composables/util/get-grapheme-length"
import getPdsEndpoint from "@/composables/util/get-pds-endpoint"
import getRkey from "@/composables/util/get-rkey"
import getUserLanguage from "@/composables/util/get-user-language"
import inheritQuoteCustom from "@/composables/util/inherit-quote-custom"
import injectFoldingToFeeds from "@/composables/util/inject-folding-to-feeds"
import isNewerJwt from "@/composables/util/is-newer-jwt"
import isQuotePost from "@/composables/util/is-quote-post"
import makeCustomLinks from "@/composables/util/make-custom-links"
import makeLightningLinks from "@/composables/util/make-lightning-links"
import mergeFeeds from "@/composables/util/merge-feeds"
import officialUrl from "@/composables/util/official-url"
import parseOgp from "@/composables/util/parse-ogp"
import resolveEmbed from "@/composables/util/resolve-embed"
import safeJson from "@/composables/util/safe-json"
import safeExternalUrl from "@/composables/util/safe-external-url"
import safeUrl from "@/composables/util/safe-url"
import setArray from "@/composables/util/set-array"
import sortFeeds from "@/composables/util/sort-feeds"
import storage from "@/composables/util/storage"
import sanitizePreferences from "@/composables/util/sanitize-preferences"
import sanitizeServiceStatus from "@/composables/util/sanitize-service-status"
import shortenLinks from "@/composables/util/shorten-links"
import toPostLike from "@/composables/util/to-post-like"
// import translateInDeepL from "@/composables/util/translate-in-deep-l" // DeepL: 未使用
import translateInExternalService from "@/composables/util/translate-in-external-service"
import translateInMyMemory from "@/composables/util/translate-in-my-memory"
import translateText from "@/composables/util/translate-text"
import traverseJson from "@/composables/util/traverse-json"
import unicodeSubstring from "@/composables/util/unicode-substring"
import updatePostProps from "@/composables/util/update-post-props"
import uri from "@/composables/util/uri"
import wait from "@/composables/util/wait"
import waitProp from "@/composables/util/wait-prop"
import writeTextToClipboard from "@/composables/util/write-text-to-clipboard"

export default {
  blurElement,
  cache,
  ...cipher,
  debounce,
  sanitizePostsOrFeeds,
  createEmbed,
  createGeneration,
  displayJson,
  downloadBlob,
  downloadImage,
  fetchProfileLinkIcon,
  fetchServiceStatus,
  fetchWithTimeout,
  getAspectRatio,
  getBlobCid,
  getGraphemeLength,
  getPdsEndpoint,
  getRkey,
  getUserLanguage,
  inheritQuoteCustom,
  injectFoldingToFeeds,
  isNewerJwt,
  isQuotePost,
  makeCustomLinks,
  makeLightningLinks,
  mergeFeeds,
  officialUrl,
  parseOgp,
  resolveEmbed,
  ...safeJson,
  safeExternalUrl,
  safeUrl,
  setArray,
  sortFeeds,
  ...storage,
  sanitizePreferences,
  sanitizeServiceStatus,
  shortenLinks,
  toPostLike,
  // translateInDeepL, // DeepL: 未使用
  translateInExternalService,
  translateInMyMemory,
  translateText,
  traverseJson,
  unicodeSubstring,
  updatePostProps,
  ...uri,
  wait,
  waitProp,
  writeTextToClipboard,
}
