
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://hryrjxzakfqouwxthntq.supabase.co'
const supabaseAnonKey = 'sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM'

// const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
// const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('Supabase Init:', {
  url: supabaseUrl, // Mostra a URL para debug
  key: supabaseAnonKey ? 'Defined' : 'UNDEFINED'
})

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('CRITICAL: Missing Supabase environment variables. Check Vercel Settings.')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')
