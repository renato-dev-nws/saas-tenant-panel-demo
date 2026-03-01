export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook('app:mounted', () => {
    const i18n = nuxtApp.$i18n as any
    const saved = localStorage.getItem('app_locale')
    if (saved && ['pt-BR', 'pt', 'en', 'es'].includes(saved)) {
      i18n.locale.value = saved
    }
  })
})
