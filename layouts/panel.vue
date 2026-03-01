<script setup lang="ts">
import { Icon } from '@iconify/vue'

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const bootstrapStore = useBootstrapStore()
const authStore = useAuthStore()
const { hasFeature, hasPermission, isOwner } = usePermissions()
const { mode, setMode, applyTheme } = useTheme()
const { t } = useI18n()

const sidebarOpen = ref(true)
const sidebarCollapsed = ref(false)
const isMobile = ref(false)
const avatarMenuVisible = ref(false)

const logoSrc = computed(() => {
  if (bootstrapStore.tenant?.is_company && bootstrapStore.layoutSettings.logo) {
    return bootstrapStore.layoutSettings.logo
  }
  return null
})

const menuItems = computed(() => {
  const items = [
    { label: t('menu.dashboard'), icon: 'mdi:view-dashboard', to: `/panel/${urlCode.value}/dashboard`, visible: true },
    { label: t('menu.products'), icon: 'mdi:package-variant-closed', to: `/panel/${urlCode.value}/products`, visible: hasFeature('products') },
    { label: t('menu.services'), icon: 'mdi:tools', to: `/panel/${urlCode.value}/services`, visible: hasFeature('services') },
    { label: t('menu.users'), icon: 'mdi:account-group', to: `/panel/${urlCode.value}/users`, visible: hasPermission('user_m') || isOwner.value },
    { label: t('menu.appUsers'), icon: 'mdi:account-multiple', to: `/panel/${urlCode.value}/app-users`, visible: true },
    { label: t('menu.roles'), icon: 'mdi:shield-account', to: `/panel/${urlCode.value}/roles`, visible: isOwner.value },
    { label: t('menu.settings'), icon: 'mdi:cog', to: `/panel/${urlCode.value}/settings`, visible: hasPermission('setg_m') || isOwner.value },
  ]
  return items.filter(item => item.visible)
})

const themeModes = computed(() => [
  { value: 'light' as const, icon: 'mdi:weather-sunny', label: t('theme.light') },
  { value: 'dark' as const, icon: 'mdi:weather-night', label: t('theme.dark') },
  { value: 'system' as const, icon: 'mdi:monitor', label: t('theme.system') },
])

const userInitials = computed(() => {
  const name = authStore.user?.name || ''
  return name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
})

function toggleSidebar() {
  if (isMobile.value) {
    sidebarOpen.value = !sidebarOpen.value
  } else {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }
}

function closeSidebarMobile() {
  if (isMobile.value) {
    sidebarOpen.value = false
  }
}

function checkMobile() {
  if (import.meta.server) return
  isMobile.value = window.innerWidth < 1024
  if (isMobile.value) {
    sidebarOpen.value = false
    sidebarCollapsed.value = false
  }
}

function handleLogout() {
  avatarMenuVisible.value = false
  authStore.logout()
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  applyTheme()

  // Apply dynamic colors from bootstrap
  if (bootstrapStore.layoutSettings) {
    document.documentElement.style.setProperty('--primary-color', bootstrapStore.layoutSettings.primary_color)
    document.documentElement.style.setProperty('--secondary-color', bootstrapStore.layoutSettings.secondary_color)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener('resize', checkMobile)
  }
})

watch(() => bootstrapStore.layoutSettings, (settings) => {
  if (import.meta.client && settings) {
    document.documentElement.style.setProperty('--primary-color', settings.primary_color)
    document.documentElement.style.setProperty('--secondary-color', settings.secondary_color)
  }
}, { immediate: true })
</script>

