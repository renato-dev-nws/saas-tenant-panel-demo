import { defineStore } from 'pinia'

interface TenantInfo {
  id: string
  name: string
  url_code: string
  subdomain: string
  is_company: boolean
  company_name: string | null
  custom_domain: string | null
  status: string
}

interface PlanInfo {
  name: string
  max_users: number
  is_multilang: boolean
}

interface LayoutSettings {
  primary_color: string
  secondary_color: string
  logo: string
  theme: string
}

export const useBootstrapStore = defineStore('bootstrap', () => {
  const loaded = ref(false)
  const tenant = ref<TenantInfo | null>(null)
  const features = ref<string[]>([])
  const permissions = ref<string[]>([])
  const isOwner = ref(false)
  const plan = ref<PlanInfo | null>(null)
  const layoutSettings = ref<LayoutSettings>({
    primary_color: '#4F46E5',
    secondary_color: '#10B981',
    logo: '',
    theme: 'Aura',
  })

  function setBootstrap(data: any) {
    tenant.value = data.tenant
    features.value = data.features || []
    permissions.value = data.permissions || []
    isOwner.value = data.is_owner || false
    plan.value = data.plan || null
    layoutSettings.value = data.layout_settings || layoutSettings.value
    loaded.value = true
  }

  function $reset() {
    loaded.value = false
    tenant.value = null
    features.value = []
    permissions.value = []
    isOwner.value = false
    plan.value = null
    layoutSettings.value = {
      primary_color: '#4F46E5',
      secondary_color: '#10B981',
      logo: '',
      theme: 'Aura',
    }
  }

  return { loaded, tenant, features, permissions, isOwner, plan, layoutSettings, setBootstrap, $reset }
})
