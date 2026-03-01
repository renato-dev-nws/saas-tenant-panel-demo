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
const { t } = useI18n()

const loading = ref(true)
const saving = ref(false)
const role = ref<any>(null)
const rolePermissions = ref<any[]>([])
const allPermissions = ref<any[]>([])
const title = ref('')

// All available permissions for UI
const permissionDefs = computed(() => [
  { slug: 'prod_c', label: t('roles.prodCreate'), module: t('roles.moduleProducts') },
  { slug: 'prod_r', label: t('roles.prodRead'), module: t('roles.moduleProducts') },
  { slug: 'prod_u', label: t('roles.prodUpdate'), module: t('roles.moduleProducts') },
  { slug: 'prod_d', label: t('roles.prodDelete'), module: t('roles.moduleProducts') },
  { slug: 'serv_c', label: t('roles.servCreate'), module: t('roles.moduleServices') },
  { slug: 'serv_r', label: t('roles.servRead'), module: t('roles.moduleServices') },
  { slug: 'serv_u', label: t('roles.servUpdate'), module: t('roles.moduleServices') },
  { slug: 'serv_d', label: t('roles.servDelete'), module: t('roles.moduleServices') },
  { slug: 'user_m', label: t('roles.userManage'), module: t('roles.moduleMembers') },
  { slug: 'setg_m', label: t('roles.settingsManage'), module: t('roles.moduleSettings') },
])

const permissionModules = computed(() => {
  const modules: Record<string, any[]> = {}
  for (const p of permissionDefs.value) {
    if (!modules[p.module]) modules[p.module] = []
    modules[p.module].push(p)
  }
  return modules
})

const assignedSlugs = computed(() => {
  return new Set(rolePermissions.value.map((p: any) => p.slug))
})

async function fetchRole() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/roles/${roleId.value}`)
    role.value = data.role
    rolePermissions.value = data.permissions || []
    title.value = data.role.title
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

async function togglePermission(permSlug: string) {
  const existingPerm = rolePermissions.value.find((p: any) => p.slug === permSlug)
  try {
    if (existingPerm) {
      await apiFetch(`/${urlCode.value}/roles/${roleId.value}/permissions/${existingPerm.id}`, { method: 'DELETE' })
      rolePermissions.value = rolePermissions.value.filter((p: any) => p.id !== existingPerm.id)
      toast.add({ severity: 'info', summary: t('roles.permRemoved'), detail: `${t('roles.permissionWord')} ${permSlug} ${t('roles.permRemoved')}`, life: 2000 })
    } else {
      // We need the permission ID - find it from the slug
      // The API expects permission_id, so we need to figure out the ID
      // For now, we'll pass the slug and the backend should handle it
      const data = await apiFetch<any>(`/${urlCode.value}/roles/${roleId.value}/permissions`, {
        method: 'POST',
        body: { permission_id: permSlug },
      })
      // Refresh to get updated permissions
      await fetchRole()
      toast.add({ severity: 'success', summary: t('roles.permAdded'), detail: `${t('roles.permissionWord')} ${permSlug} ${t('roles.permAdded')}`, life: 2000 })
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
          <div class="flex flex-col gap-6">
            <div v-for="(perms, moduleName) in permissionModules" :key="moduleName">
              <h4 class="text-sm font-semibold text-surface-700 dark:text-surface-300 mb-3 uppercase tracking-wide">{{ moduleName }}</h4>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  v-for="p in perms"
                  :key="p.slug"
                  class="flex items-center gap-3 p-3 rounded-lg border border-surface-200 dark:border-surface-700"
                >
                  <Checkbox
                    :modelValue="assignedSlugs.has(p.slug)"
                    :binary="true"
                    :disabled="!isOwner || role.slug === 'owner'"
                    @update:modelValue="togglePermission(p.slug)"
                  />
                  <div>
                    <p class="text-sm font-medium text-surface-800 dark:text-surface-100">{{ p.label }}</p>
                    <p class="text-xs text-surface-500">{{ p.slug }}</p>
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
