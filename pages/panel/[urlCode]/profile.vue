<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const profileStore = useProfileStore()
const toast = useToast()
const { handleError } = useApiError()

const loading = ref(true)
const saving = ref(false)
const savingPassword = ref(false)
const uploadingAvatar = ref(false)
const avatarInputRef = ref<HTMLInputElement | null>(null)

const form = ref({
  full_name: '',
  about: '',
})

const passwordForm = ref({
  current_password: '',
  new_password: '',
  confirm_password: '',
})

async function loadProfile() {
  loading.value = true
  try {
    await profileStore.fetchProfile()
    if (profileStore.profile) {
      form.value.full_name = profileStore.profile.full_name || ''
      form.value.about = profileStore.profile.about || ''
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function saveProfile() {
  saving.value = true
  try {
    await profileStore.updateProfile(form.value)
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Perfil atualizado!', life: 3000 })
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  if (passwordForm.value.new_password !== passwordForm.value.confirm_password) {
    toast.add({ severity: 'warn', summary: 'Atenção', detail: 'As senhas não coincidem', life: 3000 })
    return
  }
  if (passwordForm.value.new_password.length < 6) {
    toast.add({ severity: 'warn', summary: 'Atenção', detail: 'A nova senha deve ter pelo menos 6 caracteres', life: 3000 })
    return
  }
  savingPassword.value = true
  try {
    await profileStore.changePassword(passwordForm.value.current_password, passwordForm.value.new_password)
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Senha alterada!', life: 3000 })
    passwordForm.value = { current_password: '', new_password: '', confirm_password: '' }
  } catch (error: any) {
    handleError(error)
  } finally {
    savingPassword.value = false
  }
}

async function onAvatarUpload(event: any) {
  const file = event.target?.files?.[0] || event.files?.[0]
  if (!file) return
  uploadingAvatar.value = true
  try {
    await profileStore.uploadAvatar(file)
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Avatar atualizado!', life: 3000 })
  } catch (error: any) {
    handleError(error)
  } finally {
    uploadingAvatar.value = false
  }
}

onMounted(() => {
  loadProfile()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div>
      <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">Meu Perfil</h1>
      <p class="text-surface-500 mt-1">Gerencie suas informações pessoais</p>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else>
      <!-- Avatar -->
      <Card>
        <template #title>Avatar</template>
        <template #content>
          <div class="flex items-center gap-4">
            <img
              v-if="profileStore.profile?.avatar_url"
              :src="profileStore.profile.avatar_url"
              alt="Avatar"
              class="w-20 h-20 rounded-full object-cover"
            />
            <div v-else class="w-20 h-20 rounded-full bg-primary text-primary-contrast flex items-center justify-center text-2xl font-bold">
              {{ (form.full_name || 'U')[0].toUpperCase() }}
            </div>
            <div>
              <input ref="avatarInputRef" type="file" accept="image/*" class="hidden" @change="onAvatarUpload" />
              <Button
                label="Alterar Avatar"
                icon="pi pi-upload"
                severity="secondary"
                :loading="uploadingAvatar"
                @click="avatarInputRef?.click()"
              />
            </div>
          </div>
        </template>
      </Card>

      <!-- Profile Form -->
      <Card>
        <template #title>Informações Pessoais</template>
        <template #content>
          <form @submit.prevent="saveProfile" class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Nome Completo</label>
              <InputText v-model="form.full_name" placeholder="Seu nome completo" class="w-full" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Sobre</label>
              <Textarea v-model="form.about" placeholder="Fale um pouco sobre você" rows="4" class="w-full" />
            </div>
            <div>
              <Button type="submit" label="Salvar" icon="pi pi-check" :loading="saving" />
            </div>
          </form>
        </template>
      </Card>

      <!-- Change Password -->
      <Card>
        <template #title>Alterar Senha</template>
        <template #content>
          <form @submit.prevent="changePassword" class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Senha Atual</label>
              <Password v-model="passwordForm.current_password" :feedback="false" toggleMask class="w-full" inputClass="w-full" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Nova Senha</label>
              <Password v-model="passwordForm.new_password" toggleMask class="w-full" inputClass="w-full" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Confirmar Nova Senha</label>
              <Password v-model="passwordForm.confirm_password" :feedback="false" toggleMask class="w-full" inputClass="w-full" />
            </div>
            <div>
              <Button type="submit" label="Alterar Senha" icon="pi pi-lock" severity="warning" :loading="savingPassword" />
            </div>
          </form>
        </template>
      </Card>
    </template>
  </div>
</template>
