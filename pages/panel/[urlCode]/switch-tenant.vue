<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const authStore = useAuthStore()
const bootstrapStore = useBootstrapStore()
const toast = useToast()
const { handleError } = useApiError()

const loading = ref(false)

async function switchTo(urlCode: string) {
  if (urlCode === bootstrapStore.tenant?.url_code) return
  loading.value = true
  try {
    const data = await authStore.switchTenant(urlCode)
    bootstrapStore.$reset()
    navigateTo(`/panel/${data.url_code}/dashboard`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6 max-w-xl">
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('switchTenant.title') }}</h1>
      <p class="text-surface-500 mt-1">{{ $t('switchTenant.subtitle') }}</p>
    </div>

    <div class="flex flex-col gap-3">
      <button
        v-for="t in authStore.user?.tenants || []"
        :key="t.url_code"
        class="flex items-center gap-4 p-4 rounded-lg border transition-colors w-full text-left"
        :class="[
          bootstrapStore.tenant?.url_code === t.url_code
            ? 'border-primary bg-primary/5'
            : 'border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800'
        ]"
        :disabled="loading"
        @click="switchTo(t.url_code)"
      >
        <Icon icon="mdi:domain" class="text-2xl" :class="bootstrapStore.tenant?.url_code === t.url_code ? 'text-primary' : 'text-surface-400'" />
        <div class="flex-1">
          <p class="font-semibold text-surface-800 dark:text-surface-100">{{ t.name }}</p>
          <p class="text-xs text-surface-500">{{ t.is_owner ? $t('common.owner') : $t('common.member') }}</p>
        </div>
        <Tag v-if="bootstrapStore.tenant?.url_code === t.url_code" :value="$t('common.current')" severity="success" />
      </button>
    </div>
  </div>
</template>
