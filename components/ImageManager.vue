<script setup lang="ts">
import { Icon } from '@iconify/vue'

const props = defineProps<{
  entityType: 'products' | 'services'
  entityId: string
  urlCode: string
  isMultilang: boolean
  systemLocale: string
  canEdit: boolean
}>()

const { apiFetch } = useApi()
const toast = useToast()
const { handleError } = useApiError()
const { t } = useI18n()
const config = useRuntimeConfig()
const { token } = useAuth()

const images = ref<any[]>([])
const loading = ref(true)
const selectedFiles = ref<File[]>([])
const previews = ref<string[]>([])
const uploading = ref(false)
const showUploadZone = ref(false)
const editingImageId = ref<string | null>(null)
const editTitle = ref('')
const editTranslations = ref<Record<string, string>>({})
const savingTitle = ref(false)
const deleteDialogVisible = ref(false)
const imageToDelete = ref<any>(null)
const isDragging = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const lightboxVisible = ref(false)
const lightboxImage = ref<any>(null)
const processingIds = ref<Set<string>>(new Set())
const activeEventSources: EventSource[] = []

async function fetchImages() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${props.urlCode}/${props.entityType}/${props.entityId}/images`)
    images.value = Array.isArray(data) ? data : (data.images || data.data || [])
  } catch {
    images.value = []
  } finally {
    loading.value = false
  }
}

function getThumbUrl(image: any): string {
  return image.small_url || image.thumb_url || image.medium_url || image.original_url || ''
}

function openLightbox(image: any) {
  lightboxImage.value = image
  lightboxVisible.value = true
}

function onDragEnter(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function onDragLeave(e: DragEvent) {
  e.preventDefault()
  isDragging.value = false
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  isDragging.value = false
  if (!e.dataTransfer?.files) return
  addFiles(Array.from(e.dataTransfer.files))
}

function onFilesSelected(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files) return
  addFiles(Array.from(input.files))
  input.value = ''
}

function addFiles(files: File[]) {
  const imageFiles = files.filter(f => f.type.startsWith('image/'))
  const remaining = 10 - selectedFiles.value.length
  if (remaining <= 0) {
    toast.add({ severity: 'warn', summary: t('common.warning'), detail: t('images.maxImages'), life: 3000 })
    return
  }
  for (const file of imageFiles.slice(0, remaining)) {
    selectedFiles.value.push(file)
    const reader = new FileReader()
    reader.onload = (ev) => previews.value.push(ev.target?.result as string)
    reader.readAsDataURL(file)
  }
}

function removePreview(index: number) {
  selectedFiles.value.splice(index, 1)
  previews.value.splice(index, 1)
}

function clearUpload() {
  selectedFiles.value = []
  previews.value = []
  showUploadZone.value = false
}

async function uploadImages() {
  if (!selectedFiles.value.length) return
  uploading.value = true
  try {
    const formData = new FormData()
    for (const file of selectedFiles.value) {
      formData.append('images', file)
    }
    const response = await apiFetch<{ images: { image_id: string; public_url: string }[] }>(
      `/${props.urlCode}/${props.entityType}/${props.entityId}/images`,
      { method: 'POST', body: formData }
    )
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imagesUploaded'), life: 3000 })
    clearUpload()
    // Insere placeholders na lista — sem carregar URL (imagem ainda não processada)
    const uploadedImages = response?.images ?? []
    for (const img of uploadedImages) {
      processingIds.value = new Set([...processingIds.value, img.image_id])
      images.value.push({ id: img.image_id, _placeholder: true })
      watchImageProcessing(img.image_id)
    }
  } catch (error: any) {
    handleError(error)
  } finally {
    uploading.value = false
  }
}

function watchImageProcessing(imageId: string) {
  const url = `${config.public.apiBaseUrl}/${props.urlCode}/images/${imageId}/events?token=${token.value}`
  const es = new EventSource(url)
  activeEventSources.push(es)

  es.addEventListener('completed', () => {
    processingIds.value = new Set([...processingIds.value].filter(id => id !== imageId))
    fetchImages()
    es.close()
  })

  es.addEventListener('timeout', () => {
    processingIds.value = new Set([...processingIds.value].filter(id => id !== imageId))
    es.close()
  })

  es.addEventListener('error', () => {
    processingIds.value = new Set([...processingIds.value].filter(id => id !== imageId))
    es.close()
  })

  // Segurança: encerra após 95s independente do status
  setTimeout(() => {
    processingIds.value = new Set([...processingIds.value].filter(id => id !== imageId))
    es.close()
  }, 95_000)
}

function startEditTitle(image: any) {
  editingImageId.value = image.id
  editTitle.value = image.title || ''
  editTranslations.value = image.translations?.title ? { ...image.translations.title } : {}
}

function cancelEditTitle() {
  editingImageId.value = null
  editTitle.value = ''
  editTranslations.value = {}
}

async function saveTitle(imageId: string) {
  savingTitle.value = true
  try {
    const body: any = { title: editTitle.value }
    if (props.isMultilang) {
      body.translations = {
        title: { ...editTranslations.value, [props.systemLocale]: editTitle.value },
      }
    }
    await apiFetch(`/${props.urlCode}/images/${imageId}`, { method: 'PUT', body })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.titleUpdated'), life: 3000 })
    cancelEditTitle()
    fetchImages()
  } catch (error: any) {
    handleError(error)
  } finally {
    savingTitle.value = false
  }
}

function confirmDeleteImage(image: any) {
  imageToDelete.value = image
  deleteDialogVisible.value = true
}

async function deleteImage() {
  if (!imageToDelete.value) return
  try {
    await apiFetch(`/${props.urlCode}/images/${imageToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imageDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    imageToDelete.value = null
    fetchImages()
  } catch (error: any) {
    handleError(error)
  }
}

