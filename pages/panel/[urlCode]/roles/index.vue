<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const { isOwner } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const roles = ref<any[]>([])
const loading = ref(true)
const deleteDialogVisible = ref(false)
const roleToDelete = ref<any>(null)

async function fetchRoles() {
  loading.value = true
  try {
    roles.value = await apiFetch<any[]>(`/${urlCode.value}/roles`) || []
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

function confirmDelete(role: any) {
  roleToDelete.value = role
  deleteDialogVisible.value = true
}

async function deleteRole() {
  if (!roleToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/roles/${roleToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('roles.roleDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    fetchRoles()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchRoles()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('roles.title') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('roles.subtitle') }}</p>
      </div>
      <NuxtLink v-if="isOwner" :to="`/panel/${urlCode}/roles/create`">
        <Button :label="$t('roles.newRole')" icon="pi pi-plus" />
      </NuxtLink>
    </div>

    <Card>
      <template #content>
        <DataTable :value="roles" :loading="loading" responsiveLayout="scroll" stripedRows>
          <Column field="title" :header="$t('common.name')" sortable />
          <Column field="slug" :header="$t('common.slug')" />
          <Column :header="$t('common.actions')" style="width: 120px">
            <template #body="{ data }">
              <div class="flex gap-2">
                <NuxtLink :to="`/panel/${urlCode}/roles/${data.id}`">
                  <Button icon="pi pi-pencil" text rounded size="small" />
                </NuxtLink>
                <Button
                  v-if="isOwner && data.slug !== 'owner'"
                  icon="pi pi-trash"
                  severity="danger"
                  text
                  rounded
                  size="small"
                  @click="confirmDelete(data)"
                />
              </div>
            </template>
          </Column>

          <template #empty>
            <div class="text-center py-8 text-surface-500">
              <Icon icon="mdi:shield-account" class="text-4xl mb-2" />
              <p>{{ $t('roles.noRoles') }}</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <Dialog v-model:visible="deleteDialogVisible" :header="$t('common.confirmDeletion')" :modal="true" :style="{ width: '400px' }">
      <p>{{ $t('roles.confirmDelete') }} <strong>{{ roleToDelete?.title }}</strong>?</p>
      <template #footer>
        <Button :label="$t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
        <Button :label="$t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteRole" />
      </template>
    </Dialog>
  </div>
</template>
