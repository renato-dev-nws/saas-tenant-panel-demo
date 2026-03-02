<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap', 'feature'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const productId = computed(() => route.params.id as string)
const { apiFetch } = useApi()
const { canDo } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()
const bootstrapStore = useBootstrapStore()
const isMultilang = computed(() => bootstrapStore.plan?.is_multilang ?? false)
const systemLocale = computed(() => bootstrapStore.settings.language || 'pt-BR')

const loading = ref(true)
const saving = ref(false)
const editing = ref(false)

const product = ref<any>(null)
const form = ref({
  name: '',
  description: '',
  price: 0,
  sku: '',
  stock: 0,
  is_active: true,
})
const translations = ref({
  name: {} as Record<string, string>,
  description: {} as Record<string, string>,
})

async function fetchProduct() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/products/${productId.value}`)
    product.value = data
    form.value = {
      name: data.name,
      description: data.description || '',
      price: data.price,
      sku: data.sku || '',
      stock: data.stock || 0,
      is_active: data.is_active,
    }
    translations.value = {
      name: data.translations?.name || {},
      description: data.translations?.description || {},
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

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

async function saveProduct() {
  saving.value = true
  try {
    await apiFetch(`/${urlCode.value}/products/${productId.value}`, {
      method: 'PUT',
      body: buildPayload(),
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('products.productUpdated'), life: 3000 })
    editing.value = false
    fetchProduct()
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price)
}

onMounted(() => {
  fetchProduct()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/products`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div class="flex-1">
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ product?.name || $t('menu.products') }}</h1>
      </div>
      <Button
        v-if="canDo('products', 'prod_u') && !editing"
        :label="$t('common.edit')"
        icon="pi pi-pencil"
        @click="editing = true"
      />
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else-if="product">
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <div>
        <!-- View Mode -->
        <Card v-if="!editing">
        <template #title>{{ $t('products.productDetails') }}</template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.name') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ product.name }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.price') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ formatPrice(product.price) }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('products.sku') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ product.sku || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('products.stock') }}</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ product.stock }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">{{ $t('common.status') }}</p>
              <Tag :value="product.is_active ? $t('common.active') : $t('common.inactive')" :severity="product.is_active ? 'success' : 'warn'" />
            </div>
            <div class="md:col-span-2" v-if="product.description">
              <p class="text-sm text-surface-500">{{ $t('common.description') }}</p>
              <p class="text-surface-800 dark:text-surface-100">{{ product.description }}</p>
            </div>
          </div>
        </template>
      </Card>

      <!-- Edit Mode -->
      <Card v-else>
        <template #title>{{ $t('products.editProduct') }}</template>
        <template #content>
          <form @submit.prevent="saveProduct" class="flex flex-col gap-4">
            <TranslatableField
              v-model="form.name"
              v-model:translations="translations.name"
              field="name"
              :label="$t('common.name')"
              :is-multilang="isMultilang"
              :system-locale="systemLocale"
              :required="true"
            />
            <TranslatableField
              v-model="form.description"
              v-model:translations="translations.description"
              field="description"
              :label="$t('common.description')"
              :is-multilang="isMultilang"
              :system-locale="systemLocale"
              type="textarea"
            />
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.price') }} *</label>
                <InputNumber v-model="form.price" mode="currency" currency="BRL" locale="pt-BR" :min="0" class="w-full" />
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('products.sku') }}</label>
                <InputText v-model="form.sku" class="w-full" />
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('products.stock') }}</label>
                <InputNumber v-model="form.stock" :min="0" class="w-full" />
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.active') }}</label>
                <ToggleSwitch v-model="form.is_active" />
              </div>
            </div>
            <div class="flex gap-3 mt-2">
              <Button type="submit" :label="$t('common.save')" icon="pi pi-check" :loading="saving" />
              <Button :label="$t('common.cancel')" severity="secondary" @click="editing = false" />
            </div>
          </form>
        </template>
      </Card>

        </div>
        <ImageManager
          entity-type="products"
          :entity-id="productId"
          :url-code="urlCode"
          :is-multilang="isMultilang"
          :system-locale="systemLocale"
          :can-edit="canDo('products', 'prod_u')"
        />
      </div>
    </template>
  </div>
</template>
