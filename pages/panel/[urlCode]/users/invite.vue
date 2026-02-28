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
    toast.add({ severity: 'warn', summary: 'Atenção', detail: 'Preencha todos os campos', life: 3000 })
    return
  }
  loading.value = true
  try {
    await apiFetch(`/${urlCode.value}/members`, {
      method: 'POST',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Membro adicionado!', life: 3000 })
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
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Convidar Membro</h1>
        <p class="text-surface-500 mt-1">Adicione um novo membro ao tenant</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="inviteMember" class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Nome *</label>
            <InputText v-model="form.name" placeholder="Nome do membro" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Email *</label>
            <InputText v-model="form.email" type="email" placeholder="email@exemplo.com" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Senha *</label>
            <Password v-model="form.password" :feedback="false" toggleMask class="w-full" inputClass="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Role *</label>
            <Select
              v-model="form.role"
              :options="roles"
              optionLabel="title"
              optionValue="slug"
              placeholder="Selecione uma role"
              class="w-full"
              :loading="loadingRoles"
              :disabled="loading"
            />
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" label="Convidar" icon="pi pi-user-plus" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/users`">
              <Button label="Cancelar" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
