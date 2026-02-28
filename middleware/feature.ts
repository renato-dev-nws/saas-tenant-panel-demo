export default defineNuxtRouteMiddleware((to) => {
  const { hasFeature } = usePermissions()

  const featureMap: Record<string, string> = {
    products: 'products',
    services: 'services',
  }

  const pathSegments = to.path.split('/')
  const panelIndex = pathSegments.indexOf('panel')
  if (panelIndex >= 0 && pathSegments.length > panelIndex + 2) {
    const section = pathSegments[panelIndex + 2]
    const requiredFeature = featureMap[section]
    if (requiredFeature && !hasFeature(requiredFeature)) {
      const urlCode = to.params.urlCode as string
      return navigateTo(`/panel/${urlCode}/dashboard`)
    }
  }
})
