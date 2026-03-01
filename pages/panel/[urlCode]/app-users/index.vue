<script setup lang="ts">
import { Icon } from '@iconify/vue'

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

const appUsers = ref<any[]>([])
const totalRecords = ref(0)
const loading = ref(true)
const page = ref(1)
const pageSize = ref(20)
const deleteDialogVisible = ref(false)
const userToDelete = ref<any>(null)

async function fetchAppUsers() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/app-users`, {
      params: { page: page.value, page_size: pageSize.value },
    })
    appUsers.value = data.data || []
    totalRecords.value = data.total || 0
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

function onPageChange(event: any) {
  page.value = Math.floor(event.first / event.rows) + 1
  pageSize.value = event.rows
  fetchAppUsers()
}

async function toggleStatus(user: any) {
  const newStatus = user.status === 'active' ? 'blocked' : 'active'
  try {
    await apiFetch(`/${urlCode.value}/app-users/${user.id}/status`, {
      method: 'PUT',
      body: { status: newStatus },
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: newStatus === 'active' ? t('appUsers.userActivated') : t('appUsers.userBlocked'), life: 3000 })
    fetchAppUsers()
  } catch (error: any) {
    handleError(error)
  }
}

function confirmDelete(user: any) {
  userToDelete.value = user
  deleteDialogVisible.value = true
}

async function deleteAppUser() {
  if (!userToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/app-users/${userToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('appUsers.userDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    fetchAppUsers()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchAppUsers()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('appUsers.title') }}</h1>
      <p class="text-surface-500 mt-1">{{ $t('appUsers.subtitle') }}</p>
    </div>

    <Card>
      <template #content>
        <DataTable
          :value="appUsers"
          :loading="loading"
          :lazy="true"
          :paginator="true"
          :rows="pageSize"
          :totalRecords="totalRecords"
          :rowsPerPageOptions="[10, 20, 50]"
          responsiveLayout="scroll"
          @page="onPageChange"
          stripedRows
        >
          <Column field="name" :header="$t('common.name')" sortable>
            <template #body="{ data }">{{ data.full_name || data.name }}</template>
          </Column>
          <Column field="email" :header="$t('common.email')" />
          <Column field="phone" :header="$t('common.phone')" />
          <Column :header="$t('common.status')">
            <template #body="{ data }">
              <Tag :value="data.status" :severity="data.status === 'active' ? 'success' : 'danger'" />
            </template>
          </Column>
          <Column :header="$t('common.actions')" style="width: 160px">
            <template #body="{ data }">
              <div class="flex gap-2">
                <NuxtLink :to="`/panel/${urlCode}/app-users/${data.id}`">
                  <Button icon="pi pi-eye" severity="info" text rounded size="small" />
                </NuxtLink>
                <Button
                  :icon="data.status === 'active' ? 'pi pi-ban' : 'pi pi-check'"
                  :severity="data.status === 'active' ? 'warn' : 'success'"
                  text
                  rounded
                  size="small"
                  @click="toggleStatus(data)"
                  :title="data.status === 'active' ? $t('appUsers.blockUser') : $t('appUsers.activateUser')"
                />
                <Button icon="pi pi-trash" severity="danger" text rounded size="small" @click="confirmDelete(data)" />
              </div>
            </template>
          </Column>

          <template #empty>
            <div class="text-center py-8 text-surface-500">
              <Icon icon="mdi:account-multiple" class="text-4xl mb-2" />
              <p>{{ $t('appUsers.noUsers') }}</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <Dialog v-model:visible="deleteDialogVisible" :header="$t('common.confirmDeletion')" :modal="true" :style="{ width: '400px' }">
      <p>{{ $t('appUsers.confirmDelete') }} <strong>{{ userToDelete?.name }}</strong>?</p>
      <template #footer>
        <Button :label="$t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
        <Button :label="$t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteAppUser" />
      </template>
    </Dialog>
  </div>
</template>
