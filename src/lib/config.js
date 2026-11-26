export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const SYNC_TABLE = 'selah_state'
export const SYNC_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
