import { watch } from 'vue'

import type { StorageSerializer } from '~/composables/useStorageLocal'
import { useStorageLocal } from '~/composables/useStorageLocal'
import { APP_AUTH_SESSION } from '~/constants/appClient'
import { HDAppKey } from '~/utils/appSign'
import { sendMessage } from '~/utils/messaging'

export interface AppAuthTokens {
  /** 签发 token 时使用的 APPKEY；旧版 TV 授权没有该字段 */
  appKey: string
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt: number | null
  refreshTokenExpiresAt: number | null
  mid: number | null
  lastUpdatedAt: number | null
}

export const defaultAppAuthTokens: AppAuthTokens = {
  appKey: '',
  accessToken: '',
  refreshToken: '',
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  mid: null,
  lastUpdatedAt: null,
}

// 仅将变更标记写入本地供标签页同步，令牌留在 Safari 会话内存中。
export const sessionSerializer: StorageSerializer<AppAuthTokens> = {
  async read() {
    const value = await sendMessage<undefined, string | null>(APP_AUTH_SESSION, undefined)
    return value ? JSON.parse(value) : { ...defaultAppAuthTokens }
  },
  async write(tokens) {
    const value = tokens.accessToken ? JSON.stringify(tokens) : null
    const revision = await sendMessage<string | null, string>(APP_AUTH_SESSION, value)
    if (!revision) throw new Error('Safari session storage unavailable')
    return revision
  },
}

export const appAuthTokens = useStorageLocal<AppAuthTokens>('appAuthTokens', defaultAppAuthTokens, {
  serializer: process.env.SAFARI ? sessionSerializer : undefined,
  mergeDefaults: true,
  writeDefaults: false,
})

const legacyAccessKey = useStorageLocal('accessKey', '')

// 遗留的 accessKey 由 TV 端 APPKEY 签发，无法用于 HD 接口签名，直接清理。
watch(
  () => legacyAccessKey.value,
  (value) => {
    if (value) legacyAccessKey.value = ''
  },
  { immediate: true },
)

// access token 只能配合签发它的 APPKEY 签名使用；旧版 TV 授权的 token 会鉴权失败，清除后由首页提示重新授权。
// https://socialsisteryi.github.io/bilibili-API-collect/docs/login/login_action/QR.html#appkey-可用列表
watch(
  () => appAuthTokens.value,
  (tokens) => {
    if (tokens.accessToken && tokens.appKey !== HDAppKey.appkey) resetAppAuthTokens()
  },
  { immediate: true },
)

export function resetAppAuthTokens() {
  appAuthTokens.value = { ...defaultAppAuthTokens }
  legacyAccessKey.value = ''
}
