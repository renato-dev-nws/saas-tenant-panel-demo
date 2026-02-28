export default defineNuxtRouteMiddleware(async () => {
  const { isAuthenticated } = useAuth()
  const authStore = useAuthStore()

  if (!isAuthenticated.value) {
    return navigateTo('/login')
  }

  // Re-hydrate user data if token is present but user was lost (e.g. page refresh)
  if (!authStore.user) {
    try {
      await authStore.fetchMe()
    } catch {
      return navigateTo('/login')
    }
  }
})
