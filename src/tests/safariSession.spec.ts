import { expect, it, vi } from 'vitest'

import { appAuthSession, setupAppClient } from '~/background/appClient'
import { APP_CLIENT_REQUEST } from '~/constants/appClient'
import { defaultAppAuthTokens, sessionSerializer } from '~/logic/appAuthStorage'

const mock = vi.hoisted(() => ({
  storage: {} as Record<string, string>,
  handlers: new Map<string, (data: unknown) => Promise<unknown>>(),
}))
vi.mock('webextension-polyfill', () => ({
  default: {
    storage: {
      session: {
        get: async () => mock.storage,
        set: async (data: object) => Object.assign(mock.storage, data),
        remove: async (key: string) => {
          delete mock.storage[key]
        },
      },
    },
    declarativeNetRequest: { updateSessionRules: vi.fn() },
  },
}))
vi.mock('~/composables/useStorageLocal', () => ({
  useStorageLocal: (_key: string, value: unknown) => ({ value }),
}))
vi.mock('~/utils/messaging', () => ({
  sendMessage: (_key: string, data: string | undefined | null) => appAuthSession(data),
  onMessage: (key: string, fn: (data: unknown) => Promise<unknown>) => mock.handlers.set(key, fn),
}))
vi.mock('~/background/apiDiagnostics', () => ({
  captureApiResponse: vi.fn(),
  isApiResponseFailure: () => false,
}))
it('only persists a revision and clears the session on revoke or browser exit', async () => {
  const tokens = {
    ...defaultAppAuthTokens,
    accessToken: 'test-secret',
    refreshToken: 'test-refresh',
  }
  const revision = await sessionSerializer.write(tokens)
  expect(revision).toMatch(/^[0-9a-f-]{36}$/)
  expect(await sessionSerializer.read(revision)).toEqual(tokens)
  await sessionSerializer.write(defaultAppAuthTokens)
  expect(mock.storage).toEqual({})
  await sessionSerializer.write(tokens)
  mock.storage = {}
  expect(await sessionSerializer.read(revision)).toEqual(defaultAppAuthTokens)
})

it('sends revocation in a POST body, never in the URL or web cookies', async () => {
  setupAppClient()
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: 0 }) })
  vi.stubGlobal('fetch', fetchMock)
  try {
    await mock.handlers.get(APP_CLIENT_REQUEST)!({
      endpoint: 'revokeToken',
      params: { access_token: 'test-secret', mid: 321 },
    })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://passport.bilibili.com/x/passport-login/revoke',
      expect.objectContaining({ method: 'POST', redirect: 'error', credentials: 'omit' }),
    )
    expect(fetchMock.mock.calls[0][1].body.get('access_token')).toBe('test-secret')
  } finally {
    vi.unstubAllGlobals()
  }
})
