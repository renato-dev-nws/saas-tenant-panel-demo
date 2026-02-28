import { defineStore } from 'pinia'

interface Tenant {
  id: string
  url_code: string
  name: string
  is_owner: boolean
}

interface AuthUser {
  id: string
  name: string
  email: string
  current_tenant_code: string
  tenants: Tenant[]
}

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export const useAuthStore = defineStore('auth', () => {
  const config = useRuntimeConfig()
  const token = useCookie('auth_token', { maxAge: COOKIE_MAX_AGE, sameSite: 'lax' })
  const userCookie = useCookie<AuthUser | null>('auth_user', { maxAge: COOKIE_MAX_AGE, sameSite: 'lax', default: () => null })
  const user = ref<AuthUser | null>(userCookie.value)

  const isAuthenticated = computed(() => !!token.value)
  const currentTenantCode = computed(() => user.value?.current_tenant_code ?? '')
  const hasMultipleTenants = computed(() => (user.value?.tenants?.length ?? 0) > 1)

  async function login(email: string, password: string) {
    const data = await $fetch<any>(`${config.public.apiBaseUrl}/auth/login`, {
      method: 'POST',
      body: { email, password },
    })
    token.value = data.token
    user.value = {
      id: '',
      name: data.name,
      email: data.email,
      current_tenant_code: data.current_tenant_code,
      tenants: data.tenants,
    }
    userCookie.value = user.value
    return data
  }

  async function logout() {
    try {
      await $fetch(`${config.public.apiBaseUrl}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.value}` },
      })
    } finally {
      token.value = null
      user.value = null
      userCookie.value = null
      navigateTo('/login')
    }
  }

  async function switchTenant(urlCode: string) {
    const data = await $fetch<any>(`${config.public.apiBaseUrl}/auth/switch/${urlCode}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
    })
    token.value = data.token
    if (user.value) {
      user.value.current_tenant_code = data.url_code
      userCookie.value = user.value
    }
    return data
  }

  async function fetchMe() {
    const data = await $fetch<any>(`${config.public.apiBaseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    user.value = { ...user.value, ...data }
    userCookie.value = user.value
    return data
  }

  return { token, user, isAuthenticated, currentTenantCode, hasMultipleTenants, login, logout, switchTenant, fetchMe }
})
