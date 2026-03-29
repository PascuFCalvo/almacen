# Servicios planificados — Gestor de Almacen

Documento de referencia con todos los servicios propuestos para convertir la aplicacion en un WMS completo y funcional.

> Estado: pendiente de priorizar y planificar

---

## Ya implementado

| Servicio | Descripcion |
|----------|-------------|
| Usuarios y roles | Admin, supervisor, almacenero con permisos diferenciados |
| Almacenes | CRUD con 4 layouts (pasillos, zonas, cuadricula, bloques) |
| Visualizacion 2D/3D | Planta interactiva con react-konva y Three.js |
| Productos y categorias | Catalogo de productos con categorizacion |
| Inventario por ubicacion | Stock asignado a ubicaciones concretas |
| Movimientos de stock | Entrada, salida y traslado entre ubicaciones |
| Miembros por almacen | Asignacion de usuarios a almacenes con rol |

---

## Servicios propuestos

### 1. Alertas de stock minimo/maximo

- **Descripcion:** Definir umbrales (minimo y maximo) por producto. Cuando el stock total cruce un umbral, generar una alerta visible en el dashboard y opcionalmente una notificacion.
- **Impacto:** Evita roturas de stock y sobrestock.
- **Alcance backend:**
  - Campos `stock_min` y `stock_max` en tabla `products`
  - Endpoint GET `/api/alerts` que devuelva productos fuera de rango
- **Alcance frontend:**
  - Indicador visual en la lista de productos (icono/badge)
  - Seccion de alertas en el dashboard
- **Prioridad:** Alta
- **Estado:** Pendiente

---

### 2. Ordenes de entrada (recepciones)

- **Descripcion:** Flujo completo para recibir mercancia: crear orden de entrada con productos esperados, registrar la recepcion real (verificando cantidades), y ubicar automaticamente el stock.
- **Impacto:** Controla el proceso de recepcion y detecta discrepancias.
- **Alcance backend:**
  - Tabla `entry_orders` (proveedor, fecha esperada, estado)
  - Tabla `entry_order_lines` (producto, cantidad esperada, cantidad recibida)
  - Endpoints CRUD + endpoint de confirmacion que genera movimientos
- **Alcance frontend:**
  - Pagina de ordenes de entrada con lista y detalle
  - Formulario de recepcion con verificacion linea por linea
  - Estados visuales: pendiente, en recepcion, completada, con discrepancias
- **Prioridad:** Alta
- **Estado:** Pendiente

---

### 3. Ordenes de salida (expediciones)

- **Descripcion:** Flujo para preparar envios: crear orden con productos a expedir, generar picking list (que ubicaciones recoger), confirmar preparacion y marcar como expedido.
- **Impacto:** Organiza la salida de mercancia y optimiza el picking.
- **Alcance backend:**
  - Tabla `exit_orders` (cliente/destino, fecha, estado)
  - Tabla `exit_order_lines` (producto, cantidad, ubicacion sugerida)
  - Endpoints CRUD + endpoint de confirmacion
- **Alcance frontend:**
  - Pagina de ordenes de salida
  - Vista de picking list optimizada para operarios
  - Estados: pendiente, en preparacion, preparada, expedida
- **Prioridad:** Alta
- **Estado:** Pendiente

---

### 4. Inventario ciclico (conteos)

- **Descripcion:** Programar conteos parciales del almacen por zona, categoria o rotacion. Los operarios registran lo que encuentran y el sistema detecta discrepancias con el stock teorico.
- **Impacto:** Mantiene la precision del inventario sin parar la operacion.
- **Alcance backend:**
  - Tabla `stock_counts` (almacen, fecha, estado, tipo filtro)
  - Tabla `stock_count_lines` (ubicacion, producto, cantidad teorica, cantidad real)
  - Endpoint para generar conteo, registrar resultados y aplicar ajustes
- **Alcance frontend:**
  - Pagina de conteos con historial
  - Formulario de conteo (lista de ubicaciones a contar)
  - Resumen de discrepancias con opcion de ajustar
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 5. Reservas de stock

- **Descripcion:** Reservar unidades de un producto para un pedido o destino sin moverlas fisicamente. El stock reservado se descuenta del disponible pero sigue en su ubicacion hasta que se prepare.
- **Impacto:** Evita vender stock ya comprometido.
- **Alcance backend:**
  - Tabla `stock_reservations` (producto, cantidad, motivo, estado)
  - Logica de stock disponible = stock total - stock reservado
  - Endpoints CRUD de reservas
- **Alcance frontend:**
  - Indicador de stock disponible vs reservado en producto
  - Gestion de reservas (crear, liberar, convertir en salida)
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 6. Lotes y caducidades

- **Descripcion:** Asociar numero de lote y fecha de caducidad al stock. Alertar sobre productos proximos a vencer. Permitir trazabilidad por lote.
- **Impacto:** Esencial para alimentacion, farmacia y cualquier producto perecedero.
- **Alcance backend:**
  - Campos `batch_number` y `expiry_date` en `inventory` o tabla separada `stock_batches`
  - Endpoint de alertas de caducidad (productos que vencen en X dias)
  - Filtros de movimientos por lote
