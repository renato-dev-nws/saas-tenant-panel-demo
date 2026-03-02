# Painel Administrativo de Tenant — SaaS Multi-Tenant

Painel frontend para gestão de tenants de uma plataforma SaaS multi-tenant com banco de dados único. Desenvolvido com **NuxtJS 3**, **PrimeVue 4** e **Tailwind CSS v4**.

---

## Repositórios Relacionados

| Projeto | Repositório |
|---|---|
| 🔧 **API Backend** (Go) | [renato-dev-nws/saas-single-db-auth-api](https://github.com/renato-dev-nws/saas-single-db-auth-api) |
| 🛡️ **Painel Admin** (super-admin) | [renato-dev-nws/saas-admin-panel-demo](https://github.com/renato-dev-nws/saas-admin-panel-demo) |
| 🏢 **Painel Tenant** (este repositório) | Painel de gestão para cada tenant |

---

## Visão Geral

O sistema é um SaaS onde cada tenant possui um identificador único (`url_code` de 11 caracteres, ex: `HRP1ZYERFVA`) que parametriza todas as rotas do painel (`/panel/:urlCode/...`) e todas as chamadas à API.

### Funcionalidades

- **Autenticação JWT** — login, seleção de tenant, refresh token automático
- **Bootstrap dinâmico** — carrega plan, features habilitadas, permissões e configurações do tenant
- **Produtos** — CRUD completo com gerenciamento de imagens e campos multilíngues
- **Serviços** — CRUD completo com gerenciamento de imagens e campos multilíngues
- **Membros** — listagem e gestão de membros do tenant
- **Roles e Permissões** — criação de roles, atribuição granular de permissões via API
- **Configurações** — dados do tenant, idioma do sistema, tema
- **Dashboard** — widgets de estatísticas, vendas e atividade recente
- **i18n** — suporte a pt-BR, pt, en e es com campos traduzíveis por entidade

---

## Stack

| Tecnologia | Versão |
|---|---|
| [NuxtJS](https://nuxt.com/) | 3.15.4 |
| [PrimeVue](https://primevue.org/) | 4.3.1 (tema Aura) |
| [Tailwind CSS](https://tailwindcss.com/) | 4.x |
| [Pinia](https://pinia.vuejs.org/) | 3.x |
| [@nuxtjs/i18n](https://i18n.nuxtjs.org/) | 10.1.2 |
| [@iconify/vue](https://iconify.design/) | 5.x |
| [Chart.js](https://www.chartjs.org/) | 4.x |

---

## Configuração

### Variáveis de Ambiente

Copie o arquivo `.env.example` e ajuste para o seu ambiente:

```env
NUXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
NUXT_PUBLIC_APP_NAME=SaaS Platform
NUXT_PUBLIC_UPLOADS_URL=http://localhost:8080/uploads
```

### Instalação

```bash
npm install
```

### Servidor de Desenvolvimento

```bash
npm run dev
# http://localhost:3000
```

### Build de Produção

```bash
npm run build
npm run preview
```

---

## Estrutura de Rotas

```
/                        → Redirect para login
/login                   → Página de login
/select-tenant           → Seleção de tenant após autenticação

/panel/:urlCode/
  dashboard              → Dashboard principal
  products               → Lista de produtos
  products/:id           → Detalhe/edição + imagens
  products/create        → Criar produto
  services               → Lista de serviços
  services/:id           → Detalhe/edição + imagens
  services/create        → Criar serviço
  members                → Membros do tenant
  roles                  → Roles/grupos de permissão
  roles/:id              → Editar role e permissões
  roles/create           → Criar role
  settings               → Configurações do tenant
```

---

## Arquitetura

### Renderização

O projeto opera em modo **SPA** (`ssr: false`) — todas as páginas são protegidas por middlewares client-side (`auth`, `bootstrap`).

### Middlewares

- **`auth`** — verifica token JWT no `localStorage`, redireciona para `/login` se ausente
- **`bootstrap`** — carrega dados do tenant (plan, features, permissões) e garante acesso à rota

### Principais Composables

| Composable | Responsabilidade |
|---|---|
| `useApi()` | `apiFetch` com injeção automática do Bearer token e base URL |
| `useApiError()` | Tratamento padronizado de erros da API |
| `usePermissions()` | `canDo(module, slug)`, `hasFeature(feature)`, `isOwner` |

### Stores (Pinia)

| Store | Estado |
|---|---|
| `useAuthStore` | Tokens JWT, dados do usuário |
| `useBootstrapStore` | Dados do tenant, plan, features, permissões, configurações |

### Componentes Principais

| Componente | Descrição |
|---|---|
| `TranslatableField` | Campo com abas de idioma (🇧🇷 🇵🇹 🇬🇧 🇪🇸) para tenants multilíngues |
| `ImageManager` | Upload em lote, galeria com lightbox, edição de título e exclusão de imagens |

---

## i18n

Locales suportados: `pt-BR`, `pt`, `en`, `es`. As mensagens são carregadas via `plugins/i18n-messages.ts` usando `setLocaleMessage()`. O idioma ativo é persistido no `localStorage`.

---

## Integração com a API

Todas as rotas da API são prefixadas por `/{url_code}/`. Exemplos:

```
GET    /{url_code}/products
POST   /{url_code}/products
GET    /{url_code}/products/:id
PUT    /{url_code}/products/:id
DELETE /{url_code}/products/:id

GET    /{url_code}/products/:id/images
POST   /{url_code}/products/:id/images
PUT    /{url_code}/images/:imageId
DELETE /{url_code}/images/:imageId

GET    /{url_code}/permissions
GET    /{url_code}/roles/:id/permissions
POST   /{url_code}/roles/:id/permissions   → { permission_id: "uuid" }
DELETE /{url_code}/roles/:id/permissions/:permissionId
```

Consulte a documentação completa da API no repositório [saas-single-db-auth-api](https://github.com/renato-dev-nws/saas-single-db-auth-api).

