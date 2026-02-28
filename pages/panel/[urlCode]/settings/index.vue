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

// Tenant profile
const tenantLoading = ref(true)
const tenantSaving = ref(false)
const uploadingLogo = ref(false)
const tenantProfile = ref<any>(null)
const tenantLogoInputRef = ref<HTMLInputElement | null>(null)
const tenantAbout = ref('')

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
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Perfil do tenant atualizado!', life: 3000 })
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
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Logo atualizada!', life: 3000 })
    fetchTenantProfile()
  } catch (error: any) {
    handleError(error)
  } finally {
    uploadingLogo.value = false
  }
}

const settingsLinks = computed(() => [
  { label: 'Layout', description: 'Cores, logo e tema do painel', icon: 'mdi:palette', to: `/panel/${urlCode.value}/settings/layout` },
])

onMounted(() => {
  if (isOwner.value) {
    fetchTenantProfile()
  }
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Configurações</h1>
      <p class="text-surface-500 mt-1">Gerencie as configurações do tenant</p>
    </div>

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
        <template #title>Perfil do Tenant</template>
        <template #content>
          <div v-if="tenantLoading" class="flex justify-center py-8">
            <ProgressSpinner />
          </div>
          <div v-else class="flex flex-col gap-4">
            <!-- Logo -->
            <div>
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200 block mb-2">Logo</label>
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
                  <Button label="Upload Logo" icon="pi pi-upload" severity="secondary" :loading="uploadingLogo" @click="tenantLogoInputRef?.click()" />
                </div>
              </div>
            </div>

            <!-- About -->
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Sobre</label>
              <Textarea v-model="tenantAbout" placeholder="Descrição do tenant" rows="4" class="w-full" />
            </div>

            <div>
              <Button label="Salvar" icon="pi pi-check" :loading="tenantSaving" @click="saveTenantProfile" />
            </div>
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>
