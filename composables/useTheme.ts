type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme_mode'

export const useTheme = () => {
  // useState keeps the same ref across all components (SSR-safe shared state)
  const mode = useState<ThemeMode>('theme_mode', () => {
    if (import.meta.client) {
      return (localStorage.getItem(STORAGE_KEY) as ThemeMode) || 'system'
    }
    return 'system'
  })

  const applyTheme = () => {
    if (import.meta.server) return
    const isDark =
      mode.value === 'dark' ||
      (mode.value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('p-dark', isDark)
  }

  const setMode = (newMode: ThemeMode) => {
    mode.value = newMode
    if (import.meta.client) {
      localStorage.setItem(STORAGE_KEY, newMode)
    }
    applyTheme()
  }

  // Listen for OS-level dark/light changes when mode is 'system'
  if (import.meta.client) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = () => {
      if (mode.value === 'system') applyTheme()
    }
    mq.addEventListener('change', onSystemChange)
  }

  return { mode, applyTheme, setMode }
}
