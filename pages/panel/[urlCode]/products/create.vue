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
const bootstrapStore = useBootstrapStore()
const isMultilang = computed(() => bootstrapStore.plan?.is_multilang ?? false)
const systemLocale = computed(() => bootstrapStore.settings.language || 'pt-BR')

const loading = ref(false)
const form = ref({
  name: '',
  description: '',
  price: 0,
  sku: '',
  stock: 0,
})
const translations = ref({
  name: {} as Record<string, string>,
  description: {} as Record<string, string>,
})

function buildPayload() {
  const payload: any = { ...form.value }
  if (isMultilang.value) {
    payload.translations = {
      name: { ...translations.value.name, [systemLocale.value]: form.value.name },
      description: { ...translations.value.description, [systemLocale.value]: form.value.description },
    }
  }
  return payload
}

async function createProduct() {
  if (!form.value.name) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.nameRequired'), life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/products`, {
      method: 'POST',
      body: buildPayload(),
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
          <TranslatableField
            v-model="form.name"
            v-model:translations="translations.name"
            field="name"
            :label="$t('common.name')"
            :is-multilang="isMultilang"
            :system-locale="systemLocale"
            :placeholder="$t('products.productName')"
            :required="true"
            :disabled="loading"
          />

          <TranslatableField
            v-model="form.description"
            v-model:translations="translations.description"
            field="description"
            :label="$t('common.description')"
            :is-multilang="isMultilang"
            :system-locale="systemLocale"
            type="textarea"
            :disabled="loading"
          />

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
