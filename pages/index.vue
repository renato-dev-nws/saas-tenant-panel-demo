<script setup lang="ts">
definePageMeta({ layout: 'default' })

const { isAuthenticated } = useAuth()
const authStore = useAuthStore()

onMounted(() => {
  if (isAuthenticated.value && authStore.currentTenantCode) {
    navigateTo(`/panel/${authStore.currentTenantCode}/dashboard`)
  } else {
    navigateTo('/login')
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950">
    <ProgressSpinner />
  </div>
</template>
