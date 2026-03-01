<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { isOwner } = usePermissions()
const bootstrapStore = useBootstrapStore()
const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()
const { t, locale } = useI18n({ useScope: 'global' })

// General settings
const generalLoading = ref(true)
const generalSaving = ref(false)
const generalForm = ref({
  convert_webp: true,
  language: 'pt-BR',
})
const originalLanguage = ref('pt-BR')

const languageOptions = [
  { label: 'Português (Brasil)', value: 'pt-BR' },
  { label: 'Português', value: 'pt' },
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' },
]

// Tenant profile
const tenantLoading = ref(true)
const tenantSaving = ref(false)
const uploadingLogo = ref(false)
const tenantProfile = ref<any>(null)
const tenantLogoInputRef = ref<HTMLInputElement | null>(null)
const tenantAbout = ref('')

async function fetchGeneralSettings() {
  generalLoading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/settings`)
    generalForm.value.convert_webp = data.convert_webp ?? true
    generalForm.value.language = data.language || 'pt-BR'
    originalLanguage.value = generalForm.value.language
  } catch (error: any) {
    handleError(error)
  } finally {
    generalLoading.value = false
  }
}

async function saveGeneralSettings() {
  generalSaving.value = true
  try {
    await apiFetch(`/${urlCode.value}/settings`, {
      method: 'PUT',
      body: generalForm.value,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('settings.settingsSaved'), life: 3000 })

    // If language changed, apply immediately
    if (generalForm.value.language !== originalLanguage.value) {
      localStorage.setItem('app_locale', generalForm.value.language)
      bootstrapStore.setLanguage(generalForm.value.language)
      originalLanguage.value = generalForm.value.language
      locale.value = generalForm.value.language
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    generalSaving.value = false
  }
}

async function fetchTenantProfile() {
  tenantLoading.value = true
  try {
    tenantProfile.value = await apiFetch<any>(`/${urlCode.value}/tenant`)
    tenantAbout.value = tenantProfile.value?.about || ''
  } catch (error: any) {
    handleError(error)
  } finally {
    tenantLoading.value = false
  }
}

async function saveTenantProfile() {
  tenantSaving.value = true
  try {
    await apiFetch(`/${urlCode.value}/tenant/profile`, {
      method: 'PUT',
      body: { about: tenantAbout.value },
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('settings.tenantUpdated'), life: 3000 })
  } catch (error: any) {
    handleError(error)
  } finally {
    tenantSaving.value = false
  }
}

async function uploadLogo(event: any) {
  const file = event.target?.files?.[0]
  if (!file) return
  uploadingLogo.value = true
  try {
    const formData = new FormData()
    formData.append('logo', file)
    await apiFetch(`/${urlCode.value}/tenant/logo`, {
      method: 'POST',
      body: formData,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('settings.logoUpdated'), life: 3000 })
    fetchTenantProfile()
  } catch (error: any) {
    handleError(error)
  } finally {
    uploadingLogo.value = false
  }
}

const settingsLinks = computed(() => [
  { label: t('settings.layout'), description: t('settings.layoutDescription'), icon: 'mdi:palette', to: `/panel/${urlCode.value}/settings/layout` },
])

onMounted(() => {
  fetchGeneralSettings()
  if (isOwner.value) {
    fetchTenantProfile()
  }
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('settings.title') }}</h1>
      <p class="text-surface-500 mt-1">{{ $t('settings.subtitle') }}</p>
    </div>

    <!-- General Settings -->
    <Card>
      <template #title>{{ $t('settings.general') }}</template>
      <template #content>
        <div v-if="generalLoading" class="flex justify-center py-4">
          <ProgressSpinner />
        </div>
        <div v-else class="flex flex-col gap-5">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.convertWebp') }}</p>
            </div>
            <ToggleSwitch v-model="generalForm.convert_webp" />
          </div>
          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.language') }}</label>
            <Select
              v-model="generalForm.language"
              :options="languageOptions"
              optionLabel="label"
              optionValue="value"
              :placeholder="$t('settings.selectLanguage')"
              class="w-full max-w-xs"
            />
          </div>
          <div>
            <Button :label="$t('common.save')" icon="pi pi-check" :loading="generalSaving" @click="saveGeneralSettings" />
          </div>
        </div>
      </template>
    </Card>

    <!-- Quick Links -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <NuxtLink v-for="link in settingsLinks" :key="link.to" :to="link.to">
        <Card class="cursor-pointer hover:shadow-lg transition-shadow h-full">
          <template #content>
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Icon :icon="link.icon" class="text-2xl text-primary" />
              </div>
              <div>
                <p class="font-semibold text-surface-800 dark:text-surface-100">{{ link.label }}</p>
                <p class="text-sm text-surface-500">{{ link.description }}</p>
              </div>
            </div>
          </template>
        </Card>
      </NuxtLink>
    </div>

    <!-- Tenant Profile (Owner only) -->
    <template v-if="isOwner">
      <Card>
        <template #title>{{ $t('settings.tenantProfile') }}</template>
        <template #content>
          <div v-if="tenantLoading" class="flex justify-center py-8">
            <ProgressSpinner />
          </div>
          <div v-else class="flex flex-col gap-4">
            <!-- Logo -->
            <div>
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200 block mb-2">{{ $t('settings.logo') }}</label>
              <div class="flex items-center gap-4">
                <img
                  v-if="tenantProfile?.logo_url"
                  :src="tenantProfile.logo_url"
                  alt="Logo"
                  class="h-16 max-w-[200px] object-contain"
                />
                <div v-else class="h-16 w-32 rounded bg-surface-200 dark:bg-surface-700 flex items-center justify-center">
                  <Icon icon="mdi:image-off" class="text-surface-400" />
                </div>
                <div>
                  <input ref="tenantLogoInputRef" type="file" accept="image/*" class="hidden" @change="uploadLogo" />
                  <Button :label="$t('settings.uploadLogo')" icon="pi pi-upload" severity="secondary" :loading="uploadingLogo" @click="tenantLogoInputRef?.click()" />
                </div>
              </div>
            </div>

            <!-- About -->
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('settings.aboutLabel') }}</label>
              <Textarea v-model="tenantAbout" :placeholder="$t('settings.aboutPlaceholder')" rows="4" class="w-full" />
            </div>

            <div>
              <Button :label="$t('common.save')" icon="pi pi-check" :loading="tenantSaving" @click="saveTenantProfile" />
            </div>
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>
