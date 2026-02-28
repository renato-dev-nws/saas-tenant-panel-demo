# FRONTEND_SPEC.md — Especificação do Frontend SaaS Multi-Tenant

> **Documento de referência para o Copilot do projeto frontend.**
> Stack: **NuxtJS 3** + **PrimeVue 4 (Aura theme)** + **Tailwind CSS** + **Pinia** + **Iconify**
> API Backend: Tenant API — `BASE_URL/api/v1`

---

## Sumário

1. [Visão Geral da Arquitetura](#1-visão-geral-da-arquitetura)
2. [Configuração do Projeto](#2-configuração-do-projeto)
3. [Autenticação e Tokens JWT](#3-autenticação-e-tokens-jwt)
4. [Páginas Públicas](#4-páginas-públicas)
5. [Fluxo de Login e Seleção de Tenant](#5-fluxo-de-login-e-seleção-de-tenant)
6. [Bootstrap do Painel](#6-bootstrap-do-painel)
7. [Layout do Painel](#7-layout-do-painel)
8. [Sistema de Permissões e Features](#8-sistema-de-permissões-e-features)
9. [Estrutura de Rotas](#9-estrutura-de-rotas)
10. [Stores Pinia](#10-stores-pinia)
11. [Páginas do Painel (CRUD)](#11-páginas-do-painel-crud)
12. [Referência Completa da API](#12-referência-completa-da-api)
13. [Design System e Componentes](#13-design-system-e-componentes)
14. [Responsividade Mobile](#14-responsividade-mobile)
15. [Tratamento de Erros](#15-tratamento-de-erros)
16. [Checklist de Implementação](#16-checklist-de-implementação)

---

## 1. Visão Geral da Arquitetura

O sistema é um SaaS multi-tenant com banco de dados único. Cada tenant possui um `url_code` (11 caracteres, ex: `HRP1ZYERFVA`) que é usado nas rotas do painel. Um **usuário pode pertencer a mais de um tenant** e será logado pelo `last_tenant_url_code`.

### Conceitos-chave

| Conceito | Descrição |
|---|---|
| **Tenant** | Organização/conta no SaaS. Pode ser individual ou empresa (`is_company`). |
| **url_code** | Identificador único de 11 chars usado nas URLs do painel. |
| **Owner** | Criador do tenant. Tem todas as permissões. |
| **Member** | Usuário convidado ao tenant com role específica. |
| **Feature** | Funcionalidade habilitada pelo plano (ex: `products`, `services`). |
| **Permission** | Permissão granular associada a roles (ex: `prod_c`, `prod_u`, `prod_d`). |
| **Plan** | Plano de assinatura (`individual` ou `business`). |
| **Bootstrap** | Endpoint que retorna todos os dados necessários para inicializar o frontend. |

---

## 2. Configuração do Projeto

### Variáveis de Ambiente (`.env`)

```env
NUXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
NUXT_PUBLIC_APP_NAME=SaaS Platform
NUXT_PUBLIC_UPLOADS_URL=http://localhost:8080/uploads
```

### Dependências Necessárias

```json
{
  "primevue": "^4.x",
  "tailwindcss": "^3.x",
  "@pinia/nuxt": "latest",
  "@iconify/vue": "latest",
  "primevue/themes/aura": "included"
}
```

### Tema PrimeVue

O backend retorna o tema preferido no bootstrap (`layout_settings.theme`). Os temas suportados são: `Aura` e `Lara`. Usar Aura como padrão.

---

## 3. Autenticação e Tokens JWT

### Estrutura do Token JWT

O token JWT do backoffice contém:

```json
{
  "user_id": "uuid",
  "tenant_id": "uuid",
  "exp": 1234567890,
  "iat": 1234567890,
  "sub": "user:uuid"
}
```

O token é **escopado por tenant**. Ao trocar de tenant, um novo token é gerado.

### Gerenciamento do Token

- Armazenar o token em um **cookie httpOnly** ou `useCookie()` do Nuxt para SSR.
- Enviar em todas as requisições autenticadas: `Authorization: Bearer {token}`.
- Ao receber status `401`, redirecionar para `/login`.
- Ao fazer logout, chamar `POST /auth/logout` que invalida o token no Redis.

### Composable `useAuth`

```typescript
// composables/useAuth.ts
export const useAuth = () => {
  const token = useCookie('auth_token')
  const isAuthenticated = computed(() => !!token.value)

  const setToken = (newToken: string) => {
    token.value = newToken
  }

  const clearToken = () => {
    token.value = null
  }

  return { token, isAuthenticated, setToken, clearToken }
}
```

### Composable `useApi` (Fetch wrapper)

```typescript
// composables/useApi.ts
export const useApi = () => {
  const config = useRuntimeConfig()
  const { token } = useAuth()

  const apiFetch = $fetch.create({
    baseURL: config.public.apiBaseUrl,
    headers: computed(() => ({
      Authorization: token.value ? `Bearer ${token.value}` : '',
    })),
    onResponseError({ response }) {
      if (response.status === 401) {
        navigateTo('/login')
      }
    },
  })

  return { apiFetch }
}
```

---

## 4. Páginas Públicas

### 4.1 Página de Registro — `/register`

**Rota Nuxt:** `pages/register.vue`
**Layout:** `layouts/auth.vue` (layout simples sem sidebar)

#### Fluxo:

1. Ao montar a página, chamar `GET /plans` para carregar os planos disponíveis.
2. Exibir toggle/tabs **Individual** vs **Empresa** no topo.
3. Filtrar planos pelo `plan_type`:
   - `"individual"` → planos individuais
   - `"business"` → planos empresariais
4. Mostrar cards de planos com nome, descrição, preço, max_users, is_multilang e features.
5. Ao selecionar um plano, exibir o formulário de registro.

#### Campos do Formulário

| Campo | Tipo | Obrigatório | Condição |
|---|---|---|---|
| `name` | text | Sim | Sempre |
| `email` | email | Sim | Sempre |
| `password` | password | Sim | min 6 chars |
| `subdomain` | text | Sim | Slug do tenant (lowercase, sem espaços) |
| `is_company` | hidden/auto | — | Definido pela aba selecionada |
| `company_name` | text | Sim* | *Apenas quando `is_company = true` |
| `plan_id` | hidden | Sim | UUID do plano selecionado |
| `billing_cycle` | select | Sim | `monthly`, `quarterly`, `semiannual`, `annual` |
| `promo_code` | text | Não | Código promocional (opcional) |

#### Endpoint: `POST /subscription`

**Request:**
```json
{
  "name": "João Silva",
  "email": "joao@empresa.com",
  "password": "secret123",
  "is_company": true,
  "company_name": "Empresa XPTO",
  "plan_id": "20000000-0000-0000-0000-000000000003",
  "billing_cycle": "monthly",
  "promo_code": "LAUNCH50",
  "subdomain": "empresaxpto"
}
```

**Response (201):**
```json
{
  "tenant_id": "uuid",
  "user_id": "uuid",
  "url_code": "HRP1ZYERFVA",
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### Após registro bem-sucedido:

1. Salvar o `token` no cookie.
2. Salvar o `url_code` no estado.
3. Redirecionar para `/panel/{url_code}/dashboard`.
4. Mostrar toast informando que email de verificação foi enviado.

#### Endpoint de Planos: `GET /plans`

**Response (200):**
```json
[
  {
    "id": "uuid",
    "name": "Business 5",
    "description": "Plano empresarial 5 usuários",
    "plan_type": "business",
    "price": 99.90,
    "max_users": 5,
    "is_multilang": false,
    "features": ["products", "services"]
  }
]
```

#### UI do Registro

```
┌────────────────────────────────────────────────┐
│              Criar sua Conta                    │
│                                                 │
│   [Individual]  [Empresa]    ← Tabs/Toggle      │
│                                                 │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│   │ Plano A  │ │ Plano B  │ │ Plano C  │ Cards │
│   │ R$29,90  │ │ R$99,90  │ │ R$199,90 │       │
│   │ 1 user   │ │ 5 users  │ │ 10 users │       │
│   │[Selecionar]│[Selecionar]│[Selecionar]│      │
│   └──────────┘ └──────────┘ └──────────┘       │
│                                                 │
│   ── Formulário (quando plano selecionado) ──   │
│   Nome: [_______________]                       │
│   Email: [______________]                       │
│   Senha: [______________]                       │
│   Subdomínio: [_________]                       │
│   Nome da Empresa: [____] ← só se Empresa       │
│   Ciclo: [Monthly ▼]                            │
│   Código Promo: [_______]                        │
│   [Criar Conta]                                 │
│                                                 │
│   Já tem conta? [Faça login]                    │
└────────────────────────────────────────────────┘
```

---

### 4.2 Página de Login — `/login`

**Rota Nuxt:** `pages/login.vue`
**Layout:** `layouts/auth.vue`

#### Campos

| Campo | Tipo | Obrigatório |
|---|---|---|
| `email` | email | Sim |
| `password` | password | Sim |

#### Endpoint: `POST /auth/login`

**Request:**
```json
{
  "email": "joao@empresa.com",
  "password": "secret123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "name": "João Silva",
  "email": "joao@empresa.com",
  "current_tenant_code": "HRP1ZYERFVA",
  "tenants": [
    { "id": "uuid", "url_code": "HRP1ZYERFVA", "name": "Empresa XPTO", "is_owner": true },
    { "id": "uuid", "url_code": "ABC12345678", "name": "Outra Empresa", "is_owner": false }
  ]
}
```

#### Lógica pós-login:

1. Salvar o `token`.
2. Salvar `current_tenant_code` e `tenants` no store.
3. Se o usuário pertence a **apenas um tenant**, redirecionar para `/panel/{current_tenant_code}/dashboard`.
4. Se pertencer a **mais de um tenant**, exibir modal/página de seleção de tenant antes de redirecionar.
5. O `current_tenant_code` é baseado no `last_tenant_url_code` do usuário no banco de dados.

#### Troca de Tenant (quando multi-tenant)

Endpoint: `POST /auth/switch/{url_code}`

**Response (200):**
```json
{
  "token": "novo_token_jwt",
  "tenant_id": "uuid",
  "url_code": "ABC12345678"
}
```

Ao trocar de tenant:
1. Chamar o endpoint switch.
2. Substituir o token armazenado pelo novo.
3. Redirecionar para `/panel/{novo_url_code}/dashboard`.
4. O bootstrap será recarregado automaticamente pelo middleware da rota.

---

### 4.3 Verificação de Email — `/verify-email`

**Rota Nuxt:** `pages/verify-email.vue`
**Layout:** `layouts/auth.vue`

Ao acessar `GET /auth/verify-email?token={token}`:
- Sucesso: exibir mensagem "Email verificado com sucesso!" com link para login.
- Erro: exibir mensagem "Token inválido ou expirado."

Endpoint autenticado para reenvio: `POST /auth/resend-verification`

---

## 5. Fluxo de Login e Seleção de Tenant

```
┌───────────┐    POST /auth/login     ┌─────────────────────┐
│   Login   │ ──────────────────────► │ Recebe token +       │
│  /login   │                         │ tenants[]            │
└───────────┘                         └─────────┬───────────┘
                                                │
                                    ┌───────────┴───────────┐
                                    │ tenants.length === 1? │
                                    └───────────┬───────────┘
                                       Sim │          │ Não
                                           ▼          ▼
                              ┌──────────────┐  ┌─────────────────┐
                              │ Redirecionar │  │ Mostrar seleção │
                              │ /panel/{code}│  │ de tenant       │
                              │ /dashboard   │  └────────┬────────┘
                              └──────────────┘           │
                                                POST /auth/switch/{url_code}
                                                         │
                                                         ▼
                                              ┌─────────────────┐
                                              │ Novo token       │
                                              │ Redirecionar     │
                                              │ /panel/{code}    │
                                              │ /dashboard       │
                                              └─────────────────┘
```

---

## 6. Bootstrap do Painel

### Middleware de Rota (`middleware/bootstrap.ts`)

Toda rota sob `/panel/:url_code/**` deve executar um middleware que:

1. Verifica se o usuário está autenticado (tem token).
2. Extrai o `url_code` da rota.
3. Chama `GET /api/v1/{url_code}/bootstrap` (server-side com `useAsyncData`).
4. Armazena os dados no store `useBootstrapStore`.
5. Se falhar (401/403/404), redireciona para `/login`.

### Endpoint: `GET /{url_code}/bootstrap`

**Headers:** `Authorization: Bearer {token}`

**Response (200):**
```json
{
  "tenant": {
    "id": "uuid",
    "name": "Empresa XPTO",
    "url_code": "HRP1ZYERFVA",
    "subdomain": "empresaxpto",
    "is_company": true,
    "company_name": "Empresa XPTO",
    "custom_domain": null,
    "status": "active"
  },
  "features": ["products", "services"],
  "permissions": ["prod_c", "prod_r", "prod_u", "prod_d", "serv_c", "serv_r", "serv_u", "serv_d", "user_m", "setg_m"],
  "is_owner": true,
  "plan": {
    "name": "Business 5",
    "max_users": 5,
    "is_multilang": false
  },
  "layout_settings": {
    "primary_color": "#4F46E5",
    "secondary_color": "#10B981",
    "logo": "https://example.com/uploads/logos/logo.png",
    "theme": "Aura"
  }
}
```

### Uso dos dados do Bootstrap

| Campo | Uso no Frontend |
|---|---|
| `tenant` | Nome no header, dados do painel |
| `tenant.is_company` | Se `true`, mostrar logo do tenant. Se `false`, mostrar logo padrão do app. |
| `features` | Controlar quais itens de menu são visíveis |
| `permissions` | Controlar quais botões de ação estão disponíveis |
| `is_owner` | Owner tem todas as permissões implicitamente |
| `plan` | Info do plano, limite de usuários |
| `layout_settings` | Cores, logo, tema do PrimeVue |

---

## 7. Layout do Painel

### Estrutura Visual

```
┌──────────────────────────────────────────────────────────────┐
│ HEADER                                                        │
│ [Logo] [≡ Toggle Menu]            [🌙/☀️/💻 Tema] [👤 Avatar ▼]│
├──────────┬───────────────────────────────────────────────────┤
│ SIDEBAR  │ MAIN CONTENT                                      │
│          │                                                    │
│ 📊 Dash  │  ┌──────────────────────────────────────────────┐ │
│ 📦 Prod  │  │  Page Content                                │ │
│ 🔧 Serv  │  │                                              │ │
│ 👥 Users │  │                                              │ │
│ ⚙️ Config│  │                                              │ │
│          │  └──────────────────────────────────────────────┘ │
│          │                                                    │
├──────────┴───────────────────────────────────────────────────┤
│ FOOTER (opcional)                                             │
└──────────────────────────────────────────────────────────────┘
```

### 7.1 Header (Topo)

**Layout:** `layouts/panel.vue`

| Posição | Elemento | Descrição |
|---|---|---|
| Esquerda | **Logo** | Se `tenant.is_company === true` E `layout_settings.logo` existir, exibir logo do tenant. Caso contrário, exibir logo padrão do app. |
| Esquerda | **Toggle Menu (☰)** | Ícone Iconify `mdi:menu`. Expande/recolhe sidebar. |
| Direita | **Tema** | Dropdown com 3 opções: Claro (`mdi:weather-sunny`), Escuro (`mdi:weather-night`), Sistema (`mdi:monitor`) — padrão: Sistema. |
| Direita | **Avatar + Nome** | Avatar do usuário (ou iniciais) + nome. Ao clicar, dropdown com: "Perfil" e "Sair". |

#### Seletor de Tema

```typescript
// composables/useTheme.ts
type ThemeMode = 'light' | 'dark' | 'system'

export const useTheme = () => {
  const mode = useCookie<ThemeMode>('theme_mode', { default: () => 'system' })

  const applyTheme = () => {
    const isDark = mode.value === 'dark' ||
      (mode.value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

    document.documentElement.classList.toggle('dark', isDark)
  }

  return { mode, applyTheme }
}
```

#### Menu do Avatar (Dropdown)

```
┌─────────────────┐
│ 👤 João Silva    │
│ joao@empresa.com│
├─────────────────┤
│ 🔄 Trocar Tenant│  ← Apenas se user tem mais de 1 tenant
│ 👤 Meu Perfil   │  → /panel/{url_code}/profile
├─────────────────┤
│ 🚪 Sair         │  → POST /auth/logout → /login
└─────────────────┘
```

### 7.2 Sidebar (Menu Lateral Esquerdo)

**Comportamento:**

| Estado | Desktop | Mobile |
|---|---|---|
| **Expandido** | Sidebar com ícones + texto (240px) | Overlay sobre o conteúdo |
| **Recolhido** | Sidebar compacta só com ícones (64px). Ao passar o mouse, expande temporariamente. | Completamente oculto |
| **Toggle** | Ícone ☰ no header alterna entre expandido e recolhido | Ícone ☰ mostra/esconde overlay |

#### Itens do Menu

Os itens são exibidos **condicionalmente** baseados nas `features` e `permissions` do bootstrap:

```typescript
const menuItems = computed(() => {
  const items = [
    {
      label: 'Dashboard',
      icon: 'mdi:view-dashboard',
      to: `/panel/${urlCode}/dashboard`,
      visible: true, // sempre visível
    },
    {
      label: 'Produtos',
      icon: 'mdi:package-variant-closed',
      to: `/panel/${urlCode}/products`,
      visible: hasFeature('products'), // só se feature 'products' está ativa
    },
    {
      label: 'Serviços',
      icon: 'mdi:tools',
      to: `/panel/${urlCode}/services`,
      visible: hasFeature('services'), // só se feature 'services' está ativa
    },
    {
      label: 'Usuários',
      icon: 'mdi:account-group',
      to: `/panel/${urlCode}/users`,
      visible: hasPermission('user_m') || isOwner, // só com permissão user_m ou owner
    },
    {
      label: 'App Users',
      icon: 'mdi:account-multiple',
      to: `/panel/${urlCode}/app-users`,
      visible: true, // sempre visível (gestão de app users)
    },
    {
      label: 'Galeria',
      icon: 'mdi:image-multiple',
      to: `/panel/${urlCode}/images`,
      visible: true,
    },
    {
      label: 'Configurações',
      icon: 'mdi:cog',
      to: `/panel/${urlCode}/settings`,
      visible: hasPermission('setg_m') || isOwner,
    },
  ]
  return items.filter(item => item.visible)
})
```

### 7.3 Logo no Header — Regra

```typescript
const logoSrc = computed(() => {
  const { tenant, layout_settings } = bootstrapStore

  // Se é empresa E tem logo cadastrada, usar logo do tenant
  if (tenant.is_company && layout_settings.logo) {
    return layout_settings.logo
  }

  // Caso contrário (individual ou sem logo), usar logo padrão
  return '/images/default-logo.svg'
})
```

---

## 8. Sistema de Permissões e Features

### Features (controle de menu/acesso a módulos)

Features disponíveis são strings retornadas no bootstrap:

| Feature Slug | Módulo |
|---|---|
| `products` | Produtos |
| `services` | Serviços |

**Regra:** Se a feature não está no array `features[]` do bootstrap, o item de menu NÃO aparece e a rota retorna 403 se acessada diretamente.

### Permissions (controle de ações CRUD)

| Permission | Descrição | Módulo |
|---|---|---|
| `prod_c` | Criar produto | Produtos |
| `prod_r` | Ler/visualizar produto | Produtos |
| `prod_u` | Atualizar produto | Produtos |
| `prod_d` | Deletar produto | Produtos |
| `serv_c` | Criar serviço | Serviços |
| `serv_r` | Ler/visualizar serviço | Serviços |
| `serv_u` | Atualizar serviço | Serviços |
| `serv_d` | Deletar serviço | Serviços |
| `user_m` | Gerenciar usuários (CRUD completo) | Membros |
| `setg_m` | Gerenciar configurações | Configurações |

### Permissões `_m` (Manage)

Permissões com sufixo `_m` concedem **todas as operações** do módulo. Ex: `user_m` permite criar, editar, remover membros.

### Owner

O owner (`is_owner: true` no bootstrap) tem **todas as permissões implicitamente**. Não é necessário verificar permissions individuais para o owner.

### Composable `usePermissions`

```typescript
// composables/usePermissions.ts
export const usePermissions = () => {
  const bootstrap = useBootstrapStore()

  const isOwner = computed(() => bootstrap.isOwner)

  const hasFeature = (slug: string): boolean => {
    return bootstrap.features.includes(slug)
  }

  const hasPermission = (slug: string): boolean => {
    if (bootstrap.isOwner) return true
    return bootstrap.permissions.includes(slug)
  }

  // Verifica se pode executar ação (feature + permission)
  const canDo = (featureSlug: string, permissionSlug: string): boolean => {
    return hasFeature(featureSlug) && hasPermission(permissionSlug)
  }

  return { isOwner, hasFeature, hasPermission, canDo }
}
```

### Uso nas Views

```vue
<template>
  <!-- Botão Criar só aparece com permissão -->
  <Button v-if="canDo('products', 'prod_c')" label="Novo Produto" @click="create" />

  <!-- Botão Editar -->
  <Button v-if="canDo('products', 'prod_u')" icon="pi pi-pencil" @click="edit(item)" />

  <!-- Botão Deletar -->
  <Button v-if="canDo('products', 'prod_d')" icon="pi pi-trash" severity="danger" @click="remove(item)" />
</template>
```

---

## 9. Estrutura de Rotas

### Rotas Publicas

```
pages/
├── index.vue                    → / (Landing page ou redirect)
├── login.vue                    → /login
├── register.vue                 → /register
└── verify-email.vue             → /verify-email?token={token}
```

### Rotas do Painel (Autenticadas)

Todas as rotas do painel usam o padrão `/panel/{url_code}/...`:

```
pages/
└── panel/
    └── [urlCode]/
        ├── dashboard.vue                  → /panel/{url_code}/dashboard
        ├── profile.vue                    → /panel/{url_code}/profile
        ├── products/
        │   ├── index.vue                  → /panel/{url_code}/products
        │   ├── create.vue                 → /panel/{url_code}/products/create
        │   └── [id].vue                   → /panel/{url_code}/products/{id}
        ├── services/
        │   ├── index.vue                  → /panel/{url_code}/services
        │   ├── create.vue                 → /panel/{url_code}/services/create
        │   └── [id].vue                   → /panel/{url_code}/services/{id}
        ├── users/
        │   ├── index.vue                  → /panel/{url_code}/users
        │   ├── invite.vue                 → /panel/{url_code}/users/invite
        │   └── [id].vue                   → /panel/{url_code}/users/{id}
        ├── app-users/
        │   ├── index.vue                  → /panel/{url_code}/app-users
        │   └── [id].vue                   → /panel/{url_code}/app-users/{id}
        ├── images/
        │   └── index.vue                  → /panel/{url_code}/images
        ├── roles/
        │   ├── index.vue                  → /panel/{url_code}/roles
        │   ├── create.vue                 → /panel/{url_code}/roles/create
        │   └── [id].vue                   → /panel/{url_code}/roles/{id}
        └── settings/
            ├── index.vue                  → /panel/{url_code}/settings
            └── layout.vue                 → /panel/{url_code}/settings/layout
```

### Layouts

```
layouts/
├── default.vue       → Landing pages
├── auth.vue          → Login / Register (layout simples, centralizado)
└── panel.vue         → Painel com header + sidebar + main content
```

### Middleware

```
middleware/
├── auth.ts           → Verifica se token existe, se não redireciona /login
├── guest.ts          → Redireciona para painel se já autenticado
├── bootstrap.ts      → Carrega dados do bootstrap via API (server-side)
└── feature.ts        → Verifica se a feature necessária está ativa
```

#### middleware/bootstrap.ts (exemplo)

```typescript
export default defineNuxtRouteMiddleware(async (to) => {
  const urlCode = to.params.urlCode as string
  if (!urlCode) return navigateTo('/login')

  const bootstrapStore = useBootstrapStore()
  const { token } = useAuth()

  if (!token.value) return navigateTo('/login')

  // Só busca se ainda não carregou ou se mudou de tenant
  if (!bootstrapStore.loaded || bootstrapStore.tenant?.url_code !== urlCode) {
    try {
      const data = await $fetch(`/api/v1/${urlCode}/bootstrap`, {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      bootstrapStore.setBootstrap(data)
    } catch (error) {
      return navigateTo('/login')
    }
  }
})
```

---

## 10. Stores Pinia

### `useAuthStore`

```typescript
// stores/auth.ts
export const useAuthStore = defineStore('auth', () => {
  const token = useCookie('auth_token')
  const user = ref<{
    id: string
    name: string
    email: string
    current_tenant_code: string
    tenants: Array<{ id: string; url_code: string; name: string; is_owner: boolean }>
  } | null>(null)

  const isAuthenticated = computed(() => !!token.value)
  const currentTenantCode = computed(() => user.value?.current_tenant_code ?? '')

  async function login(email: string, password: string) {
    const data = await $fetch('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    token.value = data.token
    user.value = {
      id: '', // será preenchido pelo /me
      name: data.name,
      email: data.email,
      current_tenant_code: data.current_tenant_code,
      tenants: data.tenants,
    }
    return data
  }

  async function logout() {
    try {
      await $fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.value}` },
      })
    } finally {
      token.value = null
      user.value = null
      navigateTo('/login')
    }
  }

  async function switchTenant(urlCode: string) {
    const data = await $fetch(`/api/v1/auth/switch/${urlCode}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
    })
    token.value = data.token
    if (user.value) {
      user.value.current_tenant_code = data.url_code
    }
    return data
  }

  async function fetchMe() {
    const data = await $fetch('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    user.value = { ...user.value, ...data }
    return data
  }

  return { token, user, isAuthenticated, currentTenantCode, login, logout, switchTenant, fetchMe }
})
```

### `useBootstrapStore`

```typescript
// stores/bootstrap.ts
export const useBootstrapStore = defineStore('bootstrap', () => {
  const loaded = ref(false)

  const tenant = ref<{
    id: string
    name: string
    url_code: string
    subdomain: string
    is_company: boolean
    company_name: string | null
    custom_domain: string | null
    status: string
  } | null>(null)

  const features = ref<string[]>([])
  const permissions = ref<string[]>([])
  const isOwner = ref(false)

  const plan = ref<{
    name: string
    max_users: number
    is_multilang: boolean
  } | null>(null)

  const layoutSettings = ref<{
    primary_color: string
    secondary_color: string
    logo: string
    theme: string
  }>({
    primary_color: '#4F46E5',
    secondary_color: '#10B981',
    logo: '',
    theme: 'Aura',
  })

  function setBootstrap(data: any) {
    tenant.value = data.tenant
    features.value = data.features || []
    permissions.value = data.permissions || []
    isOwner.value = data.is_owner || false
    plan.value = data.plan || null
    layoutSettings.value = data.layout_settings || layoutSettings.value
    loaded.value = true
  }

  function $reset() {
    loaded.value = false
    tenant.value = null
    features.value = []
    permissions.value = []
    isOwner.value = false
    plan.value = null
  }

  return { loaded, tenant, features, permissions, isOwner, plan, layoutSettings, setBootstrap, $reset }
})
```

### `useProfileStore`

```typescript
// stores/profile.ts
export const useProfileStore = defineStore('profile', () => {
  const profile = ref<{
    full_name: string | null
    about: string | null
    avatar_url: string | null
  } | null>(null)

  // GET /profile
  async function fetchProfile() { ... }
  // PUT /profile
  async function updateProfile(data: { full_name?: string; about?: string }) { ... }
  // PUT /profile/password
  async function changePassword(current: string, newPass: string) { ... }
  // POST /profile/avatar (multipart)
  async function uploadAvatar(file: File) { ... }

  return { profile, fetchProfile, updateProfile, changePassword, uploadAvatar }
})
```

---

## 11. Páginas do Painel (CRUD)

### 11.1 Dashboard — `/panel/{url_code}/dashboard`

Página inicial do painel. Exibir informações resumidas:
- Nome do tenant
- Plano atual
- Quantidade de membros
- Widgets com contagens (se features ativas: total de produtos, total de serviços)

---

### 11.2 Produtos — Feature: `products`

> **Visível no menu apenas se** `features` contém `"products"`.

#### Lista — `/panel/{url_code}/products`

**Endpoint:** `GET /{url_code}/products?page=1&page_size=20`

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Widget Premium",
      "description": "Um widget premium",
      "price": 29.90,
      "sku": "WDG-001",
      "stock": 100,
      "is_active": true,
      "image_url": "https://...",
      "created_at": "2025-01-01T00:00:00Z",
      "updated_at": "2025-01-01T00:00:00Z"
    }
  ],
  "total": 50,
  "page": 1,
  "page_size": 20
}
```

**Componente:** `DataTable` do PrimeVue com paginação server-side.

| Coluna | Campo |
|---|---|
| Imagem | `image_url` (thumbnail) |
| Nome | `name` |
| Preço | `price` (formatado R$) |
| SKU | `sku` |
| Estoque | `stock` |
| Status | `is_active` (Badge ativo/inativo) |
| Ações | Ver / Editar / Excluir (condicionais por permissão) |

**Botões de Ação (condicionais):**
- **Novo Produto** → `prod_c` ou `prod_m` ou `is_owner`
- **Editar** → `prod_u` ou `prod_m` ou `is_owner`
- **Excluir** → `prod_d` ou `prod_m` ou `is_owner`

#### Criar — `/panel/{url_code}/products/create`

**Endpoint:** `POST /{url_code}/products`
**Permissão:** `prod_c`

**Campos:**

| Campo | Tipo | Obrigatório |
|---|---|---|
| `name` | InputText | Sim |
| `description` | Textarea | Não |
| `price` | InputNumber (currency) | Sim (min: 0) |
| `sku` | InputText | Não |
| `stock` | InputNumber | Não (default: 0) |

Após criar (201), redirecionar para a view do produto.

#### View / Editar — `/panel/{url_code}/products/{id}`

**Endpoint GET:** `GET /{url_code}/products/{id}`
**Endpoint PUT:** `PUT /{url_code}/products/{id}`
**Permissão edição:** `prod_u`

**Response GET:**
```json
{
  "id": "uuid",
  "name": "Widget Premium",
  "description": "Um widget premium",
  "price": 29.90,
  "sku": "WDG-001",
  "stock": 100,
  "is_active": true,
  "image_url": null,
  "created_at": "2025-01-01T00:00:00Z",
  "updated_at": "2025-01-01T00:00:00Z"
}
```

**Request PUT (parcial):**
```json
{
  "name": "Widget Premium v2",
  "price": 39.90,
  "is_active": true
}
```

**Upload de Imagem:** `POST /{url_code}/products/{id}/image`
- Content-Type: `multipart/form-data`
- Campo: `image` (arquivo)
- Permissão: `prod_u`
- Response: `{ "path": "...", "public_url": "..." }`

#### Excluir Produto

**Endpoint:** `DELETE /{url_code}/products/{id}`
**Permissão:** `prod_d`
**UI:** Dialog de confirmação antes de deletar.

---

### 11.3 Serviços — Feature: `services`

> **Visível no menu apenas se** `features` contém `"services"`.

#### Lista — `/panel/{url_code}/services`

**Endpoint:** `GET /{url_code}/services?page=1&page_size=20`

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Consultoria",
      "description": "Sessão de 1h",
      "price": 150.00,
      "duration": 60,
      "is_active": true,
      "image_url": null,
      "created_at": "2025-01-01T00:00:00Z",
      "updated_at": "2025-01-01T00:00:00Z"
    }
  ],
  "total": 10,
  "page": 1,
  "page_size": 20
}
```

| Coluna | Campo |
|---|---|
| Imagem | `image_url` (thumbnail) |
| Nome | `name` |
| Preço | `price` (formatado R$) |
| Duração | `duration` (em minutos, ex: "60 min") |
| Status | `is_active` (Badge) |
| Ações | Ver / Editar / Excluir |

**Botões de Ação (condicionais):**
- **Novo Serviço** → `serv_c` ou `is_owner`
- **Editar** → `serv_u` ou `is_owner`
- **Excluir** → `serv_d` ou `is_owner`

#### Criar — `/panel/{url_code}/services/create`

**Endpoint:** `POST /{url_code}/services`
**Permissão:** `serv_c`

| Campo | Tipo | Obrigatório |
|---|---|---|
| `name` | InputText | Sim |
| `description` | Textarea | Não |
| `price` | InputNumber (currency) | Sim (min: 0) |
| `duration` | InputNumber (minutos) | Não |

#### View / Editar — `/panel/{url_code}/services/{id}`

**Endpoint GET:** `GET /{url_code}/services/{id}`
**Endpoint PUT:** `PUT /{url_code}/services/{id}`
**Permissão edição:** `serv_u`

**Request PUT (parcial):**
```json
{
  "name": "Consultoria Premium",
  "price": 200.00,
  "duration": 90,
  "is_active": true
}
```

**Upload de Imagem:** `POST /{url_code}/services/{id}/image`
- Content-Type: `multipart/form-data`
- Campo: `image`
- Permissão: `serv_u`

#### Excluir Serviço

**Endpoint:** `DELETE /{url_code}/services/{id}`
**Permissão:** `serv_d`

---

### 11.4 Usuários (Membros) — Permissão: `user_m`

> **Visível no menu se** `permissions` contém `"user_m"` **ou** `is_owner`.

#### Lista — `/panel/{url_code}/users`

**Endpoint:** `GET /{url_code}/members`

**Response (200):**
```json
[
  {
    "UserID": "uuid",
    "Name": "João Silva",
    "Email": "joao@empresa.com",
    "Status": "active",
    "IsOwner": true,
    "RoleID": "uuid",
    "RoleTitle": "Owner",
    "RoleSlug": "owner",
    "FullName": "João da Silva",
    "AvatarURL": "https://...",
    "CreatedAt": "2025-01-01T00:00:00Z"
  }
]
```

| Coluna | Campo |
|---|---|
| Avatar | `AvatarURL` (ou iniciais) |
| Nome | `Name` / `FullName` |
| Email | `Email` |
| Role | `RoleTitle` (Badge) |
| Owner | `IsOwner` (ícone/badge) |
| Status | `Status` (Badge) |
| Ações | Ver / Editar role / Remover |

**Verificar limite de membros:** `GET /{url_code}/members/can-add`
```json
{
  "can_add": true,
  "max_users": 5,
  "current": 2
}
```

Exibir indicador: "2/5 usuários" no topo da lista.

#### Convidar Membro — `/panel/{url_code}/users/invite`

**Endpoint:** `POST /{url_code}/members`
**Permissão:** `user_m` ou `is_owner`

**Request:**
```json
{
  "name": "Maria Santos",
  "email": "maria@empresa.com",
  "password": "secret123",
  "role": "admin"
}
```

> O campo `role` é o **slug** da role (ex: `"admin"`, `"member"`, ou slug customizado).

**Response (201):**
```json
{
  "user_id": "uuid",
  "message": "member added"
}
```

Antes de mostrar o formulário de convite, verificar o `can-add`. Se `can_add === false`, mostrar mensagem com sugestão de upgrade.

#### Para listar roles disponíveis para o select:

**Endpoint:** `GET /{url_code}/roles`

**Response:**
```json
[
  { "id": "uuid", "title": "Owner", "slug": "owner" },
  { "id": "uuid", "title": "Admin", "slug": "admin" },
  { "id": "uuid", "title": "Member", "slug": "member" }
]
```

#### View Membro — `/panel/{url_code}/users/{id}`

**Endpoint:** `GET /{url_code}/members/{id}`

Exibir informações detalhadas do membro.

#### Alterar Role do Membro

**Endpoint:** `PUT /{url_code}/members/{id}/role`
**Permissão:** `user_m` ou `is_owner`

```json
{
  "role_id": "uuid-da-nova-role"
}
```

#### Remover Membro

**Endpoint:** `DELETE /{url_code}/members/{id}`
**Permissão:** Apenas `is_owner` (só owner pode remover).

---

### 11.5 App Users (Usuários do App) — `/panel/{url_code}/app-users`

Gerenciamento dos usuários finais do app do tenant.

#### Lista — `/panel/{url_code}/app-users`

**Endpoint:** `GET /{url_code}/app-users?page=1&page_size=20`

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "App User 1",
      "email": "user1@example.com",
      "status": "active",
      "created_at": "2025-01-01T00:00:00Z",
      "full_name": "Full Name",
      "phone": "+5511999999"
    }
  ],
  "total": 100,
  "page": 1,
  "page_size": 20
}
```

| Coluna | Campo |
|---|---|
| Nome | `name` / `full_name` |
| Email | `email` |
| Telefone | `phone` |
| Status | `status` (Badge) |
| Ações | Ver / Bloquear / Excluir |

#### View — `/panel/{url_code}/app-users/{id}`

**Endpoint:** `GET /{url_code}/app-users/{id}`

**Response:**
```json
{
  "id": "uuid",
  "name": "App User",
  "email": "user@example.com",
  "status": "active",
  "created_at": "2025-01-01T00:00:00Z",
  "full_name": "Full Name",
  "phone": "+5511999999",
  "document": "123.456.789-00"
}
```

#### Alterar Status

**Endpoint:** `PUT /{url_code}/app-users/{id}/status`

```json
{
  "status": "blocked"
}
```

Valores possíveis: `"active"`, `"blocked"`

#### Excluir App User

**Endpoint:** `DELETE /{url_code}/app-users/{id}` (soft delete)

---

### 11.6 Roles (Funções) — `/panel/{url_code}/roles`

> Apenas **owner** pode gerenciar roles.

#### Lista — `/panel/{url_code}/roles`

**Endpoint:** `GET /{url_code}/roles`

**Response:**
```json
[
  { "id": "uuid", "title": "Owner", "slug": "owner" },
  { "id": "uuid", "title": "Admin", "slug": "admin" },
  { "id": "uuid", "title": "Member", "slug": "member" }
]
```

#### Criar Role — `/panel/{url_code}/roles/create`

**Endpoint:** `POST /{url_code}/roles`
**Permissão:** Apenas `is_owner`

```json
{
  "title": "Editor"
}
```

O slug é gerado automaticamente pelo backend.

#### View/Editar Role — `/panel/{url_code}/roles/{id}`

**Endpoint GET:** `GET /{url_code}/roles/{id}`

**Response:**
```json
{
  "role": { "id": "uuid", "title": "Admin", "slug": "admin" },
  "permissions": [
    { "id": "uuid", "title": "Create Product", "slug": "prod_c", "description": null },
    { "id": "uuid", "title": "Read Product", "slug": "prod_r", "description": null }
  ]
}
```

**Editar título:** `PUT /{url_code}/roles/{id}`
```json
{ "title": "Editor Sênior" }
```

#### Gerenciar Permissões da Role

**Listar permissões da role:** `GET /{url_code}/roles/{id}/permissions`

**Atribuir permissão:** `POST /{url_code}/roles/{id}/permissions`
```json
{ "permission_id": "uuid" }
```

**Remover permissão:** `DELETE /{url_code}/roles/{id}/permissions/{permId}`

**Excluir role:** `DELETE /{url_code}/roles/{id}`

> **Exibir** um form com checkboxes de todas as permissões disponíveis, marcando as que a role já possui.

---

### 11.7 Perfil do Usuário — `/panel/{url_code}/profile`

#### Dados do Perfil

**GET** `/profile`

```json
{
  "user_id": "uuid",
  "full_name": "João da Silva",
  "about": "Sobre mim...",
  "avatar_url": "https://..."
}
```

**PUT** `/profile`
```json
{
  "full_name": "João da Silva Santos",
  "about": "Nova bio"
}
```

#### Upload Avatar

**POST** `/profile/avatar` (multipart/form-data, campo `avatar`)

```json
{
  "path": "/uploads/avatars/...",
  "public_url": "http://..."
}
```

#### Alterar Senha

**PUT** `/profile/password`
```json
{
  "current_password": "senhaAtual",
  "new_password": "novaSenha123"
}
```

---

### 11.8 Perfil do Tenant — Owner Only

Acessível dentro de Configurações ou como sub-página.

**GET** `/{url_code}/tenant`
```json
{
  "tenant_id": "uuid",
  "about": "Sobre nossa empresa",
  "logo_url": "https://...",
  "custom_settings": {}
}
```

**PUT** `/{url_code}/tenant/profile` (apenas owner)
```json
{
  "about": "Nova descrição da empresa",
  "custom_settings": { "key": "value" }
}
```

**Upload Logo:** `POST /{url_code}/tenant/logo` (multipart, campo `logo`)

---

### 11.9 Galeria de Imagens — `/panel/{url_code}/images`

#### Lista

**Endpoint:** `GET /{url_code}/images?page=1&page_size=20`

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "original_name": "foto.jpg",
      "storage_path": "/uploads/images/...",
      "public_url": "http://...",
      "file_size": 204800,
      "mime_type": "image/jpeg",
      "entity_type": "product",
      "entity_id": "uuid",
      "created_at": "2025-01-01T00:00:00Z"
    }
  ],
  "total": 25,
  "page": 1,
  "page_size": 20
}
```

Exibir como **grid de thumbnails** com opção de deletar.

#### Upload

**POST** `/{url_code}/images` (multipart/form-data)

Campos:
- `image` (arquivo, obrigatório)
- `entity_type` (string, opcional)
- `entity_id` (string, opcional)

**Response (201):**
```json
{
  "id": "uuid",
  "path": "/uploads/images/...",
  "public_url": "http://..."
}
```

#### Deletar

**DELETE** `/{url_code}/images/{id}`

---

### 11.10 Configurações — `/panel/{url_code}/settings`

> **Visível se** `permissions` contém `"setg_m"` **ou** `is_owner`.

#### Layout Settings — `/panel/{url_code}/settings/layout`

**GET** `/{url_code}/settings/layout`

```json
{
  "primary_color": "#4F46E5",
  "secondary_color": "#10B981",
  "logo": "",
  "theme": "Aura"
}
```

**PUT** `/{url_code}/settings/layout`
```json
{
  "primary_color": "#4F46E5",
  "secondary_color": "#10B981",
  "logo": "https://...",
  "theme": "Aura"
}
```

**UI:** Color pickers para cores, upload para logo, select para tema (`Aura` ou `Lara`).

#### Configurações Genéricas

**Listar todas:** `GET /{url_code}/settings`
**Obter por categoria:** `GET /{url_code}/settings/{category}`
**Salvar/atualizar:** `PUT /{url_code}/settings/{category}`

```json
{
  "category": "notifications",
  "data": {
    "email_on_new_order": true,
    "email_on_new_user": false
  }
}
```

---

## 12. Referência Completa da API

### Endpoints Públicos (sem autenticação)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/plans` | Listar planos ativos |
| `POST` | `/subscription` | Registrar novo tenant |
| `POST` | `/auth/login` | Login |
| `GET` | `/auth/verify-email?token=` | Verificar email |

### Endpoints Autenticados (sem escopo de tenant)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/auth/logout` | Logout (invalida token) |
| `GET` | `/auth/me` | Dados do usuário autenticado + tenants |
| `POST` | `/auth/switch/{url_code}` | Trocar de tenant (novo token) |
| `POST` | `/auth/resend-verification` | Reenviar email de verificação |
| `GET` | `/profile` | Obter perfil do usuário |
| `PUT` | `/profile` | Atualizar perfil |
| `PUT` | `/profile/password` | Alterar senha |
| `POST` | `/profile/avatar` | Upload de avatar |

### Endpoints com Escopo de Tenant (`/{url_code}/...`)

> Todos requerem `Authorization: Bearer {token}` onde o `tenant_id` do token corresponde ao `url_code`.

#### Bootstrap

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/{url_code}/bootstrap` | Dados iniciais do painel |

#### Tenant Profile

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/tenant` | Qualquer membro | Perfil do tenant |
| `PUT` | `/{url_code}/tenant/profile` | Owner | Atualizar perfil |
| `POST` | `/{url_code}/tenant/logo` | Owner | Upload logo |

#### Membros

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/members` | Qualquer membro | Listar membros |
| `GET` | `/{url_code}/members/can-add` | Qualquer membro | Verificar limite |
| `POST` | `/{url_code}/members` | `user_m` / Owner | Convidar membro |
| `GET` | `/{url_code}/members/{id}` | Qualquer membro | Ver membro |
| `PUT` | `/{url_code}/members/{id}/role` | `user_m` / Owner | Alterar role |
| `DELETE` | `/{url_code}/members/{id}` | Owner | Remover membro |

#### Roles

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/roles` | Qualquer membro | Listar roles |
| `POST` | `/{url_code}/roles` | Owner | Criar role |
| `GET` | `/{url_code}/roles/{id}` | Qualquer membro | Ver role + permissões |
| `PUT` | `/{url_code}/roles/{id}` | Owner | Atualizar role |
| `DELETE` | `/{url_code}/roles/{id}` | Owner | Excluir role |
| `GET` | `/{url_code}/roles/{id}/permissions` | Qualquer membro | Listar permissões da role |
| `POST` | `/{url_code}/roles/{id}/permissions` | Owner | Atribuir permissão |
| `DELETE` | `/{url_code}/roles/{id}/permissions/{permId}` | Owner | Remover permissão |

#### Produtos (Feature: `products`)

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/products?page=&page_size=` | Feature `products` | Listar produtos |
| `POST` | `/{url_code}/products` | `prod_c` | Criar produto |
| `GET` | `/{url_code}/products/{id}` | Feature `products` | Ver produto |
| `PUT` | `/{url_code}/products/{id}` | `prod_u` | Atualizar produto |
| `DELETE` | `/{url_code}/products/{id}` | `prod_d` | Excluir produto |
| `POST` | `/{url_code}/products/{id}/image` | `prod_u` | Upload imagem |

#### Serviços (Feature: `services`)

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/services?page=&page_size=` | Feature `services` | Listar serviços |
| `POST` | `/{url_code}/services` | `serv_c` | Criar serviço |
| `GET` | `/{url_code}/services/{id}` | Feature `services` | Ver serviço |
| `PUT` | `/{url_code}/services/{id}` | `serv_u` | Atualizar serviço |
| `DELETE` | `/{url_code}/services/{id}` | `serv_d` | Excluir serviço |
| `POST` | `/{url_code}/services/{id}/image` | `serv_u` | Upload imagem |

#### Configurações

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/settings` | Qualquer membro | Listar settings |
| `GET` | `/{url_code}/settings/layout` | Qualquer membro | Layout settings |
| `PUT` | `/{url_code}/settings/layout` | `setg_m` / Owner | Atualizar layout |
| `GET` | `/{url_code}/settings/{category}` | Qualquer membro | Setting por categoria |
| `PUT` | `/{url_code}/settings/{category}` | `setg_m` / Owner | Salvar setting |

#### Imagens

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/images?page=&page_size=` | Qualquer membro | Listar imagens |
| `POST` | `/{url_code}/images` | Qualquer membro | Upload imagem |
| `DELETE` | `/{url_code}/images/{id}` | Qualquer membro | Deletar imagem |

#### App Users

| Método | Rota | Permissão | Descrição |
|---|---|---|---|
| `GET` | `/{url_code}/app-users?page=&page_size=` | Qualquer membro | Listar app users |
| `GET` | `/{url_code}/app-users/{id}` | Qualquer membro | Ver app user |
| `PUT` | `/{url_code}/app-users/{id}/status` | Qualquer membro | Alterar status |
| `DELETE` | `/{url_code}/app-users/{id}` | Qualquer membro | Soft delete |

---

## 13. Design System e Componentes

### Componentes Reutilizáveis

```
components/
├── layout/
│   ├── AppHeader.vue            → Header com logo, toggle, tema, avatar
│   ├── AppSidebar.vue           → Menu lateral recolhível
│   ├── AppFooter.vue            → Footer (opcional)
│   └── ThemeSwitcher.vue        → Toggle light/dark/system
├── shared/
│   ├── DataTableWrapper.vue     → DataTable com paginação server-side
│   ├── ConfirmDialog.vue        → Dialog genérico de confirmação
│   ├── FileUpload.vue           → Upload de imagens
│   ├── StatusBadge.vue          → Badge para status (active, blocked, etc.)
│   ├── PermissionGuard.vue      → Slot condicional por permissão
│   ├── FeatureGuard.vue         → Slot condicional por feature
│   ├── EmptyState.vue           → Estado vazio para listas
│   └── PageHeader.vue           → Título + breadcrumb + ações da página
└── forms/
    ├── ProductForm.vue          → Form de produto (create/edit)
    ├── ServiceForm.vue          → Form de serviço (create/edit)
    ├── MemberInviteForm.vue     → Form de convite de membro
    └── RoleForm.vue             → Form de role com permissões
```

### Ícones Iconify Recomendados

| Contexto | Ícone |
|---|---|
| Dashboard | `mdi:view-dashboard` |
| Produtos | `mdi:package-variant-closed` |
| Serviços | `mdi:tools` |
| Usuários | `mdi:account-group` |
| App Users | `mdi:account-multiple` |
| Configurações | `mdi:cog` |
| Galeria | `mdi:image-multiple` |
| Roles | `mdi:shield-account` |
| Menu toggle | `mdi:menu` |
| Tema claro | `mdi:weather-sunny` |
| Tema escuro | `mdi:weather-night` |
| Tema sistema | `mdi:monitor` |
| Editar | `mdi:pencil` |
| Excluir | `mdi:trash-can` |
| Adicionar | `mdi:plus` |
| Perfil | `mdi:account-circle` |
| Sair | `mdi:logout` |
| Trocar tenant | `mdi:swap-horizontal` |
| Upload | `mdi:cloud-upload` |

### Cores Padrão (antes do bootstrap)

```css
:root {
  --primary-color: #4F46E5;
  --secondary-color: #10B981;
}
```

Após o bootstrap, aplicar as cores do `layout_settings`:

```typescript
// Aplicar cores dinâmicas
watch(() => bootstrapStore.layoutSettings, (settings) => {
  document.documentElement.style.setProperty('--primary-color', settings.primary_color)
  document.documentElement.style.setProperty('--secondary-color', settings.secondary_color)
}, { immediate: true })
```

---

## 14. Responsividade Mobile

### Breakpoints (Tailwind)

| Breakpoint | Tamanho | Comportamento |
|---|---|---|
| `sm` | < 640px | **Mobile**: Sidebar oculta, toggle abre overlay |
| `md` | 640-1024px | **Tablet**: Sidebar recolhida (ícones), hover expande |
| `lg` | > 1024px | **Desktop**: Sidebar expandida por padrão |

### Sidebar Mobile

```vue
<template>
  <!-- Overlay para mobile -->
  <div v-if="isMobile && sidebarOpen" class="fixed inset-0 bg-black/50 z-40" @click="closeSidebar" />

  <!-- Sidebar -->
  <aside
    :class="[
      'fixed top-0 left-0 h-full z-50 bg-white dark:bg-gray-900 transition-all duration-300',
      isMobile
        ? (sidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full')
        : (sidebarCollapsed ? 'w-16 hover:w-64' : 'w-64'),
    ]"
  >
    <!-- Menu items -->
  </aside>

  <!-- Main content -->
  <main
    :class="[
      'transition-all duration-300',
      isMobile ? 'ml-0' : (sidebarCollapsed ? 'ml-16' : 'ml-64'),
    ]"
  >
    <slot />
  </main>
</template>
```

### Comportamento da Sidebar por Dispositivo

| Dispositivo | Estado Inicial | Toggle (☰) | Hover |
|---|---|---|---|
| **Desktop** | Expandida (240px) | Recolhe para 64px | Ao hover no recolhido, expande temporariamente |
| **Tablet** | Recolhida (64px) | Expande para 240px | Ao hover, expande temporariamente |
| **Mobile** | Oculta (0px) | Abre overlay 240px | N/A |

### DataTable Responsivo

Usar `responsiveLayout="scroll"` do PrimeVue DataTable para scroll horizontal no mobile.

---

## 15. Tratamento de Erros

### Formato de Erros da API

**Erro genérico:**
```json
{ "error": "mensagem de erro" }
```

**Erro de validação (campos):**
```json
{
  "error": {
    "email": "email is required",
    "password": "password must be at least 6 characters"
  }
}
```

### Composable `useApiError`

```typescript
export const useApiError = () => {
  const toast = useToast() // PrimeVue toast

  const handleError = (error: any) => {
    const data = error?.data || error?.response?._data

    if (typeof data?.error === 'string') {
      toast.add({ severity: 'error', summary: 'Erro', detail: data.error, life: 5000 })
    } else if (typeof data?.error === 'object') {
      // Validação - mostrar primeiro erro
      const firstError = Object.values(data.error)[0]
      toast.add({ severity: 'error', summary: 'Validação', detail: firstError as string, life: 5000 })
    } else {
      toast.add({ severity: 'error', summary: 'Erro', detail: 'Ocorreu um erro inesperado', life: 5000 })
    }

    return data?.error
  }

  return { handleError }
}
```

### Códigos HTTP Relevantes

| Código | Significado | Ação no Frontend |
|---|---|---|
| `200` | Sucesso | Processar resposta |
| `201` | Criado | Processar + toast sucesso |
| `400` | Bad Request / Validação | Exibir erros nos campos |
| `401` | Não autenticado | Redirecionar para `/login` |
| `403` | Sem permissão / Feature indisponível | Toast de permissão negada |
| `404` | Não encontrado | Redirecionar para 404 ou toast |
| `500` | Erro interno | Toast genérico |

---

## 16. Checklist de Implementação

### Fase 1 — Estrutura Base
- [ ] Configurar projeto Nuxt com PrimeVue 4, Tailwind, Pinia, Iconify
- [ ] Criar layouts: `auth.vue`, `panel.vue`, `default.vue`
- [ ] Implementar composables: `useAuth`, `useApi`, `useTheme`, `usePermissions`
- [ ] Criar stores Pinia: `useAuthStore`, `useBootstrapStore`, `useProfileStore`
- [ ] Implementar middleware: `auth.ts`, `guest.ts`, `bootstrap.ts`

### Fase 2 — Páginas Públicas
- [ ] Página de registro `/register` com seleção de plano (Individual/Empresa)
- [ ] Página de login `/login`
- [ ] Página de verificação de email `/verify-email`
- [ ] Tela de seleção de tenant (modal/componente)

### Fase 3 — Layout do Painel
- [ ] `AppHeader.vue` com logo dinâmica, toggle, tema e avatar
- [ ] `AppSidebar.vue` com menu condicional (features/permissions)
- [ ] Sidebar recolhível com hover + responsivo mobile
- [ ] `ThemeSwitcher.vue` (light/dark/system)
- [ ] Menu de avatar com Perfil, Trocar Tenant e Sair

### Fase 4 — Páginas do Painel
- [ ] Dashboard `/panel/{url_code}/dashboard`
- [ ] Produtos: lista, criar, ver/editar
- [ ] Serviços: lista, criar, ver/editar
- [ ] Usuários (Membros): lista, convidar, ver, alterar role, remover
- [ ] App Users: lista, ver, alterar status, excluir
- [ ] Roles: lista, criar, ver/editar (com checkboxes de permissões)
- [ ] Perfil do Usuário: dados, avatar, senha
- [ ] Configurações: layout (cores, tema), genéricas
- [ ] Galeria de Imagens: grid, upload, deletar
- [ ] Perfil do Tenant (owner only): about, logo

### Fase 5 — Refinamentos
- [ ] Tratamento de erros centralizado
- [ ] Toasts de feedback (sucesso, erro, validação)
- [ ] Dialogs de confirmação para exclusões
- [ ] Loading states (skeletons)
- [ ] Empty states para listas vazias
- [ ] Aplicação dinâmica de cores do layout_settings
- [ ] Testes de responsividade mobile
