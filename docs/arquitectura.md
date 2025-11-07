# Arquitectura del Sistema Visual de Cola de Turnos

## Visión General

El sistema se concibe como una plataforma web modular compuesta por un **backend de servicios REST + WebSocket**, un **frontend unificado con vistas especializadas por rol** y una **base de datos SQL Server**. Todo se orquesta bajo una arquitectura en tres capas (presentación, lógica de negocio y persistencia) para facilitar la mantenibilidad, la escalabilidad y la integración continua.

- **Presentación (SPA React + Vite):** interfaz única que ofrece paneles diferenciados para recepción/preclasificación, médicos y display público. Consume la API mediante HTTP/JSON y se sincroniza en tiempo real con Socket.IO.
- **Lógica de negocio (API Node.js/Express + TypeScript):** expone endpoints REST protegidos con JWT. Gestiona autenticación, pacientes, clínicas, colas, eventos de turnos y auditoría.
- **Persistencia (SQL Server):** almacena usuarios, clínicas, pacientes, turnos y bitácoras. Se accede mediante Prisma ORM con migraciones versionadas y validaciones a nivel de esquema.

## Módulos Principales

1. **Autenticación y Autorización**
   - Registro controlado por roles (administrador, enfermería, médico, display).
   - Inicio de sesión con JWT (access + refresh tokens).
   - Middlewares de Express para verificar permisos.

2. **Gestión de Catálogos**
   - CRUD de clínicas, consultorios y especialidades.
   - Configuración de orden de prioridad y capacidad.

3. **Registro y Preclasificación**
   - Alta rápida de paciente con datos básicos y motivo de consulta.
  - Asignación de nivel de prioridad (triaje) y clínica destino.
   - Colocación en la cola correspondiente.

4. **Control de Colas**
   - Algoritmo configurable por prioridad y orden FIFO.
   - Eventos de llamada, en consulta, finalizado, ausente y reprogramado.
   - Sincronización en tiempo real con los paneles de médico y display.

5. **Panel Médico**
   - Visualización de pacientes en espera por consultorio.
   - Acciones: llamar siguiente, saltar, marcar ausencia, finalizar atención.

6. **Display Público**
   - Vista autónoma que muestra turnos activos y próximos.
   - Actualización mediante WebSocket sin autenticación interactiva (token de servicio).

7. **Reportes y Auditoría**
   - Historial de atenciones, tiempos de espera y métricas operativas.
   - Registro de eventos críticos (log de auditoría por usuario y acción).

## Flujos de Datos Clave

1. **Inicio de Sesión**
   1. Usuario envía credenciales → API `/auth/login`.
   2. API valida, genera JWT y refresh token.
   3. Frontend guarda tokens (storage seguro) y ajusta la vista según el rol.

2. **Preclasificación y Encolado**
   1. Recepción crea o selecciona paciente → `/patients`.
   2. Envía información de triaje → `/queues/enqueue`.
   3. API agrega turno, emite evento `queue:update` vía Socket.IO.
   4. Panel médico y display reciben actualización inmediata.

3. **Atención Médica**
   1. Panel médico solicita siguiente paciente → `/queues/next`.
   2. API cambia estado del turno y notifica a display.
   3. Al finalizar, médico marca resultado → `/consultations/:id/finish`.
   4. Se registran métricas de tiempo para reportes.

## Estructura del Repositorio

```
proyecto-final/
├── apps/
│   ├── api/          # Backend Node.js/Express en TypeScript
│   └── web/          # Frontend React + Vite con rutas por rol
├── database/
│   └── schema.sql    # Script maestro de SQL Server
├── docs/
│   ├── arquitectura.md
│   ├── requerimientos.md
│   └── plan_trabajo.md
├── package.json      # Root con workspaces y scripts globales
├── pnpm-workspace.yaml (opcional si se usa pnpm)
└── README.md
```

## Tecnologías y Herramientas

- **Backend:** Node.js 20+, Express, TypeScript, Prisma ORM, Zod para validación, JWT, Socket.IO, Winston (logging), Jest/Supertest para pruebas.
- **Frontend:** React 18, Vite, TypeScript, Zustand (estado global), React Query, TailwindCSS, Socket.IO client.
- **Infraestructura:** Docker Compose (SQL Server + servicios), ESLint/Prettier, Husky + lint-staged, GitHub Actions para CI, despliegue sugerido en Render/railway y Vercel/Netlify.

## Consideraciones de Seguridad

- Hash de contraseñas con bcrypt.
- JWT con expiraciones diferenciadas, refresh token rotado.
- CORS configurado con lista blanca.
- Rate limiting en endpoints sensibles.
- Registro de auditoría y timestamps automáticos.

## Escalabilidad y Extensibilidad

- Capacidad para añadir nuevas áreas/roles sin reescribir lógica central.
- Encolado desacoplado: se puede sustituir por un broker (ej. Redis) si la carga crece.
- Frontend con diseño modular que permite usar kioskos de auto-registro a futuro.

