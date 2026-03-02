import ptBR from '../i18n/locales/pt-BR.json'
import pt from '../i18n/locales/pt.json'
import en from '../i18n/locales/en.json'
import es from '../i18n/locales/es.json'

export default defineNuxtPlugin((nuxtApp) => {
  const i18n = nuxtApp.$i18n as any
  i18n.setLocaleMessage('pt-BR', ptBR)
  i18n.setLocaleMessage('pt', pt)
  i18n.setLocaleMessage('en', en)
  i18n.setLocaleMessage('es', es)
})
