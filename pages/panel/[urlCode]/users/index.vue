<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const { hasPermission, isOwner } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const members = ref<any[]>([])
const loading = ref(true)
const memberLimit = ref({ can_add: false, max_users: 0, current: 0 })
const deleteDialogVisible = ref(false)
const memberToDelete = ref<any>(null)

async function fetchMembers() {
  loading.value = true
  try {
    const [membersData, limitData] = await Promise.all([
      apiFetch<any[]>(`/${urlCode.value}/members`),
      apiFetch<any>(`/${urlCode.value}/members/can-add`),
    ])
    members.value = membersData || []
    memberLimit.value = limitData
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

function confirmDelete(member: any) {
  memberToDelete.value = member
  deleteDialogVisible.value = true
}

async function deleteMember() {
  if (!memberToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/members/${memberToDelete.value.UserID}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('users.memberRemoved'), life: 3000 })
    deleteDialogVisible.value = false
    fetchMembers()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchMembers()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between flex-wrap gap-4">
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('users.title') }}</h1>
        <p class="text-surface-500 mt-1">
          {{ $t('users.subtitle') }}
          <Tag :value="$t('users.usersCount', { current: memberLimit.current, max: memberLimit.max_users })" severity="info" class="ml-2" />
        </p>
      </div>
      <NuxtLink v-if="(hasPermission('user_m') || isOwner) && memberLimit.can_add" :to="`/panel/${urlCode}/users/invite`">
        <Button :label="$t('users.inviteMember')" icon="pi pi-user-plus" />
      </NuxtLink>
      <div v-else-if="!memberLimit.can_add && (hasPermission('user_m') || isOwner)" class="text-sm text-orange-600">
        {{ $t('users.memberLimit') }}
      </div>
    </div>

    <Card>
      <template #content>
        <DataTable :value="members" :loading="loading" responsiveLayout="scroll" stripedRows>
          <Column :header="$t('profile.avatar')" style="width: 60px">
            <template #body="{ data }">
              <img v-if="data.AvatarURL" :src="data.AvatarURL" class="w-10 h-10 rounded-full object-cover" alt="" />
              <div v-else class="w-10 h-10 rounded-full bg-primary text-primary-contrast flex items-center justify-center text-sm font-semibold">
                {{ (data.Name || 'U')[0].toUpperCase() }}
              </div>
            </template>
          </Column>
          <Column field="Name" :header="$t('common.name')" sortable />
          <Column field="Email" :header="$t('common.email')" />
          <Column :header="$t('users.role')">
            <template #body="{ data }">
              <Tag :value="data.RoleTitle" severity="info" />
            </template>
          </Column>
          <Column :header="$t('common.owner')" style="width: 80px">
            <template #body="{ data }">
              <Icon v-if="data.IsOwner" icon="mdi:crown" class="text-xl text-yellow-500" />
            </template>
          </Column>
          <Column :header="$t('common.status')">
            <template #body="{ data }">
              <Tag :value="data.Status" :severity="data.Status === 'active' ? 'success' : 'warn'" />
            </template>
          </Column>
          <Column :header="$t('common.actions')" style="width: 120px">
            <template #body="{ data }">
              <div class="flex gap-2">
                <NuxtLink :to="`/panel/${urlCode}/users/${data.UserID}`">
                  <Button icon="pi pi-eye" severity="info" text rounded size="small" />
                </NuxtLink>
                <Button
                  v-if="isOwner && !data.IsOwner"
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
              <Icon icon="mdi:account-group" class="text-4xl mb-2" />
              <p>{{ $t('users.noMembers') }}</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <Dialog v-model:visible="deleteDialogVisible" :header="$t('common.confirmRemoval')" :modal="true" :style="{ width: '400px' }">
      <p>{{ $t('users.confirmRemove', { name: memberToDelete?.Name }) }}</p>
      <template #footer>
        <Button :label="$t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
        <Button :label="$t('common.remove')" severity="danger" icon="pi pi-trash" @click="deleteMember" />
      </template>
    </Dialog>
  </div>
</template>
