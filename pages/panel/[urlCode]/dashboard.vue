<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const bootstrapStore = useBootstrapStore()
const { hasFeature } = usePermissions()
const { apiFetch } = useApi()
const { t } = useI18n()

const stats = ref({
  members: 0,
  products: 0,
  services: 0,
})
const loadingStats = ref(true)

async function fetchStats() {
  loadingStats.value = true
  try {
    // Fetch members count
    const members = await apiFetch<any[]>(`/${urlCode.value}/members`)
    stats.value.members = Array.isArray(members) ? members.length : 0

    // Fetch products count if feature active
    if (hasFeature('products')) {
      try {
        const products = await apiFetch<any>(`/${urlCode.value}/products?page=1&page_size=1`)
        stats.value.products = products.total || 0
      } catch { stats.value.products = 0 }
    }

    // Fetch services count if feature active
    if (hasFeature('services')) {
      try {
        const services = await apiFetch<any>(`/${urlCode.value}/services?page=1&page_size=1`)
        stats.value.services = services.total || 0
      } catch { stats.value.services = 0 }
    }
  } catch {
    // silent
  } finally {
    loadingStats.value = false
  }
}

const statCards = computed(() => {
  const cards = [
    { label: t('dashboard.members'), value: stats.value.members, icon: 'mdi:account-group', color: 'text-blue-500', visible: true },
    { label: t('dashboard.products'), value: stats.value.products, icon: 'mdi:package-variant-closed', color: 'text-orange-500', visible: hasFeature('products') },
    { label: t('dashboard.services'), value: stats.value.services, icon: 'mdi:tools', color: 'text-green-500', visible: hasFeature('services') },
  ]
  return cards.filter(c => c.visible)
})

onMounted(() => {
  fetchStats()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('dashboard.title') }}</h1>
      <p class="text-surface-500 mt-1">
        {{ $t('dashboard.welcome') }} <strong>{{ bootstrapStore.tenant?.name || $t('dashboard.yourTenant') }}</strong>
        <Tag :value="bootstrapStore.plan?.name || ''" severity="info" class="ml-2" />
      </p>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card v-for="stat in statCards" :key="stat.label">
        <template #content>
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
              <Icon :icon="stat.icon" class="text-2xl" :class="stat.color" />
            </div>
            <div>
              <p class="text-2xl font-bold text-surface-800 dark:text-surface-100">
                <span v-if="loadingStats">...</span>
                <span v-else>{{ stat.value }}</span>
              </p>
              <p class="text-sm text-surface-500">{{ stat.label }}</p>
            </div>
          </div>
        </template>
      </Card>
    </div>

    <!-- Tenant Info -->
    <Card>
      <template #title>{{ $t('dashboard.tenantInfo') }}</template>
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p class="text-sm text-surface-500">{{ $t('common.name') }}</p>
            <p class="font-medium text-surface-800 dark:text-surface-100">{{ bootstrapStore.tenant?.name }}</p>
          </div>
          <div>
            <p class="text-sm text-surface-500">{{ $t('dashboard.subdomain') }}</p>
            <p class="font-medium text-surface-800 dark:text-surface-100">{{ bootstrapStore.tenant?.subdomain }}</p>
          </div>
          <div>
            <p class="text-sm text-surface-500">{{ $t('dashboard.plan') }}</p>
            <p class="font-medium text-surface-800 dark:text-surface-100">{{ bootstrapStore.plan?.name }}</p>
          </div>
          <div>
            <p class="text-sm text-surface-500">{{ $t('common.status') }}</p>
            <Tag :value="bootstrapStore.tenant?.status || 'active'" :severity="bootstrapStore.tenant?.status === 'active' ? 'success' : 'warn'" />
          </div>
          <div>
            <p class="text-sm text-surface-500">{{ $t('dashboard.type') }}</p>
            <p class="font-medium text-surface-800 dark:text-surface-100">{{ bootstrapStore.tenant?.is_company ? $t('dashboard.company') : $t('dashboard.individual') }}</p>
          </div>
          <div>
            <p class="text-sm text-surface-500">{{ $t('dashboard.maxUsers') }}</p>
            <p class="font-medium text-surface-800 dark:text-surface-100">{{ bootstrapStore.plan?.max_users }}</p>
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>
