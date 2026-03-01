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
const title = ref('')

async function createRole() {
  if (!title.value) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.nameRequired'), life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/roles`, {
      method: 'POST',
      body: { title: title.value },
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('roles.roleCreated'), life: 3000 })
    navigateTo(`/panel/${urlCode.value}/roles/${data.id}`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/roles`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('roles.createTitle') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('roles.createSubtitle') }}</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="createRole" class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('roles.roleName') }} *</label>
            <InputText v-model="title" :placeholder="$t('roles.roleNamePlaceholder')" class="w-full" :disabled="loading" />
            <small class="text-surface-500">{{ $t('roles.slugHint') }}</small>
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" :label="$t('roles.createRole')" icon="pi pi-check" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/roles`">
              <Button :label="$t('common.cancel')" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
