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
const runtimeConfig = useRuntimeConfig()

const images = ref<any[]>([])
const loading = ref(true)
const selectedFiles = ref<File[]>([])
const previews = ref<string[]>([])
const uploading = ref(false)
const editingImageId = ref<string | null>(null)
const editTitle = ref('')
const editTranslations = ref<Record<string, string>>({})
const savingTitle = ref(false)
const deleteDialogVisible = ref(false)
const imageToDelete = ref<any>(null)
const isDragging = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

async function fetchImages() {
  loading.value = true
  try {
    const data = await apiFetch<any>(`/${props.urlCode}/${props.entityType}/${props.entityId}/images`)
    images.value = Array.isArray(data) ? data : (data.data || [])
  } catch (error: any) {
    images.value = []
  } finally {
    loading.value = false
  }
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
  const toAdd = imageFiles.slice(0, remaining)
  for (const file of toAdd) {
    selectedFiles.value.push(file)
    const reader = new FileReader()
    reader.onload = (ev) => {
      previews.value.push(ev.target?.result as string)
    }
    reader.readAsDataURL(file)
  }
}

function removePreview(index: number) {
  selectedFiles.value.splice(index, 1)
  previews.value.splice(index, 1)
}

function clearPreviews() {
  selectedFiles.value = []
  previews.value = []
}

async function uploadImages() {
  if (!selectedFiles.value.length) return
  uploading.value = true
  try {
    const formData = new FormData()
    for (const file of selectedFiles.value) {
      formData.append('images', file)
    }
    await apiFetch(`/${props.urlCode}/${props.entityType}/${props.entityId}/images`, {
      method: 'POST',
      body: formData,
    })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imagesUploaded'), life: 3000 })
    clearPreviews()
    fetchImages()
  } catch (error: any) {
    handleError(error)
  } finally {
    uploading.value = false
  }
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
        title: {
          ...editTranslations.value,
          [props.systemLocale]: editTitle.value,
        }
      }
    }
    await apiFetch(`/images/${imageId}`, { method: 'PUT', body })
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
    await apiFetch(`/images/${imageToDelete.value.id}`, { method: 'DELETE' })
    toast.add({ severity: 'success', summary: t('common.success'), detail: t('images.imageDeleted'), life: 3000 })
    deleteDialogVisible.value = false
    imageToDelete.value = null
    fetchImages()
  } catch (error: any) {
    handleError(error)
  }
}

function getImageUrl(image: any) {
  if (image.url?.startsWith('http')) return image.url
  const uploadsUrl = runtimeConfig.public.uploadsUrl
  return `${uploadsUrl}/${image.url}`
}

onMounted(() => {
  fetchImages()
})
</script>

<template>
  <Card>
    <template #title>
      <div class="flex items-center gap-2">
        <Icon icon="mdi:image-multiple" class="text-xl" />
        <span>{{ t('images.imagesSection') }}</span>
      </div>
    </template>
    <template #content>
      <div class="flex flex-col gap-6">
        <!-- Loading -->
        <div v-if="loading" class="flex justify-center py-8">
          <ProgressSpinner />
        </div>

        <template v-else>
          <!-- Existing images grid -->
          <div v-if="images.length" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div
              v-for="image in images"
              :key="image.id"
              class="border border-surface-200 dark:border-surface-700 rounded-lg overflow-hidden bg-surface-50 dark:bg-surface-800"
            >
              <img :src="getImageUrl(image)" class="w-full h-36 object-cover" alt="" />
              <div class="p-3">
                <!-- View title -->
                <div v-if="editingImageId !== image.id">
                  <p class="text-sm font-medium text-surface-700 dark:text-surface-200 truncate">
                    {{ image.title || t('images.noTitle') }}
                  </p>
                  <div v-if="canEdit" class="flex gap-1 mt-2">
                    <Button
                      icon="pi pi-pencil"
                      text
                      rounded
                      size="small"
                      severity="secondary"
                      @click="startEditTitle(image)"
                    />
                    <Button
                      icon="pi pi-trash"
                      text
                      rounded
                      size="small"
                      severity="danger"
                      @click="confirmDeleteImage(image)"
                    />
                  </div>
                </div>
                <!-- Edit title -->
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
                    <Button
                      icon="pi pi-check"
                      size="small"
                      :loading="savingTitle"
                      @click="saveTitle(image.id)"
                    />
                    <Button
                      icon="pi pi-times"
                      size="small"
                      severity="secondary"
                      @click="cancelEditTitle"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="text-center py-6 text-surface-400">
            <Icon icon="mdi:image-off-outline" class="text-4xl mb-2" />
            <p>{{ t('images.noImagesYet') }}</p>
          </div>

          <!-- Upload section -->
          <div v-if="canEdit">
            <div
              @dragenter="onDragEnter"
              @dragover.prevent
              @dragleave="onDragLeave"
              @drop="onDrop"
              class="border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer"
              :class="isDragging
                ? 'border-primary bg-primary/5'
                : 'border-surface-300 dark:border-surface-600 hover:border-primary/50'"
              @click="fileInputRef?.click()"
            >
              <Icon icon="mdi:cloud-upload-outline" class="text-4xl text-surface-400 mb-2" />
              <p class="text-surface-600 dark:text-surface-300">{{ t('images.dragDrop') }}</p>
              <p class="text-sm text-primary mt-1">{{ t('images.orClick') }}</p>
              <p class="text-xs text-surface-400 mt-2">{{ t('images.maxImages') }}</p>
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

            <!-- Previews -->
            <div v-if="previews.length" class="mt-4">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm text-surface-600 dark:text-surface-300">
                  {{ previews.length }} {{ previews.length === 1 ? t('images.imageSelected') : t('images.imagesSelected') }}
                </span>
                <Button
                  :label="t('common.cancel')"
                  text
                  size="small"
                  severity="secondary"
                  @click="clearPreviews"
                />
              </div>
              <div class="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                <div v-for="(preview, i) in previews" :key="i" class="relative group">
                  <img :src="preview" class="w-full h-20 object-cover rounded-lg" alt="" />
                  <button
                    type="button"
                    @click.stop="removePreview(i)"
                    class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              </div>
              <Button
                class="mt-3"
                :label="t('images.uploadImages')"
                icon="pi pi-upload"
                :loading="uploading"
                @click="uploadImages"
              />
            </div>
          </div>
        </template>
      </div>
    </template>
  </Card>

  <!-- Delete dialog -->
  <Dialog
    v-model:visible="deleteDialogVisible"
    :header="t('common.confirmDeletion')"
    :modal="true"
    :style="{ width: '400px' }"
  >
    <p>{{ t('images.confirmDelete') }}</p>
    <template #footer>
      <Button :label="t('common.cancel')" severity="secondary" @click="deleteDialogVisible = false" />
      <Button :label="t('common.delete')" severity="danger" icon="pi pi-trash" @click="deleteImage" />
    </template>
  </Dialog>
</template>
