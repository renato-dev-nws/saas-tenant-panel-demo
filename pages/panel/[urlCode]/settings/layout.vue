<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const loading = ref(true)
const saving = ref(false)

const form = ref({
  primary_color: '#4F46E5',
  secondary_color: '#10B981',
  logo: '',
  theme: 'Aura',
})

const themeOptions = [
  { label: 'Aura', value: 'Aura' },
  { label: 'Lara', value: 'Lara' },
]

async function fetchLayout() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/settings/layout`)
    form.value = {
      primary_color: data.primary_color || '#4F46E5',
      secondary_color: data.secondary_color || '#10B981',
      logo: data.logo || '',
      theme: data.theme || 'Aura',
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function saveLayout() {
  saving.value = true
  try {
    await apiFetch(`/${urlCode.value}/settings/layout`, {
      method: 'PUT',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('settings.layoutUpdated'), life: 3000 })

    // Apply colors immediately
    if (import.meta.client) {
      document.documentElement.style.setProperty('--primary-color', form.value.primary_color)
      document.documentElement.style.setProperty('--secondary-color', form.value.secondary_color)
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchLayout()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/settings`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('settings.layoutTitle') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('settings.layoutSubtitle') }}</p>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else>
      <Card>
        <template #title>{{ $t('settings.colorsAndTheme') }}</template>
        <template #content>
          <form @submit.prevent="saveLayout" class="flex flex-col gap-5">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.primaryColor') }}</label>
                <div class="flex items-center gap-3">
                  <ColorPicker v-model="form.primary_color" format="hex" />
                  <InputText v-model="form.primary_color" class="w-full" />
                </div>
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.secondaryColor') }}</label>
                <div class="flex items-center gap-3">
                  <ColorPicker v-model="form.secondary_color" format="hex" />
                  <InputText v-model="form.secondary_color" class="w-full" />
                </div>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('theme.label') }}</label>
              <Select
                v-model="form.theme"
                :options="themeOptions"
                optionLabel="label"
                optionValue="value"
                :placeholder="$t('settings.selectTheme')"
                class="w-full"
              />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.logoUrl') }}</label>
              <InputText v-model="form.logo" placeholder="https://..." class="w-full" />
              <small class="text-surface-500">{{ $t('settings.logoHint') }}</small>
            </div>

            <!-- Preview -->
            <div class="p-4 rounded-lg border border-surface-200 dark:border-surface-700">
              <p class="text-sm font-medium text-surface-700 dark:text-surface-300 mb-3">{{ $t('settings.preview') }}</p>
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full" :style="{ backgroundColor: form.primary_color }" />
                <div class="w-10 h-10 rounded-full" :style="{ backgroundColor: form.secondary_color }" />
                <span class="text-sm text-surface-600 dark:text-surface-400">{{ $t('theme.label') }}: {{ form.theme }}</span>
              </div>
            </div>

            <div>
              <Button type="submit" :label="$t('settings.saveLayout')" icon="pi pi-check" :loading="saving" />
            </div>
          </form>
        </template>
      </Card>
    </template>
  </div>
</template>
