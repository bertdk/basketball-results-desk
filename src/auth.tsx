import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { InteractionRequiredAuthError, PublicClientApplication, type AccountInfo } from '@azure/msal-browser'
import { B2C } from './config'
import { readStoredAuthHeader, removeAuthHeader, storeAuthHeader } from './authHeader'

export type AuthStatus = 'init' | 'anonymous' | 'redirecting' | 'authenticated' | 'error' | 'unconfigured'

interface AuthState {
  status: AuthStatus
  account: AccountInfo | null
  error: string | null
  /** true when the page was opened by the identity provider's redirect */
  processingRedirect: boolean
  returnTo: string | null
  login: (returnTo?: string) => Promise<void>
  logout: () => Promise<void>
  retry: () => void
  consumeReturn: () => void
  /** a manually pasted AuthHeader value, kept only on this device, used instead of a real login while testing */
  manualHeader: string | null
  setManualHeader: (value: string) => void
  clearManualHeader: () => void
  /** true when either a real login or a manual AuthHeader should unlock gated content */
  isLoggedIn: boolean
}

const Ctx = createContext<AuthState>(null as unknown as AuthState)
export const useAuth = () => useContext(Ctx)

const RETURN_KEY = 'bb.returnTo'
const scopes = [B2C.clientId, 'openid', 'offline_access']
const configured = Boolean(B2C.clientId)

const msal = configured
  ? new PublicClientApplication({
      auth: {
        clientId: B2C.clientId,
        authority: B2C.authority,
        knownAuthorities: [B2C.knownAuthority],
        redirectUri: window.location.origin + '/',
        postLogoutRedirectUri: window.location.origin + '/',
      },
      // localStorage lets the session survive closing and restarting the browser
      cache: { cacheLocation: 'localStorage' },
    })
  : null

// MSAL clears the URL while processing, so grab any error response up front
const initialParams = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
const looksLikeRedirect = () => /[#&?](code|error)=/.test(window.location.hash + window.location.search)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(configured ? 'init' : 'unconfigured')
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [processingRedirect, setProcessing] = useState(configured && looksLikeRedirect())
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [manualHeader, setManualHeaderState] = useState<string | null>(() => readStoredAuthHeader())

  useEffect(() => {
    if (!msal) return
    let cancelled = false
    ;(async () => {
      try {
        await msal.initialize()
        const result = await msal.handleRedirectPromise()
        if (cancelled) return
        const acc = result?.account ?? msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null
        if (acc) {
          msal.setActiveAccount(acc)
          setAccount(acc)
          setStatus('authenticated')
          if (result) setReturnTo(sessionStorage.getItem(RETURN_KEY) || '/')
          // verify the session in the background; a dead session drops back to anonymous
          msal.acquireTokenSilent({ scopes, account: acc }).catch((e) => {
            if (e instanceof InteractionRequiredAuthError) {
              setAccount(null)
              setStatus('anonymous')
            }
          })
        } else {
          // MSAL ignores error responses it has no pending request for; still show them
          const desc = initialParams.get('error_description') || initialParams.get('error')
          if (desc) {
            setError(desc.split(/\r?\n/)[0])
            setStatus('error')
          } else setStatus('anonymous')
        }
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message.split('\n')[0] : 'Inloggen is mislukt.')
        setStatus('error')
      } finally {
        if (!cancelled) setProcessing(false)
      }
    })()
    return () => { cancelled = true }
  }, [attempt])

  const login = useCallback(async (to = '/') => {
    if (!msal) return
    sessionStorage.setItem(RETURN_KEY, to)
    setStatus('redirecting')
    try {
      await msal.loginRedirect({ scopes })
    } catch (e) {
      setError(e instanceof Error ? e.message.split('\n')[0] : 'Inloggen is mislukt.')
      setStatus('error')
    }
  }, [])

  const logout = useCallback(async () => {
    if (!msal) return
    const acc = account
    setAccount(null)
    setStatus('anonymous')
    await msal.logoutRedirect({ account: acc ?? undefined })
  }, [account])

  const consumeReturn = useCallback(() => setReturnTo(null), [])

  const setManualHeader = useCallback((value: string) => {
    storeAuthHeader(value)
    setManualHeaderState(value)
  }, [])
  const clearManualHeader = useCallback(() => {
    removeAuthHeader()
    setManualHeaderState(null)
  }, [])

  const retry = useCallback(() => {
    setError(null)
    setStatus('init')
    history.replaceState(null, '', window.location.pathname)
    setAttempt((n) => n + 1)
  }, [])

  const isLoggedIn = status === 'authenticated' || !!manualHeader

  const value = useMemo(
    () => ({
      status, account, error, processingRedirect, returnTo, login, logout, retry, consumeReturn,
      manualHeader, setManualHeader, clearManualHeader, isLoggedIn,
    }),
    [status, account, error, processingRedirect, returnTo, login, logout, retry, consumeReturn, manualHeader, setManualHeader, clearManualHeader, isLoggedIn],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
