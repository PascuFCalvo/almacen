# Gestor de Almacen

Sistema de gestion de almacenes construido con Node.js (backend) y Next.js (frontend).

## Tecnologias

| Capa | Tecnologia |
|------|-----------|
| Frontend | Next.js 15, React 19, TypeScript, Zustand |
| Backend | Node.js, Express 4, TypeScript |
| Base de datos | Supabase (PostgreSQL) |
| Autenticacion | Supabase Auth |
| Testing | Jest, Supertest, React Testing Library |

## Estructura del proyecto

```
almacen/
├── backend/                 # API REST con Express
│   └── src/
│       ├── config/          # Clientes Supabase
│       ├── database/        # Migraciones SQL y seeds
│       ├── features/        # Modulos por feature
│       │   ├── auth/        # Autenticacion
│       │   ├── categories/  # Categorias de productos
│       │   ├── health/      # Health check
│       │   ├── movements/   # Movimientos de stock
│       │   ├── products/    # Productos e inventario
│       │   ├── users/       # Gestion de usuarios
│       │   └── warehouses/  # Almacenes y ubicaciones
│       └── shared/          # Middlewares compartidos
├── frontend/                # App Next.js
│   └── src/
│       ├── app/             # Paginas (App Router)
│       │   ├── login/
│       │   ├── register/
│       │   └── dashboard/
│       │       ├── almacenes/
│       │       ├── productos/
│       │       ├── movimientos/
│       │       └── usuarios/
│       ├── components/      # Componentes reutilizables
│       │   ├── ui/          # Libreria compartida (Button, Card, Table, etc.)
│       │   ├── layout/      # Navbar, GlobalSearch
│       ├── stores/          # Estado global (Zustand)
│       └── lib/             # Utilidades
└── package.json             # Monorepo con npm workspaces
```

## Requisitos previos

