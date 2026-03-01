<script setup lang="ts">
import { Icon } from '@iconify/vue'

definePageMeta({
  layout: 'panel',
  middleware: ['auth', 'bootstrap'],
})

const route = useRoute()
const urlCode = computed(() => route.params.urlCode as string)
const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()

const images = ref<any[]>([])
const totalRecords = ref(0)
const loading = ref(true)
const uploading = ref(false)
const galleryUploadInputRef = ref<HTMLInputElement | null>(null)
const page = ref(1)
const pageSize = ref(20)
const deleteDialogVisible = ref(false)
const imageToDelete = ref<any>(null)

async function fetchImages() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${urlCode.value}/images`, {
      params: { page: page.value, page_size: pageSize.value },
    })
    images.value = data.data || []
    totalRecords.value = data.total || 0
  } catch (error: any) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function uploadImage(event: any) {
  const file = event.target?.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('image', file)
    await apiFetch(`/${urlCode.value}/images`, {
      method: 'POST',
      body: formData,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imageUploaded'), life: 3000 })
    fetchImages()
  } catch (error: any) {
    handleError(error)
  } finally {
    uploading.value = false
  }
}

function confirmDelete(image: any) {
  imageToDelete.value = image
  deleteDialogVisible.value = true
}

async function deleteImage() {
  if (!imageToDelete.value) return
  try {
    await apiFetch(`/${urlCode.value}/images/${imageToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imageDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    fetchImages()
  } catch (error: any) {
    handleError(error)
  }
}

function formatSize(bytes: number) {
  if (!bytes) return '-'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function loadMore() {
  page.value++
  fetchImages()
}

onMounted(() => {
  fetchImages()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-surface-800 dark:text-surface-100">{{ $t('images.title') }}</h1>
        <p class="text-surface-500 mt-1">{{ $t('images.subtitle') }} ({{ totalRecords }} {{ $t('images.total') }})</p>
      </div>
      <div>
        <input ref="galleryUploadInputRef" type="file" accept="image/*" class="hidden" @change="uploadImage" />
        <Button
          :label="$t('common.upload')"
          icon="pi pi-upload"
          :loading="uploading"
          @click="galleryUploadInputRef?.click()"
        />
      </div>
    </div>

    <div v-if="loading && images.length === 0" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <div v-else-if="images.length === 0" class="text-center py-12 text-surface-500">
      <Icon icon="mdi:image-multiple" class="text-5xl mb-3" />
      <p class="text-lg">{{ $t('images.noImages') }}</p>
      <p class="text-sm mt-1">{{ $t('images.uploadToStart') }}</p>
    </div>

    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      <div
        v-for="img in images"
        :key="img.id"
        class="relative group rounded-lg overflow-hidden border border-surface-200 dark:border-surface-700"
      >
        <img :src="img.public_url" :alt="img.original_name" class="w-full h-40 object-cover" />
        <div class="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <Button
            icon="pi pi-trash"
            severity="danger"
            rounded
            size="small"
            @click="confirmDelete(img)"
          />
        </div>
        <div class="p-2 bg-surface-0 dark:bg-surface-900">
          <p class="text-xs text-surface-600 dark:text-surface-400 truncate">{{ img.original_name }}</p>
          <p class="text-xs text-surface-400">{{ formatSize(img.file_size) }}</p>
        </div>
      </div>
    </div>

    <div v-if="images.length < totalRecords" class="flex justify-center">
      <Button :label="$t('images.loadMore')" severity="secondary" :loading="loading" @click="loadMore" />
    </div>

    <Dialog v-model:visible="deleteDialogVisible" :header="$t('common.confirmDeletion')" :modal="true" :style="{ width: '400px' }">
      <p>{{ $t('images.confirmDelete') }}</p>
      <template #footer>
        <Button :label="$t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
        <Button :label="$t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteImage" />
      </template>
    </Dialog>
  </div>
</template>
