<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap', 'feature'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const { canDo } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()

const services = ref<any[]>([])
const totalRecords = ref(0)
const loading = ref(true)
const page = ref(1)
const pageSize = ref(20)
const deleteDialogVisible = ref(false)
const serviceToDelete = ref<any>(null)

async function fetchServices() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/services`, {
      params: { page: page.value, page_size: pageSize.value },
    })
    services.value = data.data || []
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
  fetchServices()
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price)
}

function confirmDelete(service: any) {
  serviceToDelete.value = service
  deleteDialogVisible.value = true
}

async function deleteService() {
  if (!serviceToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/services/${serviceToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Serviço excluído!', life: 3000 })
    deleteDialogVisible.value = false
    fetchServices()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchServices()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Serviços</h1>
        <p class="text-surface-500 mt-1">Gerencie seus serviços</p>
      </div>
      <NuxtLink v-if="canDo('services', 'serv_c')" :to="`/panel/${urlCode}/services/create`">
        <Button label="Novo Serviço" icon="pi pi-plus" />
      </NuxtLink>
    </div>

    <Card>
      <template #content>
        <DataTable
          :value="services"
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
          <Column header="Imagem" style="width: 80px">
            <template #body="{ data }">
              <img v-if="data.image_url" :src="data.image_url" class="w-12 h-12 rounded object-cover" alt="" />
              <div v-else class="w-12 h-12 rounded bg-surface-200 dark:bg-surface-700 flex items-center justify-center">
                <Icon icon="mdi:image-off" class="text-surface-400" />
              </div>
            </template>
          </Column>
          <Column field="name" header="Nome" sortable />
          <Column header="Preço">
            <template #body="{ data }">{{ formatPrice(data.price) }}</template>
          </Column>
          <Column header="Duração">
            <template #body="{ data }">{{ data.duration ? `${data.duration} min` : '-' }}</template>
          </Column>
          <Column header="Status">
            <template #body="{ data }">
              <Tag :value="data.is_active ? 'Ativo' : 'Inativo'" :severity="data.is_active ? 'success' : 'warn'" />
            </template>
          </Column>
          <Column header="Ações" style="width: 150px">
            <template #body="{ data }">
              <div class="flex gap-2">
                <NuxtLink :to="`/panel/${urlCode}/services/${data.id}`">
                  <Button icon="pi pi-eye" severity="info" text rounded size="small" />
                </NuxtLink>
                <Button
                  v-if="canDo('services', 'serv_d')"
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
              <Icon icon="mdi:tools" class="text-4xl mb-2" />
              <p>Nenhum serviço encontrado</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <Dialog v-model:visible="deleteDialogVisible" header="Confirmar Exclusão" :modal="true" :style="{ width: '400px' }">
      <p>Tem certeza que deseja excluir o serviço <strong>{{ serviceToDelete?.name }}</strong>?</p>
      <template #footer>
        <Button label="Cancelar" severity="secondary" @click="deleteDialogVisible = false" />
        <Button label="Excluir" severity="danger" icon="pi pi-trash" @click="deleteService" />
      </template>
    </Dialog>
  </div>
</template>
