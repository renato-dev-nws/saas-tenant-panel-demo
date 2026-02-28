<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const memberId = computed(() => route.params.id as string)
const { apiFetch } = useApi()
const { hasPermission, isOwner } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()

const loading = ref(true)
const saving = ref(false)
const member = ref<any>(null)
const roles = ref<any[]>([])
const selectedRoleId = ref('')

async function fetchMember() {
  loading.value = true
  try {
    const [memberData, rolesData] = await Promise.all([
      apiFetch<any>(`/${urlCode.value}/members/${memberId.value}`),
      apiFetch<any[]>(`/${urlCode.value}/roles`),
    ])
    member.value = memberData
    roles.value = rolesData || []
    selectedRoleId.value = memberData.RoleID || ''
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function changeRole() {
  saving.value = true
  try {
    await apiFetch(`/${urlCode.value}/members/${memberId.value}/role`, {
      method: 'PUT',
      body: { role_id: selectedRoleId.value },
    })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Role alterada!', life: 3000 })
    fetchMember()
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchMember()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/users`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ member?.Name || 'Membro' }}</h1>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else-if="member">
      <Card>
        <template #title>Informações do Membro</template>
        <template #content>
          <div class="flex items-center gap-4 mb-6">
            <img v-if="member.AvatarURL" :src="member.AvatarURL" class="w-16 h-16 rounded-full object-cover" alt="" />
            <div v-else class="w-16 h-16 rounded-full bg-primary text-primary-contrast flex items-center justify-center text-xl font-bold">
              {{ (member.Name || 'U')[0].toUpperCase() }}
            </div>
            <div>
              <p class="text-lg font-semibold text-surface-800 dark:text-surface-100">{{ member.FullName || member.Name }}</p>
              <p class="text-surface-500">{{ member.Email }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-surface-500">Role</p>
              <Tag :value="member.RoleTitle" severity="info" />
            </div>
            <div>
              <p class="text-sm text-surface-500">Status</p>
              <Tag :value="member.Status" :severity="member.Status === 'active' ? 'success' : 'warn'" />
            </div>
            <div>
              <p class="text-sm text-surface-500">Owner</p>
              <div class="flex items-center gap-1">
                <Icon v-if="member.IsOwner" icon="mdi:crown" class="text-yellow-500" />
                <span>{{ member.IsOwner ? 'Sim' : 'Não' }}</span>
              </div>
            </div>
            <div>
              <p class="text-sm text-surface-500">Membro desde</p>
              <p class="text-surface-800 dark:text-surface-100">{{ new Date(member.CreatedAt).toLocaleDateString('pt-BR') }}</p>
            </div>
          </div>
        </template>
      </Card>

      <!-- Change Role -->
      <Card v-if="(hasPermission('user_m') || isOwner) && !member.IsOwner">
        <template #title>Alterar Role</template>
        <template #content>
          <div class="flex items-end gap-4">
            <div class="flex flex-col gap-2 flex-1">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Role</label>
              <Select
                v-model="selectedRoleId"
                :options="roles"
                optionLabel="title"
                optionValue="id"
                placeholder="Selecione"
                class="w-full"
              />
            </div>
            <Button label="Salvar" icon="pi pi-check" :loading="saving" @click="changeRole" />
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>