- **Alcance frontend:**
  - Campos de lote/caducidad en formularios de entrada
  - Vista de productos proximos a vencer
  - Filtro por lote en historial de movimientos
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 7. Numeros de serie

- **Descripcion:** Tracking individual por unidad para productos de alto valor. Cada unidad tiene un numero de serie unico y un historial propio.
- **Impacto:** Trazabilidad unitaria para electronica, maquinaria, etc.
- **Alcance backend:**
  - Tabla `serial_numbers` (producto, numero serie, estado, ubicacion actual)
  - Historial de movimientos por numero de serie
- **Alcance frontend:**
  - Registro de numeros de serie en entrada de stock
  - Busqueda por numero de serie
  - Historial individual
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 8. Historial completo por producto (timeline)

- **Descripcion:** Vista tipo timeline que muestre todo lo que ha ocurrido con un producto: creacion, entradas, salidas, traslados, ajustes, cambios de precio, etc.
- **Impacto:** Visibilidad total para auditorias y troubleshooting.
- **Alcance backend:**
  - Ya existe parcialmente con la tabla `movements`
  - Endpoint dedicado con paginacion y filtros
- **Alcance frontend:**
  - Componente timeline visual en la pagina de detalle del producto
  - Filtros por tipo de evento y rango de fechas
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 9. Sugerencia de ubicacion optima

- **Descripcion:** Al recibir stock, el sistema sugiere la mejor ubicacion basandose en: proximidad a productos de la misma categoria, rotacion del producto, peso, y ocupacion actual de la zona.
- **Impacto:** Reduce tiempos de ubicacion y mejora la eficiencia del picking.
- **Alcance backend:**
  - Algoritmo de scoring de ubicaciones basado en reglas configurables
  - Endpoint GET `/api/products/:id/suggested-location?warehouse_id=X`
- **Alcance frontend:**
  - Sugerencia visible al asignar stock a ubicacion
  - Opcion de aceptar o elegir manualmente
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 10. Analisis de rotacion ABC

- **Descripcion:** Clasificar automaticamente los productos en A (alta rotacion, ~20% de productos = ~80% de movimientos), B (media) y C (baja). Actualizar periodicamente.
- **Impacto:** Base para decisiones de ubicacion, conteo y compras.
- **Alcance backend:**
  - Calculo basado en movimientos de los ultimos N dias
  - Endpoint GET `/api/analytics/abc?warehouse_id=X&days=90`
- **Alcance frontend:**
  - Vista con tabla y grafico de distribucion ABC
  - Badge ABC en lista de productos
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 11. Mapa de calor de ocupacion

- **Descripcion:** Sobre la visualizacion 2D/3D existente, superponer un mapa de calor que muestre zonas con mayor/menor ocupacion, o mayor/menor actividad (movimientos).
- **Impacto:** Identifica cuellos de botella y zonas infrautilizadas.
- **Alcance backend:**
  - Endpoint de estadisticas por ubicacion (ocupacion + movimientos recientes)
- **Alcance frontend:**
  - Modo "mapa de calor" en el floor plan existente
  - Gradiente de color segun metrica seleccionada
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 12. Gestion de proveedores

- **Descripcion:** Catalogo de proveedores con datos de contacto, productos que suministran, condiciones y historial de compras.
- **Impacto:** Centraliza la informacion de aprovisionamiento.
- **Alcance backend:**
  - Tabla `suppliers` (nombre, contacto, email, telefono, notas)
  - Tabla `product_suppliers` (producto, proveedor, precio, referencia proveedor)
  - Endpoints CRUD
- **Alcance frontend:**
  - Pagina de proveedores en el dashboard
  - Asociar proveedores a productos
  - Historial de recepciones por proveedor
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 13. Gestion de clientes/destinos

- **Descripcion:** Registro de clientes o destinos a los que se expide mercancia, con datos de contacto y direccion de envio.
- **Impacto:** Necesario para ordenes de salida y trazabilidad de envios.
- **Alcance backend:**
  - Tabla `customers` (nombre, contacto, direccion, notas)
  - Relacion con ordenes de salida
- **Alcance frontend:**
  - Pagina de clientes en el dashboard
  - Selector de cliente en ordenes de salida
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 14. Ordenes de compra

- **Descripcion:** Crear pedidos a proveedores cuando el stock de un producto baja del minimo. Puede ser manual o con sugerencia automatica basada en alertas.
- **Impacto:** Cierra el ciclo de reaprovisionamiento.
- **Alcance backend:**
  - Tabla `purchase_orders` (proveedor, fecha, estado)
  - Tabla `purchase_order_lines` (producto, cantidad, precio unitario)
  - Relacion con ordenes de entrada al recibir
- **Alcance frontend:**
  - Pagina de ordenes de compra
  - Generacion automatica desde alertas de stock minimo
  - Estados: borrador, enviada, recibida parcialmente, completada
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 15. Dashboard con KPIs

- **Descripcion:** Panel principal con metricas clave: ocupacion total, valor del inventario, movimientos/dia, productos bajo minimo, recepciones/expediciones pendientes, rotacion.
- **Impacto:** Vista ejecutiva para toma de decisiones rapida.
- **Alcance backend:**
  - Endpoint GET `/api/analytics/dashboard` con metricas agregadas
