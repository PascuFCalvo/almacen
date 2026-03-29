# Backend — Gestor de Almacen

API REST construida con Express y TypeScript, conectada a Supabase.

## Estructura

```
src/
├── app.ts                    # Configuracion Express y rutas
├── server.ts                 # Entry point
├── config/
│   └── supabase.ts           # Clientes Supabase (Lazy Proxy)
├── database/
│   ├── migrations/           # SQL para ejecutar en Supabase
│   ├── factories/            # Factories para seed
│   └── seed.ts               # Script de seed
├── features/
│   ├── auth/                 # Autenticacion (register, login, logout)
│   ├── categories/           # CRUD de categorias
│   ├── health/               # Health check
│   ├── movements/            # Movimientos de stock
│   ├── products/             # Productos e inventario
│   ├── users/                # Gestion de usuarios (admin)
│   └── warehouses/           # Almacenes, ubicaciones y miembros
└── shared/
    └── middlewares/
        └── auth.middleware.ts # Validacion de Bearer token
```

## Cada feature contiene

| Archivo | Responsabilidad |
|---------|----------------|
| `*.model.ts` | Interfaces y tipos TypeScript |
| `*.controller.ts` | Logica de negocio (metodos estaticos) |
| `*.service.ts` | Servicios auxiliares (si aplica) |
| `*.routes.ts` | Definicion de rutas Express |
| `*.controller.test.ts` | Tests unitarios con mocks |

## Clientes Supabase

- **`supabase`** — Cliente publico (usa `SUPABASE_ANON_KEY`), respeta RLS
- **`supabaseAdmin`** — Cliente admin (usa `SUPABASE_SERVICE_ROLE_KEY`), bypass RLS

Ambos usan un **Lazy Proxy** para evitar errores de variables de entorno durante tests.

## Testing

Los tests mockean:
- `auth.middleware` — Siempre pasa `next()`
- `config/supabase` — Patron chain que simula el query builder de Supabase
- `MovementsService.log` — Evita llamadas encadenadas

```bash
npm test                # Todos los tests
npm run test:watch      # Modo watch
npm run test:coverage   # Con cobertura
```

## Migraciones

Las migraciones se encuentran en `src/database/migrations/` y se ejecutan **manualmente** en el SQL Editor de Supabase, en orden numerico.

## Seed

```bash
npm run seed          # Crea usuarios por defecto
npm run seed:reset    # Elimina y recrea usuarios
```

Los usuarios se crean via `supabaseAdmin.auth.admin.createUser()` con `email_confirm: true`.

## Variables de entorno

```env
PORT=3001
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
```
