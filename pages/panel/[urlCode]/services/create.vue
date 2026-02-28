<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap', 'feature'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()

const loading = ref(false)
const form = ref({
  name: '',
  description: '',
  price: 0,
  duration: null as number | null,
})

async function createService() {
  if (!form.value.name) {
    toast.add({ severity: 'warn', summary: 'Atenção', detail: 'Nome é obrigatório', life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/services`, {
      method: 'POST',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Serviço criado!', life: 3000 })
    navigateTo(`/panel/${urlCode.value}/services/${data.id}`)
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
      <NuxtLink :to="`/panel/${urlCode}/services`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Novo Serviço</h1>
        <p class="text-surface-500 mt-1">Cadastre um novo serviço</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="createService" class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Nome *</label>
            <InputText v-model="form.name" placeholder="Nome do serviço" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Descrição</label>
            <Textarea v-model="form.description" placeholder="Descrição do serviço" rows="4" class="w-full" :disabled="loading" />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Preço *</label>
              <InputNumber v-model="form.price" mode="currency" currency="BRL" locale="pt-BR" :min="0" class="w-full" :disabled="loading" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Duração (minutos)</label>
              <InputNumber v-model="form.duration" :min="0" suffix=" min" class="w-full" :disabled="loading" />
            </div>
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" label="Criar Serviço" icon="pi pi-check" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/services`">
              <Button label="Cancelar" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
