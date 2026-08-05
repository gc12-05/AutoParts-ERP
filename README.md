# AutoParts ERP

Sistema ERP web para la administración integral de una empresa de autopartes: ventas, inventario, compras, clientes, proveedores, cotizaciones, facturación y reportes, en una sola plataforma.

![status](https://img.shields.io/badge/status-MVP%20funcional-F2A93B) ![node](https://img.shields.io/badge/node-20.x-3B4B5C) ![license](https://img.shields.io/badge/license-MIT-8FA3B5)

---

## Índice

1. [Arquitectura](#arquitectura)
2. [Stack tecnológico](#stack-tecnológico)
3. [Módulos](#módulos)
4. [Modelo de datos](#modelo-de-datos)
5. [Seguridad y roles](#seguridad-y-roles)
6. [Instalación local](#instalación-local)
7. [Despliegue con Docker](#despliegue-con-docker)
8. [Estructura del proyecto](#estructura-del-proyecto)
9. [API REST](#api-rest)
10. [Roadmap](#roadmap)

---

## Arquitectura

El backend sigue una **arquitectura MVC** desacoplada:

```
Rutas (routes) → Middlewares (auth/permisos) → Controladores (controllers) → Prisma ORM → PostgreSQL
```

- **Modelo**: definido en `prisma/schema.prisma`, con migraciones versionadas.
- **Vista**: SPA en React consumiendo la API REST vía Axios (JSON + multipart para archivos).
- **Controlador**: lógica de negocio en `src/controllers`, aislada de las rutas y de Prisma directo.

El frontend usa **Context API** para sesión (`AuthContext`) y tema (`ThemeContext`), componentes reutilizables (`CatalogPage`, `Modal`, `KpiCard`) para evitar duplicación entre módulos de catálogo similares.

## Stack tecnológico

**Frontend**
- React 18 + Vite
- TailwindCSS (tokens de diseño propios, modo oscuro por clase)
- Chart.js / react-chartjs-2 (gráficas del dashboard)
- Framer Motion (animaciones y transiciones)
- html5-qrcode (escaneo de QR y código de barras vía cámara)
- Axios con interceptores de refresh token automático

**Backend**
- Node.js + Express
- Prisma ORM + PostgreSQL
- JWT (access + refresh token) + bcrypt
- PDFKit (cotizaciones y facturas en PDF)
- ExcelJS (exportación de reportes)
- QRCode (generación de códigos QR por producto)
- Multer (carga de fotografías de producto)
- node-cron + pg_dump (respaldos automáticos programados)
- Helmet, CORS, express-rate-limit (seguridad HTTP)

## Módulos

| Módulo | Descripción |
|---|---|
| **Dashboard** | Ventas del día/mes, ganancias, compras del mes, productos más vendidos, clientes frecuentes, alertas de stock, gráficas de ventas/compras/inventario/ganancia |
| **Productos** | Nombre, marca, modelo, categoría, SKU, código QR (autogenerado), código de barras, costo, precio, stock, stock mínimo, ubicación en almacén, fotografía |
| **Inventario** | Historial completo de movimientos (entradas, salidas, ajustes, devoluciones) y alertas de stock bajo |
| **Compras** | Órdenes de compra a proveedores con recepción de inventario transaccional |
| **Ventas** | Punto de venta con buscador y escáner, control atómico de stock, cálculo de ganancia por venta |
| **Cotizaciones** | Generación de PDF profesional, vigencia configurable |
| **Facturación** | Emisión de factura a partir de una venta ya completada, con PDF |
| **Clientes / Proveedores** | CRUD con búsqueda |
| **Marcas / Categorías** | Catálogos base para productos |
| **Usuarios / Roles / Permisos** | RBAC granular por código de permiso (`products.create`, `sales.cancel`, etc.), gestionable desde la UI |
| **Reportes** | Exportación a Excel de ventas, inventario y compras |
| **Bitácora** | Registro de auditoría de acciones sensibles (login, altas, bajas, cancelaciones) |

## Modelo de datos

Entidades principales (ver `backend/prisma/schema.prisma` para el detalle completo):

`User`, `Role`, `Permission`, `RolePermission`, `Brand`, `Category`, `Product`, `Client`, `Supplier`, `InventoryMove`, `Purchase`, `PurchaseItem`, `Sale`, `SaleItem`, `Quote`, `QuoteItem`, `Invoice`, `AuditLog`.

Las ventas, compras y cambios de stock se ejecutan dentro de **transacciones Prisma** (`$transaction`) para garantizar consistencia: nunca se descuenta stock sin registrar el movimiento correspondiente, y viceversa.

## Seguridad y roles

- Autenticación **JWT** de corta duración (access token) + refresh token de 7 días.
- Contraseñas con **bcrypt** (12 salt rounds).
- **RBAC de dos niveles**: por rol (`Administrador`, `Gerente`, `Vendedor`, `Almacenista`) y por permiso granular asignable desde el módulo de Roles.
- El rol `Administrador` tiene acceso total implícito; los demás roles solo ven en el menú los módulos permitidos.
- Rate limiting en el endpoint de login para mitigar fuerza bruta.
- Bitácora (`AuditLog`) de acciones sensibles con usuario, IP y detalle.

**Usuario de prueba tras el seed:**

```
Usuario:    admin
Contraseña: Admin123!
```

## Instalación local

### Requisitos
- Node.js 20+
- PostgreSQL 16+ (o usar el `docker-compose.yml` solo para la base de datos)

### 1. Backend

```bash
cd backend
cp .env.example .env       # ajusta DATABASE_URL y los secretos JWT
npm install
npx prisma migrate dev     # crea las tablas
npm run prisma:seed        # roles, permisos y usuario admin
npm run dev                # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

El frontend usa un proxy de Vite hacia `http://localhost:4000` para `/api` y `/uploads`, configurado en `vite.config.js`.

## Despliegue con Docker

Levanta todo el stack (PostgreSQL + API + frontend) con un solo comando:

```bash
docker compose up -d --build
```

- Frontend: [http://localhost:8080](http://localhost:8080)
- API: [http://localhost:4000/api/health](http://localhost:4000/api/health)
- PostgreSQL: `localhost:5432` (usuario/clave `autoparts`/`autoparts`)

Al iniciar, el contenedor del backend ejecuta `prisma migrate deploy` automáticamente. Ejecuta el seed manualmente la primera vez:

```bash
docker compose exec backend npm run prisma:seed
```

Los respaldos automáticos (`pg_dump`, cron diario a las 3am por defecto) se guardan en el volumen `backend_backups`, configurable vía `BACKUP_CRON` en el `docker-compose.yml`.

## Estructura del proyecto

```
autoparts-erp/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # modelo de datos completo
│   │   └── seed.js             # roles, permisos, admin inicial
│   └── src/
│       ├── config/             # prisma client, multer
│       ├── controllers/        # lógica de negocio por módulo
│       ├── middleware/         # auth (JWT/RBAC), manejo de errores
│       ├── routes/             # definición de endpoints REST
│       ├── services/           # PDF, bitácora, respaldos
│       └── app.js / server.js
├── frontend/
│   └── src/
│       ├── components/         # Modal, KpiCard, BarcodeScanner, ProtectedRoute
│       ├── context/            # AuthContext, ThemeContext
│       ├── layouts/            # AppLayout (sidebar + topbar)
│       ├── pages/              # un archivo por módulo
│       └── services/api.js     # cliente Axios con refresh automático
└── docker-compose.yml
```

## API REST

Todas las rutas viven bajo `/api` y requieren `Authorization: Bearer <token>` salvo `/auth/login`.

| Recurso | Rutas principales |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `POST /auth/logout` |
| Productos | `GET/POST /products`, `PUT/DELETE /products/:id`, `GET /products/scan/:code`, `PATCH /products/:id/stock` |
| Ventas | `GET/POST /sales`, `PATCH /sales/:id/cancel` |
| Compras | `GET/POST /purchases`, `PATCH /purchases/:id/receive` |
| Cotizaciones | `GET/POST /quotes`, `POST /quotes/:id/pdf` |
| Facturas | `GET/POST /invoices` |
| Clientes / Proveedores / Marcas / Categorías | `GET/POST /:recurso`, `PUT/DELETE /:recurso/:id` |
| Dashboard | `GET /dashboard/summary`, `GET /dashboard/charts` |
| Inventario | `GET /inventory/movements`, `GET /inventory/alerts` |
| Reportes | `GET /reports/{sales,inventory,purchases}/export` (descarga `.xlsx`) |
| Usuarios / Roles | `GET/POST /users`, `PUT /roles/:id/permissions` |

## Roadmap

- [ ] Notificaciones push de stock bajo (email/webhook)
- [ ] Multi-sucursal / multi-almacén
- [ ] Facturación con timbrado CFDI real (integración con PAC)
- [ ] App móvil dedicada para almacenistas (escaneo offline)
- [ ] Panel de auditoría (bitácora) navegable desde la UI

---

Construido con arquitectura limpia, RBAC granular y transacciones atómicas para garantizar la integridad del inventario en cada operación.
