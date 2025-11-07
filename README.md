# Sistema Visual de Cola de Turnos para Pacientes

Proyecto final del curso **Desarrollo Web** (2025). La plataforma agiliza el flujo de atención en hospitales mediante un módulo de preclasificación, control de colas en tiempo real y paneles especializados para recepción, personal médico y displays públicos.

## Estructura

- `apps/api`: API REST + WebSocket construida con Node.js, Express y TypeScript.
- `apps/web`: SPA React + Vite con vistas por rol (recepción, médico, display).
- `database/schema.sql`: Script maestro de SQL Server con la estructura de tablas.
- `docs/`: Documentación funcional y técnica (planteamiento, requerimientos, plan de trabajo, arquitectura).

## Requisitos Técnicos

- Node.js 20+
- SQL Server 2019+
- Gestor de paquetes compatible con workspaces (npm, pnpm o yarn)

## Scripts (root)

```bash
# Instalar dependencias en todos los workspaces
npm install

# Iniciar backend en modo desarrollo
npm run dev:api

# Iniciar frontend en modo desarrollo
npm run dev:web

# Ejecutar linters y pruebas (pendiente de implementación)
npm test
```

> Nota: Los scripts específicos de cada aplicación se encuentran en sus respectivos `package.json`.

## Despliegue y Entregables

1. Repositorio privado en GitHub con acceso para `cillescasd1@miumg.edu.gt`.
2. Aplicación desplegada (API + frontend) en servicios cloud.
3. Script SQL de creación y seed de datos básicos.
4. Video corto demostrando funcionalidades y describiendo la arquitectura.

## Documentación Relacionada

- `docs/planteamiento.md`: Contexto y problemática.
- `docs/requerimientos.md`: Requerimientos funcionales y no funcionales.
- `docs/arquitectura.md`: Diseño arquitectónico y estructura de carpetas.
- `docs/plan_trabajo.md`: Cronograma de ejecución (4 semanas).

## Configuración Local Rápida

1. Asegura que Docker (o Colima en macOS) esté en ejecución:
   ```bash
   colima start
   ```
2. Levanta la base de datos SQL Server en Docker:
   ```bash
   docker compose up -d sqlserver
   ```
3. Crea los archivos de entorno partiendo de los ejemplos (`apps/api/.env.example` y `apps/web/.env.example`). El `.env` del backend ya incluye una cadena lista para la instancia local creada en el paso anterior.
4. Instala dependencias en todos los workspaces:
   ```bash
   npm install
   ```
5. Inicializa el esquema y datos semilla ejecutando el script SQL dentro del contenedor (solo la primera vez):
   ```bash
   docker cp database/schema.sql cola-turnos-sqlserver:/tmp/schema.sql
   docker exec -i cola-turnos-sqlserver \
     /opt/mssql-tools/bin/sqlcmd \
     -S localhost -U sa -P 'ColaTurnosPwd123!' \
     -i /tmp/schema.sql
   ```
6. Inicia los servicios en modo desarrollo:
   ```bash
   npm run dev:api   # http://localhost:4000/health
   npm run dev:web   # http://localhost:5173 (o el puerto que Vite indique)
   ```
