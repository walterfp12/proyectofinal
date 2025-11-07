# Requerimientos del Sistema

## Requerimientos Funcionales

1. **Gestión de usuarios y roles**
   - Registrar usuarios con roles: administrador, enfermería (triaje), médico y display.
   - Iniciar sesión y emitir tokens JWT (access + refresh).
   - Asignar permisos por rol a nivel de API y vistas en el frontend.

2. **Catálogos**
   - Crear, actualizar, listar y desactivar clínicas/consultorios.
   - Configurar niveles de prioridad, capacidad y orden de atención por clínica.

3. **Registro de pacientes**
   - Alta de pacientes con datos personales mínimos, historial y motivo de consulta.
   - Búsqueda rápida de pacientes recurrentes por DPI, nombre o número de expediente.

4. **Preclasificación (Triaje)**
   - Capturar signos vitales básicos, categoría de prioridad y observaciones.
   - Asignar clínica destino y colocar al paciente en la cola correspondiente.
   - Registrar el usuario responsable del triaje y la hora del evento.

5. **Gestión de colas**
   - Mostrar lista ordenada de pacientes por clínica.
   - Actualizar estado del turno (espera, llamado, en consulta, finalizado, ausente).
   - Permitir reordenar o reasignar pacientes bajo reglas de negocio.
   - Emitir eventos en tiempo real para sincronizar paneles y displays.

6. **Panel médico**
   - Visualizar pacientes en espera por consultorio.
   - Llamar al siguiente paciente según prioridad, saltar turnos o marcar ausencias.
   - Finalizar consulta registrando diagnóstico/resumen y duración.

7. **Display público**
   - Mostrar en pantalla los turnos llamados y los próximos en pasar.
   - Actualizar automáticamente sin interacción del usuario final.

8. **Reportes y métricas**
   - Generar reportes de tiempos de espera, atenciones y ausencias.
   - Exportar listados clave en formato CSV o PDF.

9. **Administración**
   - Configurar parámetros globales (colores, mensajes, tiempos estándar).
   - Gestionar tokens de servicio para displays u otras integraciones.
   - Llevar bitácora de actividades relevantes para auditoría.

## Requerimientos No Funcionales

1. **Seguridad**
   - Autenticación JWT con expiración configurable y refresh token rotativo.
   - Hash de contraseñas con bcrypt y política mínima de complejidad.
   - Registro de auditoría para operaciones críticas.
   - Cifrado TLS en tránsito (dependiente del hosting).

2. **Disponibilidad**
   - Arquitectura capaz de ejecutarse en entornos cloud con autoescalado básico.
   - Manejo de reconexiones WebSocket para evitar pérdida de eventos.

3. **Rendimiento**
   - Tiempo de respuesta de API menor a 300 ms para operaciones estándares.
   - Capacidad para manejar al menos 200 turnos simultáneos con tiempos de cola actualizados en menos de 1 segundo.

4. **Mantenibilidad**
   - Código dividido en módulos y capas con pruebas unitarias y de integración.
   - Uso de TypeScript en frontend y backend.
   - Documentación técnica actualizada (OpenAPI, diagramas, guías de despliegue).

5. **Escalabilidad**
   - Capacidad de incorporar nuevas clínicas, roles y tipos de colas sin refactorizaciones profundas.
   - Diseño preparado para migrar a servicios distribuidos (ej. colas con Redis).

6. **Usabilidad**
   - Interfaz responsiva optimizada para monitores y tablets.
   - Accesibilidad AA (contrastes, navegación por teclado, lector de pantalla).

7. **Despliegue**
   - Soporte para entornos `development`, `staging` y `production`.
   - Scripts de infraestructura reproducibles (Docker Compose y pipelines CI/CD).
