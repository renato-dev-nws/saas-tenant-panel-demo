export const useApiError = () => {
  const toast = useToast()

  const handleError = (error: any) => {
    const data = error?.data || error?.response?._data

    let tError = 'Erro'
    let tValidation = 'Validação'
    let tUnexpected = 'Ocorreu um erro inesperado'
    try {
      const { t } = useI18n()
      tError = t('common.error')
      tValidation = t('common.validation')
      tUnexpected = t('common.unexpectedError')
    } catch {}

    if (typeof data?.error === 'string') {
      toast.add({ severity: 'error', summary: tError, detail: data.error, life: 5000 })
    } else if (typeof data?.error === 'object') {
      const firstError = Object.values(data.error)[0]
      toast.add({ severity: 'error', summary: tValidation, detail: firstError as string, life: 5000 })
    } else {
      toast.add({ severity: 'error', summary: tError, detail: tUnexpected, life: 5000 })
    }

    return data?.error
  }

  return { handleError }
}
