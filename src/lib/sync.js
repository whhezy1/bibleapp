import { createClient } from '@supabase/supabase-js'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { SUPABASE_URL, SUPABASE_ANON_KEY, SYNC_ENABLED } from './config.js'

let client = null
let authPromise = null

function nativeStorage() {
  return {
    getItem: async (key) => {
      const { value } = await Preferences.get({ key })
      return value ?? null
    },
    setItem: async (key, value) => {
      await Preferences.set({ key, value })
    },
    removeItem: async (key) => {
      await Preferences.remove({ key })
    },
  }
}

function webStorage() {
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
  }
}

export function isSyncConfigured() {
  return SYNC_ENABLED
}

function getClient() {
  if (!SYNC_ENABLED) return null
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storage: Capacitor.isNativePlatform() ? nativeStorage() : webStorage(),
      },
    })
  }
  return client
}

async function ensureUser() {
  const supabase = getClient()
  if (!supabase) throw new Error('Cloud sync is not configured')
  if (!authPromise) {
    authPromise = (async () => {
      const { data } = await supabase.auth.getSession()
      if (data?.session?.user) return data.session.user
      const { data: result, error } = await supabase.auth.signInAnonymously()
      if (error) throw error
      if (!result?.user) throw new Error('Anonymous sign-in failed')
      return result.user
    })().catch((error) => {
      authPromise = null
      throw error
    })
  }
  return authPromise
}

function toTime(value) {
  const time = Date.parse(value || '')
  return Number.isFinite(time) ? time : 0
}

export async function pullRemoteState() {
  const supabase = getClient()
  if (!supabase) return null
  const user = await ensureUser()
  const { data, error } = await supabase
    .from('selah_state')
    .select('state, updated_at')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw error
  if (!data?.state) return null
  return { state: data.state, updatedAt: toTime(data.updated_at) }
}

export async function pushRemoteState(state, updatedAt = new Date().toISOString()) {
  const supabase = getClient()
  if (!supabase) return null
  const user = await ensureUser()
  const { error } = await supabase
    .from('selah_state')
    .upsert({ user_id: user.id, state, updated_at: updatedAt }, { onConflict: 'user_id' })
  if (error) throw error
  return updatedAt
}

export async function syncState(localState) {
  if (!SYNC_ENABLED) return { direction: 'skipped', state: localState, updatedAt: localState?.updatedAt || '' }
  const remote = await pullRemoteState()
  const localTime = toTime(localState?.updatedAt)
  if (remote && remote.state && remote.updatedAt > localTime) {
    return { direction: 'pull', state: remote.state, updatedAt: new Date(remote.updatedAt).toISOString() }
  }
  const updatedAt = new Date().toISOString()
  await pushRemoteState({ ...localState, updatedAt }, updatedAt)
  return { direction: 'push', state: localState, updatedAt }
}
