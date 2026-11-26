import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'

export const isNativePlatform = Capacitor.isNativePlatform()

export function readStore(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStore(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable in private browsing; the app still works.
  }
}

export function removeStore(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to remove when storage is unavailable.
  }
}

export async function readNative(key) {
  if (!isNativePlatform) return null
  try {
    const { value } = await Preferences.get({ key })
    return value ?? null
  } catch {
    return null
  }
}

export async function writeNative(key, value) {
  if (!isNativePlatform) return
  try {
    await Preferences.set({ key, value })
  } catch {
    // Preferences may be unavailable; localStorage remains the fallback.
  }
}
