# Plan de Trabajo (4 Semanas)

## Semana 1 – Fundamentos y Configuración

- Configurar repositorio privado y políticas de trabajo (branching, convenciones).
- Documentar visión, requerimientos y arquitectura base.
- Preparar entorno: Node.js, gestor de paquetes, TypeScript, ESLint/Prettier.
- Scaffold del backend (`apps/api`) con estructura de carpetas, middlewares básicos y conexión a SQL Server (Prisma inicial).
- Scaffold del frontend (`apps/web`) con layout, rutas y autenticación mock.
- Definir modelo de datos inicial y generar `database/schema.sql`.

## Semana 2 – Núcleo del Negocio

- Implementar autenticación JWT completa (registro por roles, refresh tokens).
- Desarrollar módulos de catálogos (clínicas, consultorios) y pacientes.
- Construir flujo de triaje: formularios, validaciones y endpoints asociados.
- Integrar Socket.IO para eventos de cola en tiempo real.
- Crear vistas preliminares: panel de recepción y panel médico.
- Escribir primeras pruebas unitarias de servicios y componentes clave.

## Semana 3 – Colas, Displays y Reportes

- Implementar algoritmo de colas (prioridad + FIFO) y acciones de panel médico.
- Construir display público con actualizaciones automáticas.
- Integrar métricas básicas de tiempos de espera y atenciones completadas.
- Mejorar manejo de estados en frontend (React Query, Zustand).
- Añadir reportes exportables y bitácora de actividad.
- Ejecutar pruebas de integración y ajustar documentación técnica.

## Semana 4 – Endurecimiento y Despliegue

- Optimizar seguridad (rate limiting, CORS, logging).
- Completar pruebas end-to-end y automatizar pipeline CI/CD.
- Preparar scripts de despliegue en hosting web elegido (API + web).
- Realizar pruebas de humo en entorno productivo y monitoreo básico.
- Grabar video de demostración y documentar guía de usuario.
- Entregar URL pública, repositorio con acceso docente y script SQL final.
