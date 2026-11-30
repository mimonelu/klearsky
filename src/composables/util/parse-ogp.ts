import type { ComAtprotoRepoStrongRef } from "@atproto/api"
import Util from "@/composables/util"
import CONSTS from "@/consts/consts.json"

export default async function (
  atpWrapper: TIAtpWrapper,
  uri: string,
  urlHasImage?: boolean
): Promise<Error | TTExternal> {
  const response: Error | any =
    await Util.fetchWithTimeout(`https://cardyb.bsky.app/v1/extract?url=${encodeURIComponent(uri)}`)
      .then((value) => {
        if (!value.ok) {
          return Error("fetchOgpError")
        }
        return value.json()
      })
      .catch((error) => error)
  $log("parse-ogp/cardyb", response)
  if (response instanceof Error) {
    return response
  }
  if (response.error) {
    return Error(`fetchOgpError: ${response.error}`)
  }

  let title = response.title || ""
  let description = response.description || ""
  const imageFetchUrl = response.image || ""

  // 最大文字数まで切り詰め
  // SEE: https://github.com/bluesky-social/atproto/blob/ad0d976188d1f07401b9675b5c6045c91e82a84e/lexicons/app/bsky/embed/external.json#L21-L30
  const titleLength = Util.getGraphemeLength(title)
  if (titleLength > 300) {
    title = Util.unicodeSubstring(title, 0, 300)
  }
  const descriptionLength = Util.getGraphemeLength(description)
  if (descriptionLength > 1000) {
    description = Util.unicodeSubstring(description, 0, 1000)
  }

  const external: TTExternal = {
    uri,
    title,
    description,
    preview: response.image,
  }

  // Atmosphere レコードの参照
  // cardyb が getEmbedExternalView と同じ参照を返す。対応するレコードが無いページでは null
  const associatedRefs = toAssociatedRefs(response.associated_refs)
  if (associatedRefs.length > 0) {
    external.associatedRefs = associatedRefs
  }

  // OGP画像の処理
  if (urlHasImage && imageFetchUrl) {
    const response =
      await Util.fetchWithTimeout(imageFetchUrl)
        .then((value) => {
          if (!value.ok) {
            return Error("fetchOgpImageError")
          }
          return value
        })
        .catch((error) => error)
    $log("parse-ogp/imageFetchUrl", response)
    if (response instanceof Error) {
      return response
    }
    const blob = await response.blob()

    // NOTICE: 横幅の規定値チェック
    // TODO: 間に合わせの処理のため要検討
    // TODO: 不要な処理と思われるためコメントアウト。要検討
    // const size = await imagesize(blob as File)
    // if ((size?.width ?? 0) < (548 / 2)) return external

    const blobRef = await atpWrapper.createFileBlobRef({
      file: blob as File,
      maxWidth: 2000,
      maxHeight: 2000,

      // ポスト画像のアップロード上限は増加されたが、OGP画像は旧来のまま
      maxSize: CONSTS.MAX_IMAGE_FILE_SIZE_SMALL,
    })
    if (blobRef instanceof Error) {
      return blobRef
    }
    external.thumb = blobRef
  }

  return external
}

// 外部サービスの応答のため、形の正しい参照だけを残す
function toAssociatedRefs (value: unknown): ComAtprotoRepoStrongRef.Main[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .filter((ref: any) => typeof ref?.uri === "string" && typeof ref?.cid === "string")
    .map((ref: any): ComAtprotoRepoStrongRef.Main => {
      return {
        $type: "com.atproto.repo.strongRef",
        uri: ref.uri,
        cid: ref.cid,
      }
    })
}

/* // TODO: 不要な処理と思われるためコメントアウト。要検討
async function imagesize (file: File): Promise<{ width: number; height: number; }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const size = {
        width: img.naturalWidth,
        height: img.naturalHeight,
      }
      URL.revokeObjectURL(img.src)
      resolve(size)
    }
    img.onerror = (error) => {
      reject(error)
    }
    img.src = URL.createObjectURL(file)
  })
}
*/
