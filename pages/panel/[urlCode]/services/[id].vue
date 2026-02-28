<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap', 'feature'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const serviceId = computed(() => route.params.id as string)
const { apiFetch } = useApi()
const { canDo } = usePermissions()
const toast = useToast()
const { handleError } = useApiError()

const loading = ref(true)
const saving = ref(false)
const uploading = ref(false)
const editing = ref(false)
const serviceImageInputRef = ref<HTMLInputElement | null>(null)

const service = ref<any>(null)
const form = ref({
  name: '',
  description: '',
  price: 0,
  duration: null as number | null,
  is_active: true,
})

async function fetchService() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/services/${serviceId.value}`)
    service.value = data
    form.value = {
      name: data.name,
      description: data.description || '',
      price: data.price,
      duration: data.duration,
      is_active: data.is_active,
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function saveService() {
  saving.value = true
  try {
    await apiFetch(`/${urlCode.value}/services/${serviceId.value}`, {
      method: 'PUT',
      body: form.value,
    })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Serviço atualizado!', life: 3000 })
    editing.value = false
    fetchService()
  } catch (error: any) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function uploadImage(event: any) {
  const file = event.target?.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('image', file)
    await apiFetch(`/${urlCode.value}/services/${serviceId.value}/image`, {
      method: 'POST',
      body: formData,
    })
    toast.add({ severity: 'success', summary: 'Sucesso', detail: 'Imagem atualizada!', life: 3000 })
    fetchService()
  } catch (error: any) {
    handleError(error)
  } finally {
    uploading.value = false
  }
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price)
}

onMounted(() => {
  fetchService()
})
</script>

<template>
  <div class="flex flex-col gap-6 max-w-3xl">
    <div class="flex items-center gap-3">
      <NuxtLink :to="`/panel/${urlCode}/services`">
        <Button icon="pi pi-arrow-left" text rounded />
      </NuxtLink>
      <div class="flex-1">
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ service?.name || 'Serviço' }}</h1>
      </div>
      <Button
        v-if="canDo('services', 'serv_u') && !editing"
        label="Editar"
        icon="pi pi-pencil"
        @click="editing = true"
      />
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <template v-else-if="service">
      <!-- Image -->
      <Card>
        <template #title>Imagem</template>
        <template #content>
          <div class="flex items-center gap-4">
            <img v-if="service.image_url" :src="service.image_url" alt="" class="w-32 h-32 rounded-lg object-cover" />
            <div v-else class="w-32 h-32 rounded-lg bg-surface-200 dark:bg-surface-700 flex items-center justify-center">
              <Icon icon="mdi:image-off" class="text-3xl text-surface-400" />
            </div>
            <div v-if="canDo('services', 'serv_u')">
              <input ref="serviceImageInputRef" type="file" accept="image/*" class="hidden" @change="uploadImage" />
              <Button label="Upload Imagem" icon="pi pi-upload" severity="secondary" :loading="uploading" @click="serviceImageInputRef?.click()" />
            </div>
          </div>
        </template>
      </Card>

      <!-- View Mode -->
      <Card v-if="!editing">
        <template #title>Detalhes do Serviço</template>
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-surface-500">Nome</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ service.name }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">Preço</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ formatPrice(service.price) }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">Duração</p>
              <p class="font-medium text-surface-800 dark:text-surface-100">{{ service.duration ? `${service.duration} min` : '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-surface-500">Status</p>
              <Tag :value="service.is_active ? 'Ativo' : 'Inativo'" :severity="service.is_active ? 'success' : 'warn'" />
            </div>
            <div class="md:col-span-2" v-if="service.description">
              <p class="text-sm text-surface-500">Descrição</p>
              <p class="text-surface-800 dark:text-surface-100">{{ service.description }}</p>
            </div>
          </div>
        </template>
      </Card>

      <!-- Edit Mode -->
      <Card v-else>
        <template #title>Editar Serviço</template>
        <template #content>
          <form @submit.prevent="saveService" class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Nome *</label>
              <InputText v-model="form.name" class="w-full" />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Descrição</label>
              <Textarea v-model="form.description" rows="4" class="w-full" />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Preço *</label>
                <InputNumber v-model="form.price" mode="currency" currency="BRL" locale="pt-BR" :min="0" class="w-full" />
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Duração (min)</label>
                <InputNumber v-model="form.duration" :min="0" suffix=" min" class="w-full" />
              </div>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm font-medium text-surface-700 dark:text-surface-200">Ativo</label>
              <ToggleSwitch v-model="form.is_active" />
            </div>
            <div class="flex gap-3 mt-2">
              <Button type="submit" label="Salvar" icon="pi pi-check" :loading="saving" />
              <Button label="Cancelar" severity="secondary" @click="editing = false" />
            </div>
          </form>
        </template>
      </Card>
    </template>
  </div>
</template>
