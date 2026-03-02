<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const roleId = computed(() => route.params.id as string)
const { apiFetch } = useApi()
const { isOwner } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()
const { t, locale } = useI18n()

const loading = ref(true)
const saving = ref(false)
const role = ref<any>(null)
const rolePermissions = ref<any[]>([])
const allPermissions = ref<any[]>([])
const title = ref('')

// Localized text helper: uses translations[field][locale] with fallbacks
function getLocalizedText(perm: any, field: 'title' | 'description'): string {
  const loc = locale.value
  return perm.translations?.[field]?.[loc]
    || perm.translations?.[field]?.['pt-BR']
    || perm.translations?.[field]?.['en']
    || perm[field]
    || ''
}

// Module grouping by slug prefix
const moduleKeyMap: Record<string, string> = {
  prod: 'roles.moduleProducts',
  serv: 'roles.moduleServices',
  user: 'roles.moduleMembers',
  setg: 'roles.moduleSettings',
}

function getModuleName(slug: string): string {
  const prefix = slug.split('_')[0]
  return t(moduleKeyMap[prefix] || 'roles.moduleOther')
}

const permissionsByModule = computed(() => {
  const modules: Record<string, any[]> = {}
  for (const p of allPermissions.value) {
    const mod = getModuleName(p.slug)
    if (!modules[mod]) modules[mod] = []
    modules[mod].push(p)
  }
  return modules
})

// Set of permission IDs currently assigned to the role
const assignedIds = computed(() => new Set(rolePermissions.value.map((p: any) => p.id)))

async function fetchRole() {
  loading.value = true
  try {
    const [roleData, permsData, rolePermsData] = await Promise.all([
      apiFetch<any>(`/${urlCode.value}/roles/${roleId.value}`),
      apiFetch<any>(`/${urlCode.value}/permissions`),
      apiFetch<any>(`/${urlCode.value}/roles/${roleId.value}/permissions`),
    ])
    role.value = roleData.role || roleData
    title.value = role.value.title
    allPermissions.value = Array.isArray(permsData) ? permsData : (permsData.data || [])
    rolePermissions.value = Array.isArray(rolePermsData) ? rolePermsData : (rolePermsData.data || rolePermsData.permissions || [])
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function updateTitle() {
  saving.value = true
  try {
    await apiFetch(`/${urlCode.value}/roles/${roleId.value}`, {
      method: 'PUT',
      body: { title: title.value },
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('roles.roleUpdated'), life: 3000 })
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function togglePermission(perm: any) {
  const isAssigned = assignedIds.value.has(perm.id)
  try {
    if (isAssigned) {
      await apiFetch(`/${urlCode.value}/roles/${roleId.value}/permissions/${perm.id}`, { method: 'DELETE' })
      rolePermissions.value = rolePermissions.value.filter((p: any) => p.id !== perm.id)
      toast.add({ severity: 'info', summary: t('roles.permRemoved'), detail: getLocalizedText(perm, 'title'), life: 2000 })
    } else {
      await apiFetch(`/${urlCode.value}/roles/${roleId.value}/permissions`, {
        method: 'POST',
        body: { permission_id: perm.id },
      })
      rolePermissions.value.push(perm)
      toast.add({ severity: 'success', summary: t('roles.permAdded'), detail: getLocalizedText(perm, 'title'), life: 2000 })
    }
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchRole()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/roles`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ role?.title || $t('roles.title') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('common.slug') }}: {{ role?.slug }}</p>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else-if="role">
      <!-- Edit Title -->
      <Card v-if="isOwner && role.slug !== 'owner'">
        <template #title>{{ $t('roles.roleName') }}</template>
        <template #content>
          <div class="flex items-end gap-4">
            <div class="flex flex-col gap-2 flex-1">
              <InputText v-model="title" class="w-full" />
            </div>
            <Button :label="$t('common.save')" icon="pi pi-check" :loading="saving" @click="updateTitle" />
          </div>
        </template>
      </Card>

      <!-- Permissions -->
      <Card>
        <template #title>{{ $t('roles.permissions') }}</template>
        <template #subtitle>{{ $t('roles.permissionsSubtitle') }}</template>
        <template #content>
          <div v-if="allPermissions.length === 0" class="flex justify-center py-8">
            <ProgressSpinner />
          </div>
          <div v-else class="flex flex-col gap-6">
            <div v-for="(perms, moduleName) in permissionsByModule" :key="moduleName">
              <h4 class="text-sm font-semibold text-surface-700 dark:text-surface-300 mb-3 uppercase tracking-wide">{{ moduleName }}</h4>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  v-for="p in perms"
                  :key="p.id"
                  class="flex items-start gap-3 p-3 rounded-lg border border-surface-200 dark:border-surface-700 cursor-pointer select-none"
                  :class="assignedIds.has(p.id) ? 'border-primary/40 bg-primary/5' : ''"
                  @click="isOwner && role.slug !== 'owner' && togglePermission(p)"
                >
                  <Checkbox
                    :modelValue="assignedIds.has(p.id)"
                    :binary="true"
                    :disabled="!isOwner || role.slug === 'owner'"
                    @update:modelValue="togglePermission(p)"
                    @click.stop
                  />
                  <div class="min-w-0">
                    <p class="text-sm font-medium text-surface-800 dark:text-surface-100">{{ getLocalizedText(p, 'title') }}</p>
                    <p class="text-xs text-surface-500 mt-0.5">{{ getLocalizedText(p, 'description') }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>