<template>
  <div class="min-h-screen bg-surface-50 dark:bg-surface-950">
    <!-- Header -->
    <header class="fixed top-0 left-0 right-0 z-50 h-16 bg-surface-0 dark:bg-surface-900 border-b border-surface-200 dark:border-surface-700 flex items-center px-4 gap-4">
      <!-- Left: Logo + Toggle -->
      <div class="flex items-center gap-3">
        <button
          class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors text-surface-700 dark:text-surface-200"
          @click="toggleSidebar"
        >
          <Icon icon="mdi:menu" class="text-xl" />
        </button>
        <NuxtLink :to="`/panel/${urlCode}/dashboard`" class="flex items-center gap-2">
          <img v-if="logoSrc" :src="logoSrc" alt="Logo" class="h-8 max-w-[140px] object-contain" />
          <span v-else class="text-xl font-semibold text-surface-800 dark:text-surface-100">{{ bootstrapStore.tenant?.name || 'SaaS Platform' }}</span>
        </NuxtLink>
      </div>

      <div class="flex-1" />

      <!-- Right: Avatar -->
      <div class="flex items-center gap-2">
        <!-- Avatar Menu -->
        <div class="relative">
          <button
            class="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
            @click="avatarMenuVisible = !avatarMenuVisible"
          >
            <div class="w-8 h-8 rounded-full bg-primary text-primary-contrast flex items-center justify-center text-sm font-semibold">
              {{ userInitials }}
            </div>
            <span class="hidden md:inline text-sm text-surface-700 dark:text-surface-200">{{ authStore.user?.name }}</span>
          </button>

          <!-- Dropdown -->
          <div
            v-if="avatarMenuVisible"
            class="absolute right-0 top-12 w-64 bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-lg shadow-lg py-2 z-50"
          >
            <div class="px-4 py-2 border-b border-surface-200 dark:border-surface-700">
              <p class="text-sm font-semibold text-surface-800 dark:text-surface-100">{{ authStore.user?.name }}</p>
              <p class="text-xs text-surface-500">{{ authStore.user?.email }}</p>
            </div>

            <NuxtLink
              v-if="authStore.hasMultipleTenants"
              class="flex items-center gap-3 px-4 py-2 text-sm text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 cursor-pointer"
              @click="avatarMenuVisible = false"
              :to="`/panel/${urlCode}/switch-tenant`"
            >
              <Icon icon="mdi:swap-horizontal" class="text-lg" />
              {{ $t('menu.switchTenant') }}
            </NuxtLink>

            <NuxtLink
              :to="`/panel/${urlCode}/profile`"
              class="flex items-center gap-3 px-4 py-2 text-sm text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800"
              @click="avatarMenuVisible = false"
            >
              <Icon icon="mdi:account-circle" class="text-lg" />
              {{ $t('menu.myProfile') }}
            </NuxtLink>

            <!-- Theme Switcher -->
            <div class="px-4 py-2 border-t border-surface-200 dark:border-surface-700">
              <p class="text-xs text-surface-500 mb-2">{{ $t('theme.label') }}</p>
              <div class="flex items-center bg-surface-100 dark:bg-surface-800 rounded-full p-1 gap-0.5">
                <button
                  v-for="tm in themeModes"
                  :key="tm.value"
                  class="flex-1 h-8 flex items-center justify-center rounded-full transition-colors"
                  :class="mode === tm.value ? 'bg-primary text-primary-contrast' : 'text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100'"
                  :title="tm.label"
                  @click="setMode(tm.value)"
                >
                  <Icon :icon="tm.icon" class="text-base" />
                </button>
              </div>
            </div>

            <div class="border-t border-surface-200 dark:border-surface-700 pt-1">
              <button
                class="flex items-center gap-3 w-full px-4 py-2 text-sm text-red-600 hover:bg-surface-100 dark:hover:bg-surface-800"
                @click="handleLogout"
              >
                <Icon icon="mdi:logout" class="text-lg" />
                {{ $t('auth.logout') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Overlay (mobile) -->
    <div
      v-if="isMobile && sidebarOpen"
      class="fixed inset-0 bg-black/50 z-40"
      @click="closeSidebarMobile"
    />

    <!-- Sidebar -->
    <aside
      :class="[
        'fixed top-16 left-0 bottom-0 z-40 bg-surface-0 dark:bg-surface-900 border-r border-surface-200 dark:border-surface-700 transition-all duration-300 overflow-hidden group',
        isMobile
          ? (sidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full w-64')
          : (sidebarCollapsed ? 'w-16 hover:w-64' : 'w-64'),
      ]"
    >
      <nav class="p-2 flex flex-col gap-1 mt-2">
        <NuxtLink
          v-for="item in menuItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          :class="[
            $route.path.startsWith(item.to)
              ? 'bg-primary/10 text-primary dark:text-primary'
              : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-900 dark:hover:text-surface-100'
          ]"
          @click="closeSidebarMobile"
        >
          <Icon :icon="item.icon" class="text-xl flex-shrink-0" />
          <span
            :class="[
              'transition-opacity duration-200',
              !isMobile && sidebarCollapsed ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
            ]"
          >
            {{ item.label }}
          </span>
        </NuxtLink>
      </nav>
    </aside>

    <!-- Main Content -->
    <main
      :class="[
        'pt-16 min-h-screen transition-all duration-300',
        isMobile ? 'ml-0' : (sidebarCollapsed ? 'ml-16' : 'ml-64'),
      ]"
    >
      <div class="p-6">
        <slot />
      </div>
    </main>

    <!-- Click outside to close avatar menu -->
    <div v-if="avatarMenuVisible" class="fixed inset-0 z-40" @click="avatarMenuVisible = false" />

    <Toast />
  </div>
</template>
