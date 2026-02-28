export default defineNuxtRouteMiddleware(async (to) => {
  const urlCode = to.params.urlCode as string
  if (!urlCode) return navigateTo('/login')

  const bootstrapStore = useBootstrapStore()
  const { token } = useAuth()
  const config = useRuntimeConfig()

  if (!token.value) return navigateTo('/login')

  if (!bootstrapStore.loaded || bootstrapStore.tenant?.url_code !== urlCode) {
    try {
      const data = await $fetch(`${config.public.apiBaseUrl}/${urlCode}/bootstrap`, {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      bootstrapStore.setBootstrap(data)
    } catch (error: any) {
      return navigateTo('/login')
    }
  }
})
