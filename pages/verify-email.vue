<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const { t } = useI18n()
const config = useRuntimeConfig()
const route = useRoute()
const token = route.query.token as string

const loading = ref(true)
const success = ref(false)
const errorMsg = ref('')

async function verifyEmail() {
  if (!token) {
    errorMsg.value = t('verify.noToken')
    loading.value = false
    return
  }
  try {
    await $fetch(`${config.public.apiBaseUrl}/auth/verify-email`, {
      params: { token },
    })
    success.value = true
  } catch (error: any) {
    errorMsg.value = error?.data?.error || t('verify.invalidToken')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  verifyEmail()
})
</script>

<template>
  <div class="flex flex-col items-center text-center">
    <Card class="w-full">
      <template #content>
        <div v-if="loading" class="flex flex-col items-center gap-4 py-8">
          <ProgressSpinner />
          <p class="text-surface-500">{{ $t('verify.verifying') }}</p>
        </div>

        <div v-else-if="success" class="flex flex-col items-center gap-4 py-8">
          <i class="pi pi-check-circle text-5xl text-green-500" />
          <h2 class="text-xl font-semibold text-surface-800 dark:text-surface-100">{{ $t('verify.successTitle') }}</h2>
          <p class="text-surface-500">{{ $t('verify.successDetail') }}</p>
          <NuxtLink to="/login">
            <Button :label="$t('verify.goToLogin')" icon="pi pi-sign-in" />
          </NuxtLink>
        </div>

        <div v-else class="flex flex-col items-center gap-4 py-8">
          <i class="pi pi-times-circle text-5xl text-red-500" />
          <h2 class="text-xl font-semibold text-surface-800 dark:text-surface-100">{{ $t('verify.failedTitle') }}</h2>
          <p class="text-surface-500">{{ errorMsg }}</p>
          <NuxtLink to="/login">
            <Button :label="$t('verify.backToLogin')" icon="pi pi-arrow-left" severity="secondary" />
          </NuxtLink>
        </div>
      </template>
    </Card>
  </div>
</template>
