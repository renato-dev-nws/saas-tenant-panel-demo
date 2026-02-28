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
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Membro removido!', life: 3000 })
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
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Usuários</h1>
        <p class="text-surface-500 mt-1">
          Gerencie os membros do tenant
          <Tag :value="`${memberLimit.current}/${memberLimit.max_users} usuários`" severity="info" class="ml-2" />
        </p>
      </div>
      <NuxtLink v-if="(hasPermission('user_m') || isOwner) && memberLimit.can_add" :to="`/panel/${urlCode}/users/invite`">
        <Button label="Convidar Membro" icon="pi pi-user-plus" />
      </NuxtLink>
      <div v-else-if="!memberLimit.can_add && (hasPermission('user_m') || isOwner)" class="text-sm text-orange-600">
        Limite de membros atingido. Considere fazer upgrade do plano.
      </div>
    </div>

    <Card>
      <template #content>
        <DataTable :value="members" :loading="loading" responsiveLayout="scroll" stripedRows>
          <Column header="Avatar" style="width: 60px">
            <template #body="{ data }">
              <img v-if="data.AvatarURL" :src="data.AvatarURL" class="w-10 h-10 rounded-full object-cover" alt="" />
              <div v-else class="w-10 h-10 rounded-full bg-primary text-primary-contrast flex items-center justify-center text-sm font-semibold">
                {{ (data.Name || 'U')[0].toUpperCase() }}
              </div>
            </template>
          </Column>
          <Column field="Name" header="Nome" sortable />
          <Column field="Email" header="Email" />
          <Column header="Role">
            <template #body="{ data }">
              <Tag :value="data.RoleTitle" severity="info" />
            </template>
          </Column>
          <Column header="Owner" style="width: 80px">
            <template #body="{ data }">
              <Icon v-if="data.IsOwner" icon="mdi:crown" class="text-xl text-yellow-500" />
            </template>
          </Column>
          <Column header="Status">
            <template #body="{ data }">
              <Tag :value="data.Status" :severity="data.Status === 'active' ? 'success' : 'warn'" />
            </template>
          </Column>
          <Column header="Ações" style="width: 120px">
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
              <p>Nenhum membro encontrado</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <Dialog v-model:visible="deleteDialogVisible" header="Confirmar Remoção" :modal="true" :style="{ width: '400px' }">
      <p>Tem certeza que deseja remover <strong>{{ memberToDelete?.Name }}</strong> do tenant?</p>
      <template #footer>
        <Button label="Cancelar" severity="secondary" @click="deleteDialogVisible = false" />
        <Button label="Remover" severity="danger" icon="pi pi-trash" @click="deleteMember" />
      </template>
    </Dialog>
  </div>
</template>
