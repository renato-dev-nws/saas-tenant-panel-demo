<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'auth', middleware: ['guest'] })

const authStore = useAuthStore()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const email = ref('')
const password = ref('')
const loading = ref(false)
const showTenantSelect = ref(false)
const tenants = ref<any[]>([])

async function onLogin() {
  if (!email.value || !password.value) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('common.fillAllFields'), life: 3000 })
    return
  }
  loading.value = true
  try {
    const data = await authStore.login(email.value, password.value)
    if (data.tenants && data.tenants.length > 1) {
      tenants.value = data.tenants
      showTenantSelect.value = true
    } else {
      navigateTo(`/panel/${data.current_tenant_code}/dashboard`)
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function selectTenant(urlCode: string) {
  loading.value = true
  try {
    const data = await authStore.switchTenant(urlCode)
    navigateTo(`/panel/${data.url_code}/dashboard`)
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex flex-col items-center">
    <div class="text-center mb-8">
      <h1 class="text-3xl font-bold text-surface-800 dark:text-surface-100 mb-2">{{ $t('auth.welcomeBack') }}</h1>
      <p class="text-surface-500">{{ $t('auth.loginSubtitle') }}</p>
    </div>

    <!-- Tenant Selection -->
    <div v-if="showTenantSelect" class="w-full">
      <Card>
        <template #title>{{ $t('auth.selectTenant') }}</template>
        <template #subtitle>{{ $t('auth.multipleTenants') }}</template>
        <template #content>
          <div class="flex flex-col gap-3">
            <button
              v-for="t in tenants"
              :key="t.url_code"
              class="flex items-center gap-3 p-4 rounded-lg border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors text-left w-full"
              :disabled="loading"
              @click="selectTenant(t.url_code)"
            >
              <Icon icon="mdi:domain" class="text-2xl text-primary" />
              <div>
                <p class="font-semibold text-surface-800 dark:text-surface-100">{{ t.name }}</p>
                <p class="text-xs text-surface-500">{{ t.is_owner ? $t('common.owner') : $t('common.member') }}</p>
              </div>
            </button>
          </div>
        </template>
      </Card>
    </div>

    <!-- Login Form -->
    <div v-else class="w-full">
      <Card>
        <template #content>
          <form @submit.prevent="onLogin" class="flex flex-col gap-5">
            <div class="flex flex-col gap-2">
              <label for="email" class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.email') }}</label>
              <InputText
                id="email"
                v-model="email"
                type="email"
                :placeholder="$t('auth.emailPlaceholder')"
                class="w-full"
                :disabled="loading"
              />
            </div>

            <div class="flex flex-col gap-2">
              <label for="password" class="text-sm font-medium text-surface-700 dark:text-surface-200">{{ $t('common.password') }}</label>
              <Password
                id="password"
                v-model="password"
                :placeholder="$t('auth.passwordPlaceholder')"
                :feedback="false"
                toggleMask
                class="w-full"
                inputClass="w-full"
                :disabled="loading"
              />
            </div>

            <Button
              type="submit"
              :label="$t('auth.login')"
              icon="pi pi-sign-in"
              class="w-full"
              :loading="loading"
            />
          </form>
        </template>
      </Card>

      <p class="text-center mt-6 text-sm text-surface-500">
        {{ $t('auth.noAccount') }}
        <NuxtLink to="/register" class="text-primary font-semibold hover:underline">{{ $t('auth.createAccount') }}</NuxtLink>
      </p>
    </div>

    <Toast />
  </div>
</template>
