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
  duration: null as number | null,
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

async function createService() {
  if (!form.value.name) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.nameRequired'), life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/services`, {
      method: 'POST',
      body: buildPayload(),
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('services.serviceCreated'), life: 3000 })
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
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('services.createTitle') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('services.createSubtitle') }}</p>
      </div>
    </div>

    <Card>
      <template #content>
        <form @submit.prevent="createService" class="flex flex-col gap-4">
          <TranslatableField
            v-model="form.name"
            v-model:translations="translations.name"
            field="name"
            :label="$t('common.name')"
            :is-multilang="isMultilang"
            :system-locale="systemLocale"
            :placeholder="$t('services.serviceName')"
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
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('services.durationMinutes') }}</label>
              <InputNumber v-model="form.duration" :min="0" suffix=" min" class="w-full" :disabled="loading" />
            </div>
          </div>

          <div class="flex gap-3 mt-2">
            <Button type="submit" :label="$t('services.createService')" icon="pi pi-check" :loading="loading" />
            <NuxtLink :to="`/panel/${urlCode}/services`">
              <Button :label="$t('common.cancel')" severity="secondary" />
            </NuxtLink>
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
