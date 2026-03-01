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

const loading = ref(false)
const roles = ref<any[]>([])
const loadingRoles = ref(true)

const form = ref({
  name: '',
  email: '',
  password: '',
  role: '',
})

async function fetchRoles() {
  loadingRoles.value = true
  try {
    const data = await apiFetch<any[]>(`/${urlCode.value}/roles`)
    roles.value = (data || []).filter((r: any) => r.slug !== 'owner')
  } catch (error: any) {
    handleError(error)
  } finally {
    loadingRoles.value = false
  }
}

async function inviteMember() {
  if (!form.value.name || !form.value.email || !form.value.password || !form.value.role) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.fillAllFields'), life: 3000 })
    return
  }
  loading.value = true
  try {
    await apiFetch(`/${urlCode.value}/members`, {
      method: 'POST',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('users.memberAdded'), life: 3000 })
    navigateTo(`/panel/${urlCode.value}/users`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchRoles()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/users`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('users.inviteTitle') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('users.inviteSubtitle') }}</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="inviteMember" class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.name') }} *</label>
            <InputText v-model="form.name" :placeholder="$t('users.memberName')" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.email') }} *</label>
            <InputText v-model="form.email" type="email" :placeholder="$t('auth.emailPlaceholder')" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.password') }} *</label>
            <Password v-model="form.password" :feedback="false" toggleMask class="w-full" inputClass="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('users.role') }} *</label>
            <Select
              v-model="form.role"
              :options="roles"
              optionLabel="title"
              optionValue="slug"
              :placeholder="$t('users.selectRole')"
              class="w-full"
              :loading="loadingRoles"
              :disabled="loading"
            />
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" :label="$t('users.invite')" icon="pi pi-user-plus" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/users`">
              <Button :label="$t('common.cancel')" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
