<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'auth', middleware: ['guest'] })

const config = useRuntimeConfig()
const toast = useToast()
const { handleError } = useApiError()
const { setToken } = useAuth()
const { t } = useI18n()

const loading = ref(false)
const loadingPlans = ref(true)
const plans = ref<any[]>([])
const selectedTab = ref<'individual' | 'business'>('individual')
const selectedPlan = ref<any>(null)

// Form fields
const form = ref({
  name: '',
  email: '',
  password: '',
  subdomain: '',
  company_name: '',
  billing_cycle: 'monthly',
  promo_code: '',
  language: 'pt-BR',
})

const billingCycles = computed(() => [
  { label: t('register.billingMonthly'), value: 'monthly' },
  { label: t('register.billingQuarterly'), value: 'quarterly' },
  { label: t('register.billingSemiannual'), value: 'semiannual' },
  { label: t('register.billingAnnual'), value: 'annual' },
])

const languageOptions = [
  { label: 'Português (Brasil)', value: 'pt-BR' },
  { label: 'Português', value: 'pt' },
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' },
]

const filteredPlans = computed(() => {
  const type = selectedTab.value === 'individual' ? 'individual' : 'business'
  return plans.value.filter((p: any) => p.plan_type === type)
})

async function fetchPlans() {
  loadingPlans.value = true
  try {
    const data = await $fetch<any[]>(`${config.public.apiBaseUrl}/plans`)
    plans.value = data
  } catch (error: any) {
    handleError(error)
  } finally {
    loadingPlans.value = false
  }
}

function selectPlan(plan: any) {
  selectedPlan.value = plan
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price)
}

async function onRegister() {
  if (!form.value.name || !form.value.email || !form.value.password || !form.value.subdomain) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.fillRequired'), life: 3000 })
    return
  }
  if (form.value.password.length < 6) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('register.passwordMin'), life: 3000 })
    return
  }
  if (selectedTab.value === 'business' && !form.value.company_name) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('register.companyRequired'), life: 3000 })
    return
  }

  loading.value = true
  try {
    const body: any = {
      name: form.value.name,
      email: form.value.email,
      password: form.value.password,
      subdomain: form.value.subdomain,
      is_company: selectedTab.value === 'business',
      plan_id: selectedPlan.value.id,
      billing_cycle: form.value.billing_cycle,
      language: form.value.language,
    }
    if (selectedTab.value === 'business') {
      body.company_name = form.value.company_name
    }
    if (form.value.promo_code) {
      body.promo_code = form.value.promo_code
    }

    const data = await $fetch<any>(`${config.public.apiBaseUrl}/subscription`, {
      method: 'POST',
      body,
    })

    setToken(data.token)
    toast.add({ severity: 'info', summary: t('register.accountCreated'), detail: t('register.verificationSent'), life: 5000 })
    navigateTo(`/panel/${data.url_code}/dashboard`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchPlans()
})
</script>