onMounted(() => {
  fetchImages()
})

onUnmounted(() => {
  for (const es of activeEventSources) {
    es.close()
  }
})
</script>

<template>
  <Card>
    <template #title>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Icon icon="mdi:image-multiple" class="text-xl" />
          <span>{{ t('images.imagesSection') }}</span>
          <span v-if="images.length" class="text-sm font-normal text-surface-400">({{ images.length }})</span>
        </div>
        <Button
          v-if="canEdit && !showUploadZone"
          :label="t('images.uploadImages')"
          icon="pi pi-upload"
          size="small"
          severity="secondary"
          @click="showUploadZone = true"
        />
      </div>
    </template>
    <template #content>
      <div class="flex flex-col gap-4">

        <!-- Upload zone -->
        <div v-if="canEdit && showUploadZone">
          <div
            @dragenter="onDragEnter"
            @dragover.prevent
            @dragleave="onDragLeave"
            @drop="onDrop"
            class="border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer"
            :class="isDragging
              ? 'border-primary bg-primary/5'
              : 'border-surface-300 dark:border-surface-600 hover:border-primary/50'"
            @click="fileInputRef?.click()"
          >
            <Icon icon="mdi:cloud-upload-outline" class="text-4xl text-surface-400 mb-2" />
            <p class="text-surface-600 dark:text-surface-300 text-sm">{{ t('images.dragDrop') }}</p>
            <p class="text-xs text-primary mt-1">{{ t('images.orClick') }}</p>
            <p class="text-xs text-surface-400 mt-1">{{ t('images.maxImages') }}</p>
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              multiple
              class="hidden"
              @change="onFilesSelected"
              @click.stop
            />
          </div>

          <div v-if="previews.length" class="mt-3">
            <div class="grid grid-cols-4 gap-2 mb-3">
              <div v-for="(preview, i) in previews" :key="i" class="relative group">
                <img :src="preview" class="w-full h-16 object-cover rounded-lg" alt="" />
                <button
                  type="button"
                  @click="removePreview(i)"
                  class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity leading-none"
                >Ã—</button>
              </div>
            </div>
            <div class="flex gap-2">
              <Button :label="t('images.uploadImages')" icon="pi pi-upload" :loading="uploading" size="small" @click="uploadImages" />
              <Button :label="t('common.cancel')" severity="secondary" size="small" @click="clearUpload" />
            </div>
          </div>

          <div v-else class="flex justify-end mt-2">
            <Button :label="t('common.cancel')" severity="secondary" text size="small" @click="clearUpload" />
          </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="flex justify-center py-8">
          <ProgressSpinner style="width:32px;height:32px" />
        </div>

        <template v-else>
          <!-- Images grid -->
          <div v-if="images.length" class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div
              v-for="image in images"
              :key="image.id"
              class="border border-surface-200 dark:border-surface-700 rounded-lg overflow-hidden bg-surface-50 dark:bg-surface-800"
            >
              <!-- Thumbnail -->
              <div class="relative group" :class="processingIds.has(image.id) ? '' : 'cursor-zoom-in'" @click="!processingIds.has(image.id) && openLightbox(image)">
                <!-- Placeholder enquanto processa -->
                <div
                  v-if="processingIds.has(image.id)"
                  class="w-full h-28 bg-surface-200 dark:bg-surface-700 flex flex-col items-center justify-center gap-1"
                >
                  <ProgressSpinner style="width:24px;height:24px" />
                  <span class="text-xs text-surface-500">{{ t('images.processing') }}</span>
                </div>
                <!-- Imagem disponível -->
                <template v-else>
                  <img :src="getThumbUrl(image)" class="w-full h-28 object-cover" :alt="image.title || ''" />
                  <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <Icon icon="mdi:magnify-plus-outline" class="text-white text-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </template>
              </div>

              <!-- Title + actions -->
              <div v-if="!processingIds.has(image.id)" class="p-2">
                <div v-if="editingImageId !== image.id">
                  <p class="text-xs text-surface-500 truncate mb-1">
                    {{ image.title || t('images.noTitle') }}
                  </p>
                  <div v-if="canEdit" class="flex gap-1">
                    <Button icon="pi pi-pencil" text rounded size="small" severity="secondary" @click="startEditTitle(image)" />
                    <Button icon="pi pi-trash" text rounded size="small" severity="danger" @click="confirmDeleteImage(image)" />
                  </div>
                </div>
                <div v-else class="flex flex-col gap-2">
                  <TranslatableField
                    v-model="editTitle"
                    v-model:translations="editTranslations"
                    field="title"
                    :label="t('images.imageTitle')"
                    :is-multilang="isMultilang"
                    :system-locale="systemLocale"
                    type="input"
                  />
                  <div class="flex gap-1">
                    <Button icon="pi pi-check" size="small" :loading="savingTitle" @click="saveTitle(image.id)" />
                    <Button icon="pi pi-times" size="small" severity="secondary" @click="cancelEditTitle" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="!showUploadZone" class="text-center py-8 text-surface-400">
            <Icon icon="mdi:image-off-outline" class="text-4xl mb-2" />
            <p class="text-sm">{{ t('images.noImagesYet') }}</p>
          </div>
        </template>

      </div>
    </template>
  </Card>

  <!-- Lightbox -->
  <Dialog
    v-model:visible="lightboxVisible"
    :modal="true"
    :dismissable-mask="true"
    :show-header="false"
    :pt="{ content: { class: 'p-0 rounded-xl overflow-hidden' } }"
    @hide="lightboxImage = null"
  >
    <div class="relative">
      <img
        v-if="lightboxImage"
        :src="lightboxImage.original_url || lightboxImage.medium_url || getThumbUrl(lightboxImage)"
        class="max-w-[85vw] max-h-[85vh] object-contain block"
        :alt="lightboxImage?.title || ''"
      />
      <button
        @click="lightboxVisible = false"
        class="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors"
      >
        <Icon icon="mdi:close" />
      </button>
      <div v-if="lightboxImage?.title" class="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-sm px-4 py-2">
        {{ lightboxImage.title }}
      </div>
    </div>
  </Dialog>

  <!-- Delete dialog -->
  <Dialog
    v-model:visible="deleteDialogVisible"
    :header="t('common.confirmDeletion')"
    :modal="true"
    :style="{ width: '380px' }"
  >
    <p>{{ t('images.confirmDelete') }}</p>
    <template #footer>
      <Button :label="t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
      <Button :label="t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteImage" />
    </template>
  </Dialog>
</template>
