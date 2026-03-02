<script setup lang="ts">
import { Icon } from '@iconify/vue'

const props = withDefaults(defineProps<{
  modelValue: string
  translations?: Record<string, string>
  field: string
  label: string
  isMultilang: boolean
  systemLocale: string
  type?: 'input' | 'textarea'
  placeholder?: string
  disabled?: boolean
  required?: boolean
}>(), {
  type: 'input',
  placeholder: '',
  disabled: false,
  required: false,
  translations: () => ({}),
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:translations': [value: Record<string, string>]
}>()

const allLocales = [
  { code: 'pt-BR', icon: 'circle-flags:br', shortName: 'BR' },
  { code: 'pt', icon: 'circle-flags:pt', shortName: 'PT' },
  { code: 'en', icon: 'circle-flags:gb', shortName: 'EN' },
  { code: 'es', icon: 'circle-flags:es', shortName: 'ES' },
]

const fieldLabels: Record<string, Record<string, string>> = {
  name: { 'pt-BR': 'Nome', pt: 'Nome', en: 'Name', es: 'Nombre' },
  description: { 'pt-BR': 'Descrição', pt: 'Descrição', en: 'Description', es: 'Descripción' },
  title: { 'pt-BR': 'Título', pt: 'Título', en: 'Title', es: 'Título' },
}

const sortedLocales = computed(() => {
  const sys = allLocales.find(l => l.code === props.systemLocale)
  const rest = allLocales.filter(l => l.code !== props.systemLocale)
  return sys ? [sys, ...rest] : [...allLocales]
})

const activeLocale = ref(props.systemLocale)

watch(() => props.systemLocale, (val) => {
  activeLocale.value = val
})

const displayLabel = computed(() => {
  if (!props.isMultilang) return props.label
  return fieldLabels[props.field]?.[activeLocale.value] || props.label
})

const showRequired = computed(() => {
  if (!props.required) return false
  if (!props.isMultilang) return true
  return activeLocale.value === props.systemLocale
})

const effectivePlaceholder = computed(() => {
  if (!props.isMultilang) return props.placeholder
  if (activeLocale.value === props.systemLocale) return props.placeholder
  return ''
})

const currentValue = computed({
  get() {
    if (activeLocale.value === props.systemLocale) {
      return props.modelValue
    }
    return props.translations?.[activeLocale.value] || ''
  },
  set(val: string) {
    if (activeLocale.value === props.systemLocale) {
      emit('update:modelValue', val)
    } else {
      const updated = { ...(props.translations || {}) }
      updated[activeLocale.value] = val
      emit('update:translations', updated)
    }
  }
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="isMultilang" class="flex items-center gap-1">
      <button
        v-for="loc in sortedLocales"
        :key="loc.code"
        type="button"
        @click="activeLocale = loc.code"
        class="flex items-center justify-center w-8 h-8 rounded-md border transition-all"
        :class="activeLocale === loc.code
          ? 'border-primary bg-primary/10 shadow-sm'
          : 'border-surface-300 dark:border-surface-600 hover:border-primary/50 opacity-60 hover:opacity-100'"
        :title="loc.shortName"
      >
        <Icon :icon="loc.icon" class="w-5 h-5" />
      </button>
    </div>
    <label class="text-sm font-medium text-surface-700 dark:text-surface-200">
      {{ displayLabel }}<span v-if="showRequired"> *</span>
    </label>
    <InputText
      v-if="type !== 'textarea'"
      v-model="currentValue"
      :placeholder="effectivePlaceholder"
      class="w-full"
      :disabled="disabled"
    />
    <Textarea
      v-else
      v-model="currentValue"
      :placeholder="effectivePlaceholder"
      rows="4"
      class="w-full"
      :disabled="disabled"
    />
  </div>
</template>
