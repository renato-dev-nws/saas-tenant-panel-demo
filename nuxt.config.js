import Aura from '@primeuix/themes/aura';
import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
	app: {
		head: {
			title: "SaaS Platform",
			script: [
				{
					// Inline blocking script: applies dark class before any paint to avoid flicker
					innerHTML: `(function(){try{var t=localStorage.getItem('theme_mode')||'system';if(t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('p-dark');}}catch(e){}})();`,
					tagPriority: 'critical',
				}
			]
		},
		link: [{ rel: "icon", type: "image/x-icon", href: "/favicon.ico" }],
	},
	devtools: { enabled: false },
	ssr: false,
	css: [
		"@/assets/main.css"
	],
	modules: ["@primevue/nuxt-module", "@pinia/nuxt", "@nuxtjs/i18n"],
	i18n: {
		locales: [
			{ code: 'pt-BR', name: 'Português (Brasil)' },
			{ code: 'pt', name: 'Português' },
			{ code: 'en', name: 'English' },
			{ code: 'es', name: 'Español' },
		],
		defaultLocale: 'pt-BR',
		strategy: 'no_prefix',
		vueI18n: './i18n.config.ts',
		detectBrowserLanguage: false,
	},
	primevue: {
		options: {
			theme: {
				preset: Aura,
				options: {
					darkModeSelector: ".p-dark",
				}
			},
			ripple: true
		},
		autoImport: true
	},
	runtimeConfig: {
		public: {
			apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1',
			appName: process.env.NUXT_PUBLIC_APP_NAME || 'SaaS Platform',
			uploadsUrl: process.env.NUXT_PUBLIC_UPLOADS_URL || 'http://localhost:8080/uploads',
		}
	},
	typescript: {
		tsConfig: {
			compilerOptions: {
				baseUrl: '..'
			}
		}
	},
	vite: {
		plugins: [
			tailwindcss(),
		]
	},
	compatibilityDate: "2025-02-26"
});