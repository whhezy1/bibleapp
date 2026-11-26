import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Share } from '@capacitor/share'
import { LocalNotifications } from '@capacitor/local-notifications'
import { StatusBar, Style } from '@capacitor/status-bar'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'

export const isNative = Capacitor.isNativePlatform()
const REMINDER_ID = 1001

export async function haptic(style = 'light') {
  if (!isNative) return
  try {
    const impact = style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light
    await Haptics.impact({ style: impact })
  } catch {
    // Haptics are a nicety; ignore unsupported devices.
  }
}

export async function shareText({ title = 'SELAH', text = '', dialogTitle = 'Share verse' } = {}) {
  if (!isNative) return false
  try {
    await Share.share({ title, text, dialogTitle })
    return true
  } catch {
    return false
  }
}

export async function writeTextFile(filename, content) {
  if (!isNative) return false
  try {
    await Filesystem.writeFile({
      path: filename,
      data: String(content || ''),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    })
    return true
  } catch {
    return false
  }
}

export async function scheduleDailyReminder(time = '08:00') {
  if (!isNative) return false
  const [hour = 8, minute = 0] = String(time || '').split(':').map(Number)
  try {
    const permission = await LocalNotifications.requestPermissions()
    if (permission.display !== 'granted') return false
    await LocalNotifications.schedule({
      notifications: [{
        id: REMINDER_ID,
        title: 'SELAH',
        body: 'Your verse of the day is waiting.',
        schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
        extra: { screen: 'today' },
      }],
    })
    return true
  } catch {
    return false
  }
}

export async function cancelDailyReminder() {
  if (!isNative) return false
  try {
    await LocalNotifications.cancel({ ids: [REMINDER_ID] })
    return true
  } catch {
    return false
  }
}

export async function applyStatusBar(theme) {
  if (!isNative) return
  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
    await StatusBar.setStyle({ style: theme === 'black' ? Style.Dark : Style.Light })
    await StatusBar.setBackgroundColor({ color: theme === 'black' ? '#000000' : '#FFF8F0' })
  } catch {
    // Status bar plugins can be unavailable in simulators.
  }
}

export async function listenForBackButton(handler) {
  if (!isNative) return () => {}
  try {
    const handle = await CapacitorApp.addListener('backButton', handler)
    return () => handle?.remove?.()
  } catch {
    return () => {}
  }
}

export async function exitApp() {
  if (!isNative) return
  try {
    await CapacitorApp.exitApp()
  } catch {
    // exitApp is Android-only.
  }
}
