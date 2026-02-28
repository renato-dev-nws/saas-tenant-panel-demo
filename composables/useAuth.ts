const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export const useAuth = () => {
  const token = useCookie('auth_token', { maxAge: COOKIE_MAX_AGE, sameSite: 'lax' })
  const isAuthenticated = computed(() => !!token.value)

  const setToken = (newToken: string) => {
    token.value = newToken
  }

  const clearToken = () => {
    token.value = null
  }

  return { token, isAuthenticated, setToken, clearToken }
}
