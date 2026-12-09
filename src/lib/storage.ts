/**
 * ブラウザの localStorage に成績と設定を残す。
 * プライベートウィンドウなどで使えない場合は、保存せずにそのまま動く。
 */
import type { Stats } from './quiz.ts'

const STATS_KEY = 'kotoba:stats'
const SETTINGS_KEY = 'kotoba:settings'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 保存できなくてもクイズは続けられる
  }
}

export const loadStats = () => load<Stats>(STATS_KEY, {})
export const saveStats = (stats: Stats) => save(STATS_KEY, stats)

export const loadSettings = <T extends object>(fallback: T) => load<T>(SETTINGS_KEY, fallback)
export const saveSettings = (settings: object) => save(SETTINGS_KEY, settings)

export function clearStats() {
  try {
    localStorage.removeItem(STATS_KEY)
  } catch {
    // 何もしない
  }
}
