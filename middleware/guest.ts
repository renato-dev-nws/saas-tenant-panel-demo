export default defineNuxtRouteMiddleware((to) => {
  const { isAuthenticated } = useAuth()
  const authStore = useAuthStore()

  if (isAuthenticated.value && authStore.currentTenantCode) {
    return navigateTo(`/panel/${authStore.currentTenantCode}/dashboard`)
  }
})
