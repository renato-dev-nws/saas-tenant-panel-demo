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
const { t } = useI18n()

const loading = ref(false)
const form = ref({
  name: '',
  description: '',
  price: 0,
  sku: '',
  stock: 0,
})

async function createProduct() {
  if (!form.value.name) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.nameRequired'), life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/products`, {
      method: 'POST',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('products.productCreated'), life: 3000 })
    navigateTo(`/panel/${urlCode.value}/products/${data.id}`)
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
      <NuxtLink :to="`/panel/${urlCode}/products`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('products.createTitle') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('products.createSubtitle') }}</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="createProduct" class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.name') }} *</label>
            <InputText v-model="form.name" :placeholder="$t('products.productName')" class="w-full" :disabled="loading" />
          </div>

          <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.description') }}</label>
            <Textarea v-model="form.description" :placeholder="$t('products.productName')" rows="4" class="w-full" :disabled="loading" />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.price') }} *</label>
              <InputNumber v-model="form.price" mode="currency" currency="BRL" locale="pt-BR" :min="0" class="w-full" :disabled="loading" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('products.sku') }}</label>
              <InputText v-model="form.sku" placeholder="SKU-001" class="w-full" :disabled="loading" />
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('products.stock') }}</label>
            <InputNumber v-model="form.stock" :min="0" class="w-full" :disabled="loading" />
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" :label="$t('products.createProduct')" icon="pi pi-check" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/products`">
              <Button :label="$t('common.cancel')" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
