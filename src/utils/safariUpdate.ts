import { safariBaseCommit } from '../../package.json'

export const safariRepo = 'shiinayane/BewlyCat-Safari'
export const safariHistory = `https://github.com/${safariRepo}/commits/safari`

// Safari 分支没有发行包，同一版本号下也可能有新的适配提交。
export async function checkSafariUpdate(): Promise<'changed' | 'current' | 'unknown'> {
  try {
    const response = await fetch(`https://api.github.com/repos/${safariRepo}/commits/safari`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return 'unknown'
    const { sha } = await response.json()
    if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)) return 'unknown'
    return sha === safariBaseCommit ? 'current' : 'changed'
  } catch {
    return 'unknown'
  }
}
