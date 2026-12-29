import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Cloud configuration. Empty until a project exists: with no URL/key the app
 * runs in local-only mode and none of this code is reached.
 */
export const CLOUD: { url: string; anonKey: string } = {
  url: '',
  anonKey: '',
}

export function cloudConfigured(): boolean {
  return CLOUD.url.startsWith('https://') && CLOUD.anonKey.length > 20
}

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (!cloudConfigured()) throw new Error('cloud_not_configured')
  if (!client) {
    client = createClient(CLOUD.url, CLOUD.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'fw.auth',
      },
    })
  }
  return client
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export type CloudResult = { ok: true } | { ok: false; message: string }

const MESSAGES: Record<string, string> = {
  invite_code_required: 'لازم كود الدعوة الأول.',
  invite_code_invalid: 'الكود ده مش موجود.',
  invite_code_already_used: 'الكود ده اتستخدم قبل كده.',
  invalid_credentials: 'الإيميل أو الباسورد غلط.',
  user_already_exists: 'الإيميل ده متسجل قبل كده.',
  email_not_confirmed: 'لازم تأكد الإيميل الأول.',
  weak_password: 'الباسورد ضعيف — ٨ حروف على الأقل.',
  over_email_send_rate_limit: 'بعتنالك إيميلات كتير — استنى شوية وجرب تاني.',
}

export function arabicAuthError(raw: string): string {
  const key = Object.keys(MESSAGES).find((k) => raw.includes(k))
  return key ? (MESSAGES[key] ?? raw) : 'حصلت مشكلة — جرب تاني.'
}

export async function signUpWithCode(email: string, password: string, code: string): Promise<CloudResult> {
  const { error } = await supabase().auth.signUp({
    email: email.trim(),
    password,
    options: { data: { invite_code: code.trim().toUpperCase() } },
  })
  if (error) return { ok: false, message: arabicAuthError(error.message) }
  return { ok: true }
}

export async function signIn(email: string, password: string): Promise<CloudResult> {
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password })
  if (error) return { ok: false, message: arabicAuthError(error.message) }
  return { ok: true }
}

export async function signOutCloud(): Promise<void> {
  if (!cloudConfigured()) return
  await supabase().auth.signOut()
}

export async function resetPassword(email: string): Promise<CloudResult> {
  const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${window.location.pathname}#/reset`,
  })
  // never reveal whether the address exists
  if (error && error.message.includes('rate')) return { ok: false, message: arabicAuthError(error.message) }
  return { ok: true }
}

export async function spotsLeftRemote(): Promise<number | null> {
  if (!cloudConfigured()) return null
  const { data, error } = await supabase().rpc('fw_spots_left')
  if (error) return null
  return typeof data === 'number' ? data : null
}

export async function currentUserId(): Promise<string | null> {
  if (!cloudConfigured()) return null
  const { data } = await supabase().auth.getUser()
  return data.user?.id ?? null
}
