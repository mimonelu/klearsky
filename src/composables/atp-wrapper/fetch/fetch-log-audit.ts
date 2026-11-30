import Util from "@/composables/util"

// 取得中の URL ごとの結果（同じ DID の取得が同時に走らないよう、進行中の結果を共有する）
const pendings = new Map<string, Promise<Error | undefined | any>>()

export default async function (
  this: TIAtpWrapper,
  did: string
): Promise<Error | undefined | any> {
  const url = did.startsWith("did:plc:")
    // did:plc:
    ? `https://plc.directory/${did}/log/audit`

    // did:plc: 以外
    : `https://dev.uniresolver.io/1.0/identifiers/${did}`

  const logJson: undefined | any = Util.cache.get("logAudit", url)
  if (logJson != null) {
    return logJson
  }
  const pending = pendings.get(url)
  if (pending != null) {
    return pending
  }
  const promise = fetchLogAudit(url)
    .finally(() => {
      pendings.delete(url)
    })
  pendings.set(url, promise)
  return promise
}

async function fetchLogAudit (url: string): Promise<Error | undefined | any> {
  const log: Error | Response = await Util.fetchWithTimeout(url)
    .then((value) => value)
    .catch((error) => error)
  if (log instanceof Error) {
    return log
  }
  if (log == null) {
    return
  }
  if (!log.ok) {
    return Error("apiError")
  }
  const logJson = await log.json()
    .then((value) => value)
    .catch((error) => error)
  $log("log/audit", logJson)
  if (logJson instanceof Error) {
    return logJson
  }

  // TODO: 配列型以外では Sandbox で不具合が生じる可能性あり。要検証
  if (Array.isArray(logJson)) {
    logJson.reverse()
  }

  Util.cache.set("logAudit", url, logJson)
  return logJson
}