- **Alcance frontend:**
  - Tarjetas con KPIs principales
  - Graficos de tendencia (movimientos ultimos 30 dias, etc.)
  - Resumen de alertas activas
- **Prioridad:** Alta
- **Estado:** Pendiente

---

### 16. Exportacion a Excel/PDF

- **Descripcion:** Generar informes descargables de inventario actual, movimientos por rango de fechas, valoracion de stock, y resultados de conteo.
- **Impacto:** Necesario para auditorias, contabilidad y reportes a direccion.
- **Alcance backend:**
  - Libreria de generacion (exceljs para Excel, pdfkit o similar para PDF)
  - Endpoints de descarga por tipo de informe
- **Alcance frontend:**
  - Botones de exportar en paginas de listados
  - Selector de formato y rango de fechas
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 17. Registro de actividad (audit log)

- **Descripcion:** Log detallado de todas las acciones del sistema: quien hizo que, cuando y desde donde. Inmutable y consultable.
- **Impacto:** Imprescindible para auditorias y resolucion de incidencias.
- **Alcance backend:**
  - Tabla `audit_log` (usuario, accion, entidad, entidad_id, datos antes/despues, timestamp, ip)
  - Middleware que registra automaticamente las acciones
  - Endpoint de consulta con filtros
- **Alcance frontend:**
  - Pagina de actividad con filtros por usuario, accion, fecha
  - Vista de detalle con diff de cambios
- **Prioridad:** Media
- **Estado:** Pendiente

---

### 18. Lectura de codigos de barras/QR

- **Descripcion:** Usar la camara del dispositivo para escanear codigos de barras (EAN/UPC) o QR propios del sistema. Permite entrada rapida en recepciones, picking y conteos.
- **Impacto:** Acelera las operaciones y reduce errores manuales.
- **Alcance backend:**
  - Campo `barcode` en productos
  - Endpoint de busqueda por codigo de barras
  - Generacion de QR para ubicaciones
- **Alcance frontend:**
  - Componente de escaner con acceso a camara (libreria tipo `html5-qrcode`)
  - Integracion en formularios de entrada, salida y conteo
  - Generacion e impresion de etiquetas QR para ubicaciones
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 19. Vista movil optimizada

- **Descripcion:** Interfaz simplificada para operarios que trabajan con tablet o movil en el almacen. Acciones rapidas: escanear, confirmar recepcion, hacer picking.
- **Impacto:** Usabilidad real en el dia a dia del almacen.
- **Alcance frontend:**
  - Layout responsive optimizado para pantallas pequenas
  - Modo operario con acciones frecuentes accesibles
  - Botones grandes, pocos pasos por accion
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 20. API publica documentada

- **Descripcion:** Documentacion OpenAPI/Swagger de todos los endpoints para que sistemas externos (ERPs, tiendas online, etc.) puedan integrarse.
- **Impacto:** Permite conectar el WMS con el ecosistema de la empresa.
- **Alcance backend:**
  - Swagger UI servido en `/api/docs`
  - Documentacion OpenAPI generada desde anotaciones o YAML
- **Prioridad:** Baja
- **Estado:** Pendiente

---

### 21. Webhooks

- **Descripcion:** Notificar a URLs externas cuando ocurren eventos relevantes: stock bajo minimo, recepcion completada, expedicion enviada, etc.
- **Impacto:** Integracion event-driven con otros sistemas.
- **Alcance backend:**
  - Tabla `webhooks` (url, eventos suscritos, secreto, activo)
  - Sistema de dispatch con reintentos
  - Endpoints CRUD de webhooks
- **Alcance frontend:**
  - Pagina de configuracion de webhooks
  - Log de envios con estado (exitoso, fallido, reintentado)
- **Prioridad:** Baja
- **Estado:** Pendiente

---

## Resumen por prioridad

### Alta — Core de un WMS funcional

| # | Servicio |
|---|----------|
| 1 | Alertas de stock minimo/maximo |
| 2 | Ordenes de entrada (recepciones) |
| 3 | Ordenes de salida (expediciones) |
| 15 | Dashboard con KPIs |

### Media — Valor operativo real

| # | Servicio |
|---|----------|
| 4 | Inventario ciclico (conteos) |
| 6 | Lotes y caducidades |
| 8 | Historial completo por producto |
| 10 | Analisis de rotacion ABC |
| 11 | Mapa de calor de ocupacion |
| 12 | Gestion de proveedores |
| 13 | Gestion de clientes/destinos |
| 16 | Exportacion a Excel/PDF |
| 17 | Registro de actividad (audit log) |

### Baja — Especificos o avanzados

| # | Servicio |
|---|----------|
| 5 | Reservas de stock |
| 7 | Numeros de serie |
| 9 | Sugerencia de ubicacion optima |
| 14 | Ordenes de compra |
| 18 | Lectura de codigos de barras/QR |
| 19 | Vista movil optimizada |
| 20 | API publica documentada |
| 21 | Webhooks |
