export const useApiError = () => {
  const toast = useToast()

  const handleError = (error: any) => {
    const data = error?.data || error?.response?._data

    if (typeof data?.error === 'string') {
      toast.add({ severity: 'error', summary: 'Erro', detail: data.error, life: 5000 })
    } else if (typeof data?.error === 'object') {
      const firstError = Object.values(data.error)[0]
      toast.add({ severity: 'error', summary: 'Validação', detail: firstError as string, life: 5000 })
    } else {
      toast.add({ severity: 'error', summary: 'Erro', detail: 'Ocorreu um erro inesperado', life: 5000 })
    }

    return data?.error
  }

  return { handleError }
}
