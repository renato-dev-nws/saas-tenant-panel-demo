<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap', 'feature'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const { canDo, isOwner } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const products = ref<any[]>([])
const totalRecords = ref(0)
const loading = ref(true)
const page = ref(1)
const pageSize = ref(20)
const deleteDialogVisible = ref(false)
const productToDelete = ref<any>(null)

async function fetchProducts() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/products`, {
      params: { page: page.value, page_size: pageSize.value },
    })
    products.value = data.data || []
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
  fetchProducts()
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price)
}

function confirmDelete(product: any) {
  productToDelete.value = product
  deleteDialogVisible.value = true
}

async function deleteProduct() {
  if (!productToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/products/${productToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('products.productDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    fetchProducts()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchProducts()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('products.title') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('products.subtitle') }}</p>
      </div>
      <NuxtLink v-if="canDo('products', 'prod_c')" :to="`/panel/${urlCode}/products/create`">
        <Button :label="$t('products.newProduct')" icon="pi pi-plus" />
      </NuxtLink>
    </div>

    <Card>
      <template #content>
        <DataTable
          :value="products"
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
          <Column :header="$t('common.image')" style="width: 80px">
            <template #body="{ data }">
              <img v-if="data.images?.thumbnail" :src="data.images.thumbnail" class="w-12 h-12 rounded object-cover" alt="" />
              <div v-else class="w-12 h-12 rounded bg-surface-200 dark:bg-surface-700 flex items-center justify-center">
                <Icon icon="mdi:image-off" class="text-surface-400" />
              </div>
            </template>
          </Column>
          <Column field="name" :header="$t('common.name')" sortable />
          <Column :header="$t('common.price')" sortable>
            <template #body="{ data }">{{ formatPrice(data.price) }}</template>
          </Column>
          <Column field="sku" header="SKU" />
          <Column field="stock" header="Estoque" />
          <Column :header="$t('common.status')">
            <template #body="{ data }">
              <Tag :value="data.is_active ? $t('common.active') : $t('common.inactive')" :severity="data.is_active ? 'success' : 'warn'" />
            </template>
          </Column>
          <Column :header="$t('common.actions')" style="width: 150px">
            <template #body="{ data }">
              <div class="flex gap-2">
                <NuxtLink :to="`/panel/${urlCode}/products/${data.id}`">
                  <Button icon="pi pi-eye" severity="info" text rounded size="small" />
                </NuxtLink>
                <NuxtLink v-if="canDo('products', 'prod_u')" :to="`/panel/${urlCode}/products/${data.id}`">
                  <Button icon="pi pi-pencil" text rounded size="small" />
                </NuxtLink>
                <Button
                  v-if="canDo('products', 'prod_d')"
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
              <Icon icon="mdi:package-variant-closed" class="text-4xl mb-2" />
              <p>{{ $t('products.noProducts') }}</p>
            </div>
          </template>
        </DataTable>
      </template>
    </Card>

    <!-- Delete Dialog -->
    <Dialog v-model:visible="deleteDialogVisible" :header="$t('common.confirmDeletion')" :modal="true" :style="{ width: '400px' }">
      <p>{{ $t('products.confirmDelete') }} <strong>{{ productToDelete?.name }}</strong>?</p>
      <template #footer>
        <Button :label="$t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
        <Button :label="$t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteProduct" />
      </template>
    </Dialog>
  </div>
</template>
