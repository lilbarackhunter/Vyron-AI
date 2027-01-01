import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from './lib/supabase.js'

const genericError = 'Something went wrong. Please try again.'

function readableError(error) {
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/Invalid login credentials/i.test(message)) return 'Incorrect email or password.'
  if (/already (registered|exists)/i.test(message)) return 'An account with that email already exists. Try signing in.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Wait a moment and try again.'
  if (/password/i.test(message) && /at least|characters|short/i.test(message)) return 'Your password must be at least 6 characters.'
  if (/valid email|invalid format/i.test(message)) return 'Enter a valid email address.'
  if (/failed to fetch|network|fetch/i.test(message)) return 'Network problem. Check your connection and try again.'
  return genericError
}

export function useAuth() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [busy, setBusy] = useState(false)
  const [authError, setAuthError] = useState(supabaseConfigError)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!supabase) return undefined
    let cancelled = false
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setAuthError(readableError(error))
        setSession(data?.session ?? null)
      })
      .catch((error) => {
        if (!cancelled) setAuthError(readableError(error))
      })
      .finally(() => { if (!cancelled) setLoading(false) })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return
      setSession(nextSession)
      setAuthError('')
      setNotice('')
    })
    return () => {
      cancelled = true
      subscription?.subscription?.unsubscribe()
    }
  }, [])

  async function signUp(email, password) {
    if (!supabase) return { ok: false, error: supabaseConfigError }
    setBusy(true)
    setAuthError('')
    setNotice('')
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    })
    setBusy(false)
    if (error) return { ok: false, error: readableError(error) }
    if (!data.session) {
      setNotice('Account created. You can sign in now.')
      return { ok: true, needsSignIn: true }
    }
    return { ok: true }
  }

  async function signIn(email, password) {
    if (!supabase) return { ok: false, error: supabaseConfigError }
    setBusy(true)
    setAuthError('')
    setNotice('')
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setBusy(false)
    if (error) return { ok: false, error: readableError(error) }
    return { ok: true }
  }

  async function signOut() {
    if (!supabase) {
      setAuthError(supabaseConfigError)
      return
    }
    setBusy(true)
    setAuthError('')
    setNotice('')
    const { error } = await supabase.auth.signOut()
    setBusy(false)
    if (error) setAuthError(readableError(error))
  }

  return {
    session,
    loading,
    busy,
    authError,
    notice,
    configured: isSupabaseConfigured,
    signUp,
    signIn,
    signOut,
    setNotice,
  }
}