- Node.js >= 18
- npm >= 9
- Proyecto en [Supabase](https://supabase.com) con las migraciones aplicadas

## Instalacion

```bash
# Clonar repositorio
git clone <repo-url>
cd almacen

# Instalar dependencias
npm install
```

## Configuracion

### Backend (`backend/.env`)

```env
PORT=3001
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
```

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

### Base de datos

Ejecuta las migraciones en orden en el SQL Editor de Supabase:

1. `001_create_profiles.sql` — Perfiles de usuario con RLS
2. `002_fix_profiles_rls.sql` — Funcion `is_admin()` para evitar recursion RLS
3. `003_add_email_to_profiles.sql` — Email en perfiles
4. `004_create_warehouses.sql` — Almacenes y ubicaciones
5. `005_create_warehouse_members.sql` — Miembros de almacen
6. `006_create_products.sql` — Productos, categorias e inventario
7. `007_create_movements.sql` — Registro de movimientos
8. `008_movements_view.sql` — Vista de movimientos con usuario

## Comandos

```bash
# Desarrollo
npm run dev              # Backend + Frontend
npm run dev:backend      # Solo backend (puerto 3001)
npm run dev:frontend     # Solo frontend (puerto 3000)

# Tests
npm test                 # Todos los tests
npm run test:backend     # Solo backend
npm run test:frontend    # Solo frontend

# Build
npm run build            # Compilar todo

# Base de datos
npm run seed --workspace=backend         # Seed de usuarios
npm run seed:reset --workspace=backend   # Reset + seed
```

## API Endpoints

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Registro de usuario |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/users` | Listar usuarios |
| POST | `/api/users` | Crear usuario |
| PUT | `/api/users/:id` | Actualizar usuario |
| DELETE | `/api/users/:id` | Eliminar usuario |
| GET | `/api/warehouses` | Listar almacenes |
| POST | `/api/warehouses` | Crear almacen |
| GET | `/api/warehouses/:id` | Detalle de almacen |
| PUT | `/api/warehouses/:id` | Actualizar almacen |
| DELETE | `/api/warehouses/:id` | Eliminar almacen |
| PUT | `/api/warehouses/:id/reconfigure` | Reconfigurar layout |
| GET | `/api/warehouses/:id/locations` | Ubicaciones del almacen |
| POST | `/api/warehouses/:id/members` | Agregar miembro |
| GET | `/api/warehouses/:id/members` | Listar miembros |
| PUT | `/api/warehouses/:id/members/:userId` | Actualizar rol |
| DELETE | `/api/warehouses/:id/members/:userId` | Eliminar miembro |
| GET | `/api/categories` | Listar categorias |
| POST | `/api/categories` | Crear categoria |
| PUT | `/api/categories/:id` | Actualizar categoria |
| DELETE | `/api/categories/:id` | Eliminar categoria |
| GET | `/api/products` | Listar productos |
| POST | `/api/products` | Crear producto |
| GET | `/api/products/:id` | Detalle de producto |
| PUT | `/api/products/:id` | Actualizar producto |
| DELETE | `/api/products/:id` | Eliminar producto |
| GET | `/api/products/:id/inventory` | Inventario del producto |
| POST | `/api/products/:id/inventory` | Asignar stock a ubicacion |
| PUT | `/api/products/:id/inventory/:entryId` | Actualizar cantidad |
| DELETE | `/api/products/:id/inventory/:entryId` | Eliminar de ubicacion |
| GET | `/api/movements` | Listar movimientos (filtros: product_id, warehouse_id, type) |
| POST | `/api/movements/entry` | Entrada de stock |
| POST | `/api/movements/exit` | Salida de stock |
| POST | `/api/movements/move` | Mover entre ubicaciones |

## Roles de usuario

| Rol | Descripcion |
|-----|-------------|
| `admin` | Acceso total al sistema |
| `supervisor` | Supervision de almacenes |
| `almacenero` | Operaciones de almacen |

## Tipos de almacen

| Layout | Descripcion | Formato ubicacion |
|--------|-------------|-------------------|
| `aisles` | Pasillos con estanterias | `P{pasillo}-E{estanteria}-N{nivel}` |
| `zones` | Zonas con posiciones | `Z{zona}-P{posicion}` |
| `grid` | Cuadricula filas x columnas | `F{fila}-C{columna}` |
| `blocks` | Bloques con niveles | `B{bloque}-N{nivel}-P{posicion}` |

## Tipos de movimiento

| Tipo | Descripcion |
|------|-------------|
| `product_created` | Producto creado |
| `product_updated` | Producto actualizado |
| `product_deleted` | Producto eliminado |
| `stock_assigned` | Stock asignado a ubicacion |
| `stock_removed` | Stock eliminado de ubicacion |
| `stock_adjusted` | Cantidad ajustada |
| `stock_entry` | Entrada de stock (proveedor) |
| `stock_exit` | Salida de stock (expedicion) |
| `stock_moved` | Movimiento entre ubicaciones |

## Despliegue

### Frontend (Vercel)

1. Importa el repositorio en [vercel.com](https://vercel.com)
2. Configura:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
3. Anade las variables de entorno:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   NEXT_PUBLIC_API_URL=https://tu-backend.railway.app/api
   ```

4. Deploy — Vercel detecta Next.js automaticamente

### Backend (Railway)

1. Crea un nuevo proyecto en [railway.app](https://railway.app)
2. Conecta el repositorio de GitHub
3. Configura:
   - **Root Directory:** `backend`
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
4. Anade las variables de entorno:

   ```env
   PORT=3001
   SUPABASE_URL=https://tu-proyecto.supabase.co
   SUPABASE_ANON_KEY=tu-anon-key
   SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
   ```

5. Railway asigna un dominio publico automaticamente

### Base de datos (Supabase)

La base de datos ya esta alojada en Supabase. Solo necesitas:

1. Ejecutar las migraciones (001-008) en el SQL Editor
2. Verificar que RLS esta habilitado en todas las tablas
3. Copiar las claves del proyecto (Settings > API) a las variables de entorno

### Alternativas

| Servicio | Frontend | Backend |
| -------- | -------- | ------- |
| Vercel | Si | No (solo serverless) |
| Railway | Si | Si |
| Render | Si | Si (free tier disponible) |
| Fly.io | Si | Si |
| Netlify | Si (con adaptador) | No |

## Arquitectura

- **MVC** — Separacion Modelo-Vista-Controlador
- **SOLID** — Principios de diseno orientado a objetos
- **DRY** — No repetir logica, extraer a modulos reutilizables
- **Feature-based** — Organizacion por funcionalidad, no por capa
- **TDD** — Tests primero (Red-Green-Refactor)

## Convenciones

- TypeScript en modo estricto
- Archivos en `kebab-case`
- Codigo en ingles, textos de UI en espanol
- Autenticacion via Bearer token en headers
- RLS en Supabase con `is_admin()` para bypass administrativo
