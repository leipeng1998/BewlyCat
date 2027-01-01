import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { handleRequest } from '~/contentScripts/features/settingsPageBridge'
import { revokeAccessKey } from '~/utils/authProvider'
import { organizeDefaultFavoriteFolder } from '~/utils/favoriteOrganizer'
import { checkSafariUpdate } from '~/utils/safariUpdate'

import { safariBaseCommit } from '../../package.json'

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
  copy: vi.fn(),
  tokens: { value: { accessToken: '', refreshToken: '', mid: 123 } },
}))
vi.mock('webextension-polyfill', () => ({ default: {} }))
vi.mock('~/utils/messaging', () => ({ sendMessage: mocks.send }))
vi.mock('~/utils/apiDiagnostics', () => ({}))
vi.mock('~/logic/appAuthStorage', () => ({
  appAuthTokens: mocks.tokens,
  resetAppAuthTokens() {
    mocks.tokens.value = { accessToken: '', refreshToken: '', mid: 0 }
  },
}))
vi.mock('~/logic', () => ({
  settings: {
    value: {
      favoriteOrganizerFolders: [
        { mediaId: 2, rules: [{ ups: [], zones: [], titleKeywords: ['test'] }] },
      ],
    },
  },
}))
vi.mock('~/utils/favoriteFolderUrl', () => ({ rememberDefaultFavoriteFolderId: vi.fn() }))
vi.mock('~/utils/api', () => ({
  default: {
    favorite: {
      copyFavoriteResources: mocks.copy,
      getFavoriteCategories: async () => ({
        code: 0,
        data: {
          list: [
            { id: 1, attr: 0 },
            { id: 2, attr: 2 },
          ],
        },
      }),
      getFavoriteMediaList: async () => ({
        code: 0,
        data: { media_list: [{ id: 9, type: 2, title: 'test' }] },
      }),
      getFavoriteResourceIds: async () => ({ code: 0, data: [] }),
    },
  },
}))
vi.mock('~/utils/main', () => ({ getCSRF: () => 'test-only', getUserID: () => '123' }))
vi.mock('~/utils/player', () => ({}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('cancel App authorization', () => {
  beforeEach(() => {
    mocks.tokens.value = { accessToken: 'test-app', refreshToken: 'test-refresh', mid: 123 }
  })
  it('clears both tokens immediately and only forwards the App access token', async () => {
    mocks.send.mockResolvedValueOnce({ code: 0 })
    const pending = revokeAccessKey()
    expect(mocks.tokens.value.accessToken).toBe('')
    expect(mocks.tokens.value.refreshToken).toBe('')
    expect(mocks.send.mock.calls[0][1]).toMatchObject({
      endpoint: 'revokeToken',
      params: { access_token: 'test-app', mid: 123 },
    })
    expect(JSON.stringify(mocks.send.mock.calls)).not.toContain('test-refresh')
    await expect(pending).resolves.toBe(true)
    await revokeAccessKey()
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })
  it('does not claim success on a failed or offline request or remove a new session', async () => {
    mocks.send.mockRejectedValueOnce(new Error('offline'))
    const pending = revokeAccessKey()
    mocks.tokens.value = { accessToken: 'new-app', refreshToken: 'new-refresh', mid: 321 }
    await expect(pending).resolves.toBe(false)
    expect(mocks.tokens.value.mid).toBe(321)
    mocks.send.mockResolvedValueOnce({ code: -1 })
    await expect(revokeAccessKey()).resolves.toBe(false)
  })
})

it('routes the settings batch to the Bilibili tab and stops if no tab replies', async () => {
  vi.stubGlobal('location', { protocol: 'safari-web-extension:' })
  mocks.send.mockResolvedValueOnce({ code: 0 })
  expect((await organizeDefaultFavoriteFolder(vi.fn())).folders[0].copied).toBe(1)
  expect(mocks.send.mock.calls[0][1]).toEqual({
    action: 'copyFavorites',
    mid: '123',
    from: 1,
    to: 2,
    resources: '9:2',
  })
  expect(mocks.copy).not.toHaveBeenCalled()
  mocks.send.mockResolvedValueOnce(undefined)
  await expect(organizeDefaultFavoriteFolder(vi.fn())).rejects.toMatchObject({
    reason: 'safari_tab_required',
  })
})

describe('Safari favorite copy', () => {
  const request = {
    action: 'copyFavorites',
    mid: '123',
    from: 1,
    to: 2,
    resources: '9:2,10:2',
  } as const
  beforeEach(() => {
    const frame = {}
    vi.stubGlobal('window', Object.assign(frame, { top: frame }))
    vi.stubGlobal('location', { origin: 'https://www.bilibili.com' })
  })
  it('uses only the same-account main frame and its own CSRF value', async () => {
    mocks.copy.mockResolvedValueOnce({ code: 0 })
    expect(await handleRequest(request)).toEqual({ code: 0 })
    expect(mocks.copy).toHaveBeenCalledWith({
      mid: '123',
      src_media_id: 1,
      tar_media_id: 2,
      resources: '9:2,10:2',
      csrf: 'test-only',
    })
  })
  it('declines invalid batches, account changes and iframes', () => {
    expect(handleRequest({ ...request, mid: '4' })).toEqual({ accountChanged: true })
    handleRequest({ ...request, resources: '9:5' })
    handleRequest({ ...request, to: 1 })
    vi.stubGlobal('window', { top: {} })
    handleRequest(request)
    expect(mocks.copy).not.toHaveBeenCalled()
  })
})

it('checks the Safari branch even when the version stays the same', async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  for (const [sha, expected] of [
    [safariBaseCommit, 'current'],
    ['f'.repeat(40), 'changed'],
    ['bad', 'unknown'],
  ]) {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ sha }) })
    await expect(checkSafariUpdate()).resolves.toBe(expected)
  }
  fetchMock.mockResolvedValueOnce({ ok: false, status: 403 })
  await expect(checkSafariUpdate()).resolves.toBe('unknown')
  expect(fetchMock).toHaveBeenCalledWith(
    'https://api.github.com/repos/shiinayane/BewlyCat-Safari/commits/safari',
    expect.objectContaining({ credentials: 'omit' }),
  )
})
