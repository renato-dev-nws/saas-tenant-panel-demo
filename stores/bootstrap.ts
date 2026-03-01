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

interface TenantSettings {
  convert_webp: boolean
  language: string
  layout: LayoutSettings
}

export const useBootstrapStore = defineStore('bootstrap', () => {
  const loaded = ref(false)
  const tenant = ref<TenantInfo | null>(null)
  const features = ref<string[]>([])
  const permissions = ref<string[]>([])
  const isOwner = ref(false)
  const plan = ref<PlanInfo | null>(null)
  const settings = ref<TenantSettings>({
    convert_webp: true,
    language: 'pt-BR',
    layout: {
      primary_color: '#4F46E5',
      secondary_color: '#10B981',
      logo: '',
      theme: 'Aura',
    },
  })

  // Backward-compatible computed for layout
  const layoutSettings = computed(() => settings.value.layout)

  function setBootstrap(data: any) {
    tenant.value = data.tenant
    features.value = data.features || []
    permissions.value = data.permissions || []
    isOwner.value = data.is_owner || false
    plan.value = data.plan || null

    // Support both new (data.settings) and old (data.layout_settings) formats
    if (data.settings) {
      settings.value = {
        convert_webp: data.settings.convert_webp ?? true,
        language: data.settings.language || 'pt-BR',
        layout: data.settings.layout || settings.value.layout,
      }
    } else if (data.layout_settings) {
      settings.value.layout = data.layout_settings
    }
    loaded.value = true
  }

  function $reset() {
    loaded.value = false
    tenant.value = null
    features.value = []
    permissions.value = []
    isOwner.value = false
    plan.value = null
    settings.value = {
      convert_webp: true,
      language: 'pt-BR',
      layout: {
        primary_color: '#4F46E5',
        secondary_color: '#10B981',
        logo: '',
        theme: 'Aura',
      },
    }
  }

  function setLanguage(lang: string) {
    settings.value.language = lang
  }

  return { loaded, tenant, features, permissions, isOwner, plan, settings, layoutSettings, setBootstrap, setLanguage, $reset }
})
