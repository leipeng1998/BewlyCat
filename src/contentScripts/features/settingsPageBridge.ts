import api from '~/utils/api'
import { getCSRF, getUserID } from '~/utils/main'
import { getVideoElement, setPlaybackRate } from '~/utils/player'
import type { BilibiliTabRequest } from '~/utils/settingsPage'
import { BILIBILI_TAB_REQUEST_MESSAGE } from '~/utils/settingsPage'

export function handleRequest(request: BilibiliTabRequest) {
  if (request.action === 'copyFavorites') {
    if (window.top !== window || location.origin !== 'https://www.bilibili.com') return undefined
    const { mid, from, to, resources } = request
    const csrf = getCSRF()
    if (!mid || mid !== getUserID() || !csrf) return { accountChanged: true }
    if (
      !Number.isSafeInteger(from) ||
      !Number.isSafeInteger(to) ||
      from <= 0 ||
      to <= 0 ||
      from === to ||
      typeof resources !== 'string' ||
      !/^\d+:2(?:,\d+:2){0,49}$/.test(resources)
    )
      return undefined
    return api.favorite.copyFavoriteResources({
      resources,
      src_media_id: from,
      tar_media_id: to,
      mid,
      csrf,
    })
  }
  if (request.action === 'applyPlaybackRate') {
    const video = getVideoElement()
    return video && setPlaybackRate(request.rate, video) ? true : undefined
  }

  return (
    getComputedStyle(document.documentElement).getPropertyValue('--theme-color').trim() || undefined
  )
}

/** 设置页是独立标签页，播放器和第三方主题等页面状态由这里代为操作。 */
export function setupSettingsPageBridge() {
  browser.runtime.onMessage.addListener((message: any) => {
    if (message?.type !== BILIBILI_TAB_REQUEST_MESSAGE) return false

    // 同一标签页的多个框架都会收到；只有能处理的框架才应答。
    const result = handleRequest(message.data)
    return result === undefined ? false : Promise.resolve(result)
  })
}