<template>
  <div class="flex flex-col items-center max-w-4xl mx-auto">
    <div class="text-center mb-8">
      <h1 class="text-3xl font-bold text-surface-800 dark:text-surface-100 mb-2">{{ $t('register.title') }}</h1>
      <p class="text-surface-500">{{ $t('register.subtitle') }}</p>
    </div>

    <!-- Tabs Individual / Empresa -->
    <div class="flex bg-surface-100 dark:bg-surface-800 rounded-full p-1 mb-6">
      <button
        class="px-6 py-2 rounded-full text-sm font-medium transition-colors"
        :class="selectedTab === 'individual' ? 'bg-primary text-primary-contrast' : 'text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100'"
        @click="selectedTab = 'individual'; selectedPlan = null"
      >
        {{ $t('register.individual') }}
      </button>
      <button
        class="px-6 py-2 rounded-full text-sm font-medium transition-colors"
        :class="selectedTab === 'business' ? 'bg-primary text-primary-contrast' : 'text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100'"
        @click="selectedTab = 'business'; selectedPlan = null"
      >
        {{ $t('register.business') }}
      </button>
    </div>

    <!-- Plans Loading -->
    <div v-if="loadingPlans" class="flex justify-center py-8">
      <ProgressSpinner />
    </div>

    <!-- Plan Cards -->
    <div v-else-if="!selectedPlan" class="w-full">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Card
          v-for="plan in filteredPlans"
          :key="plan.id"
          class="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary"
        >
          <template #title>
            <div class="text-lg">{{ plan.name }}</div>
          </template>
          <template #subtitle>{{ plan.description }}</template>
          <template #content>
            <div class="flex flex-col gap-3">
              <p class="text-2xl font-bold text-primary">{{ formatPrice(plan.price) }}<span class="text-sm font-normal text-surface-500">{{ $t('register.perMonth') }}</span></p>
              <div class="flex items-center gap-2 text-sm text-surface-600 dark:text-surface-400">
                <Icon icon="mdi:account-group" class="text-base" />
                <span>{{ $t('register.upTo') }} {{ plan.max_users }} {{ plan.max_users === 1 ? $t('common.user') : $t('common.users') }}</span>
              </div>
              <div v-if="plan.is_multilang" class="flex items-center gap-2 text-sm text-surface-600 dark:text-surface-400">
                <Icon icon="mdi:translate" class="text-base" />
                <span>{{ $t('register.multiLang') }}</span>
              </div>
              <div v-if="plan.features?.length" class="flex flex-wrap gap-2 mt-2">
                <Tag v-for="f in plan.features" :key="f" :value="f" severity="info" />
              </div>
              <Button :label="$t('register.selectPlan')" class="w-full mt-3" @click="selectPlan(plan)" />
            </div>
          </template>
        </Card>
      </div>

      <div v-if="filteredPlans.length === 0" class="text-center py-8 text-surface-500">
        {{ $t('register.noPlans') }}
      </div>
    </div>

    <!-- Registration Form -->
    <div v-else class="w-full max-w-xl mx-auto">
      <div class="mb-4 flex items-center gap-2">
        <Button icon="pi pi-arrow-left" text rounded @click="selectedPlan = null" />
        <span class="text-sm text-surface-500">{{ $t('register.selectedPlan') }} <strong class="text-primary">{{ selectedPlan.name }}</strong> - {{ formatPrice(selectedPlan.price) }}{{ $t('register.perMonth') }}</span>
      </div>

      <Card>
        <template #content>
          <form @submit.prevent="onRegister" class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.name') }} *</label>
              <InputText v-model="form.name" :placeholder="$t('register.yourName')" class="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.email') }} *</label>
              <InputText v-model="form.email" type="email" :placeholder="$t('auth.emailPlaceholder')" class="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.password') }} *</label>
              <Password v-model="form.password" :placeholder="$t('register.minChars')" :feedback="true" toggleMask class="w-full" inputClass="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('register.subdomain') }} *</label>
              <InputText v-model="form.subdomain" :placeholder="$t('register.subdomainPlaceholder')" class="w-full" :disabled="loading" />
              <small class="text-surface-500">{{ $t('register.subdomainHint') }}</small>
            </div>

            <div v-if="selectedTab === 'business'" class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('register.companyName') }} *</label>
              <InputText v-model="form.company_name" :placeholder="$t('register.companyPlaceholder')" class="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('register.billingCycle') }} *</label>
              <Select v-model="form.billing_cycle" :options="billingCycles" optionLabel="label" optionValue="value" :placeholder="$t('common.select')" class="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('register.promoCode') }}</label>
              <InputText v-model="form.promo_code" :placeholder="$t('register.promoPlaceholder')" class="w-full" :disabled="loading" />
            </div>

            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('register.language') }}</label>
              <Select v-model="form.language" :options="languageOptions" optionLabel="label" optionValue="value" :placeholder="$t('register.selectLanguage')" class="w-full" :disabled="loading" />
            </div>

            <Button type="submit" :label="$t('register.createAccountBtn')" icon="pi pi-user-plus" class="w-full mt-2" :loading="loading" />
          </form>
        </template>
      </Card>
    </div>

    <p class="text-center mt-6 text-sm text-surface-500">
      {{ $t('auth.hasAccount') }}
      <NuxtLink to="/login" class="text-primary font-semibold hover:underline">{{ $t('auth.doLogin') }}</NuxtLink>
    </p>

    <Toast />
  </div>
</template>
