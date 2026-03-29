# Frontend — Gestor de Almacen

Aplicacion web construida con Next.js 15, React 19 y TypeScript.

## Estructura

```
src/
├── app/                       # Paginas (App Router)
│   ├── page.tsx               # Landing
│   ├── login/page.tsx         # Login
│   ├── register/page.tsx      # Registro
│   └── dashboard/
│       ├── layout.tsx         # Layout protegido con Navbar
│       ├── page.tsx           # Dashboard principal
│       ├── almacenes/         # Gestion de almacenes
│       ├── productos/         # Gestion de productos
│       ├── movimientos/       # Historial y operaciones de stock
│       └── usuarios/          # Gestion de usuarios
├── components/
│   ├── layout/
│   │   ├── navbar.tsx         # Barra de navegacion
│   │   └── global-search.tsx  # Buscador global (productos, almacenes)
│   ├── ui/                    # Libreria de componentes compartidos
│   │   ├── index.ts           # Barrel export
│   │   ├── button.tsx         # Boton (primary/secondary/danger/ghost)
│   │   ├── card.tsx           # Contenedor card
│   │   ├── table.tsx          # Table, Th, Tr, Td, TableEmpty
│   │   ├── form-field.tsx     # Input, Select, Textarea, Field, FormGrid
│   │   ├── page-header.tsx    # Titulo de pagina con back link y acciones
│   │   ├── alert.tsx          # Alertas (error/warning/info/success)
│   │   ├── badge.tsx          # Badge con colores
│   │   ├── tabs.tsx           # Navegacion por tabs
│   │   ├── confirm-modal.tsx  # Modal de confirmacion
│   │   ├── role-badge.tsx     # Badge de rol de usuario
│   │   └── layout-badge.tsx   # Badge de tipo de almacen
│   ├── users/
│   │   └── user-form.tsx      # Formulario compartido crear/editar
│   ├── warehouses/
│   │   └── reconfigure-form.tsx # Formulario de reconfiguracion
│   ├── auth-provider.tsx      # Inicializacion de sesion
│   └── protected-route.tsx    # Redireccion si no autenticado
├── stores/                    # Estado global (Zustand)
│   ├── auth.store.ts          # Sesion y perfil
│   ├── users.store.ts         # Usuarios
│   ├── warehouses.store.ts    # Almacenes, ubicaciones, miembros
│   ├── categories.store.ts    # Categorias
│   ├── products.store.ts      # Productos e inventario
│   └── movements.store.ts     # Movimientos
└── lib/
    └── supabase.ts            # Cliente Supabase del frontend
```

## Estado con Zustand

Cada store:
- Exporta un hook `use{Nombre}Store`
- Obtiene el token de sesion via `supabase.auth.getSession()`
- Envia peticiones al backend con `Authorization: Bearer {token}`
- Gestiona estados de `loading` y `error`

## Paginas del dashboard

| Ruta | Funcionalidad |
|------|---------------|
| `/dashboard` | Panel principal con accesos directos |
| `/dashboard/almacenes` | Lista, crear, detalle (ubicaciones, miembros, config) |
| `/dashboard/productos` | Lista con busqueda, crear, detalle (inventario) |
| `/dashboard/movimientos` | 4 tabs: historial, entrada, salida, mover |
| `/dashboard/usuarios` | Lista, crear, editar usuarios |

## Libreria de componentes (`components/ui/`)

Componentes compartidos reutilizados en todas las paginas. Importar via barrel:

```tsx
import { Button, Card, PageHeader, Alert, Badge, Tabs } from "@/components/ui";
import { Table, TableWrapper, Th, Tr, Td, TableEmpty } from "@/components/ui";
import { Input, Select, Textarea, Field, FormGrid } from "@/components/ui";
```

| Componente | Variantes / Props principales |
| ---------- | ----------------------------- |
| `Button` | variant: primary, secondary, danger, dangerFilled, ghost / size: sm, md, lg |
| `Card` | compact, onClick |
| `PageHeader` | title, subtitle, backHref, actions |
| `Alert` | variant: error, warning, info, success / onClose |
| `Badge` | color: default, blue, green, red, yellow, purple / small |
| `Tabs` | tabs, active, onChange |
| `Table` / `Th` / `Tr` / `Td` | align: left, right |
| `Input` / `Select` / `Textarea` | label, fullWidth |
| `Field` / `FormGrid` | label, bold, fullWidth |

## Estilos

- **CSS Modules** (`.module.css`) para todos los componentes y paginas
- Componentes compartidos tienen su propio CSS module en `components/ui/`
- Estilos especificos de pagina en `page.module.css` locales
- Estilos dinamicos (colores condicionales) usan `style={{ }}` inline

## Buscador global

`GlobalSearch` en la navbar busca productos (por nombre/SKU) y almacenes en tiempo real usando los stores de Zustand. Filtra localmente sin endpoint adicional.

## Proteccion de rutas

- `AuthProvider` inicializa la sesion de Supabase al montar la app
- `ProtectedRoute` redirige a `/login` si no hay sesion activa
- El `dashboard/layout.tsx` envuelve todas las paginas del dashboard

## Variables de entorno

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

## Comandos

```bash
npm run dev       # Servidor de desarrollo (puerto 3000)
npm run build     # Build de produccion
npm run start     # Servir build
npm test          # Ejecutar tests
npm run lint      # Linting con ESLint
```
