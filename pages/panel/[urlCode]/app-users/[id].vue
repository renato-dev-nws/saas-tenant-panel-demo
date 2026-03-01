<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const userId = computed(() => route.params.id as string)
const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const loading = ref(true)
const appUser = ref<any>(null)

async function fetchAppUser() {
  loading.value = true
  try {
    appUser.value = await apiFetch<any>(`/${urlCode.value}/app-users/${userId.value}`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function toggleStatus() {
  if (!appUser.value) return
  const newStatus = appUser.value.status === 'active' ? 'blocked' : 'active'
  try {
    await apiFetch(`/${urlCode.value}/app-users/${userId.value}/status`, {
      method: 'PUT',
      body: { status: newStatus },
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: newStatus === 'active' ? t('appUsers.userActivated') : t('appUsers.userBlocked'), life: 3000 })
    fetchAppUser()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchAppUser()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/app-users`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div class="flex-1">
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ appUser?.full_name || appUser?.name || $t('appUsers.title') }}</h1>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else-if="appUser">
      <Card>
        <template #title>{{ $t('appUsers.userDetails') }}</template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.name') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ appUser.full_name || appUser.name }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.email') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ appUser.email }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.phone') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ appUser.phone || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.document') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ appUser.document || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.status') }}</p>
              <Tag :value="appUser.status" :severity="appUser.status === 'active' ? 'success' : 'danger'" />
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.createdAt') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ new Date(appUser.created_at).toLocaleDateString('pt-BR') }}</p>
            </div>
          </div>
        </template>
      </Card>

      <Card>
        <template #title>{{ $t('appUsers.userActions') }}</template>
        <template #content>
          <div class="flex gap-3">
            <Button
              :label="appUser.status === 'active' ? $t('appUsers.blockUser') : $t('appUsers.activateUser')"
              :icon="appUser.status === 'active' ? 'pi pi-ban' : 'pi pi-check'"
              :severity="appUser.status === 'active' ? 'warn' : 'success'"
              @click="toggleStatus"
            />
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>
