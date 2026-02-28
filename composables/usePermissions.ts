export const usePermissions = () => {
  const bootstrap = useBootstrapStore()

  const isOwner = computed(() => bootstrap.isOwner)

  const hasFeature = (slug: string): boolean => {
    return bootstrap.features.includes(slug)
  }

  const hasPermission = (slug: string): boolean => {
    if (bootstrap.isOwner) return true
    return bootstrap.permissions.includes(slug)
  }

  const canDo = (featureSlug: string, permissionSlug: string): boolean => {
    return hasFeature(featureSlug) && hasPermission(permissionSlug)
  }

  return { isOwner, hasFeature, hasPermission, canDo }
}
