# 🚀 Sistema Cola de Turnos - Guía de Inicio Rápido

## ✅ Estado Actual

**¡EL SISTEMA FUNCIONA CORRECTAMENTE!** ✨

- ✅ SQL Server corriendo en Docker con `platform: linux/amd64` (optimizado para Apple Silicon)
- ✅ API Node.js corriendo y conectada a la base de datos
- ✅ 5 usuarios creados con contraseña válida ("123456")
- ✅ Login funcionando perfectamente desde el navegador

## 🎯 Inicio Rápido

### Opción 1: Script Automatizado (Recomendado)

```bash
./start-services.sh
```

Este script:
- Detecta puertos libres automáticamente
- Levanta SQL Server y API en Docker
- Configura SQL Server para escuchar en `0.0.0.0`
- Muestra instrucciones de conexión

### Opción 2: Manual

```bash
# Levantar servicios
docker-compose up -d

# Esperar a que SQL Server esté healthy (puede tomar 30-60 segundos)
docker ps

# Ver logs
docker logs -f cola-turnos-api
```

## 🔌 Conexiones

### API
- **URL Base:** http://localhost:4000
- **Health Check:** http://localhost:4000/health
- **Login:** http://localhost:4000/api/v1/auth/login

### SQL Server
- **Host:** localhost
- **Puerto:** 1433
- **Usuario:** sa
- **Password:** ColaTurnosPwd123!
- **Database:** ColaTurnos

**Cadena de conexión para Azure Data Studio:**
```
Server=localhost,1433;Database=ColaTurnos;User Id=sa;Password=ColaTurnosPwd123!;TrustServerCertificate=True
```

## 👤 Usuarios de Prueba

Todos los usuarios tienen la contraseña: `123456`

| Email | Rol | Nombre |
|-------|-----|--------|
| admin@hospital.local | ADMIN | Administrador Sistema |
| triage@hospital.local | TRIAGE | Enfermera Triage |
| medico@hospital.local | MEDIC | Doctor Médico |
| display@hospital.local | DISPLAY | Pantalla Display |
| walterfuentes12@gmail.com | ADMIN | Walter Fuentes |

## 🧪 Probar el Login

### Desde el navegador (HTML Test Page)

Abre el archivo `test-login.html` en tu navegador:

```bash
open test-login.html
```

O usa la aplicación web:

```bash
cd apps/web
npm install
npm run dev
```

### Desde curl (puede no funcionar en Apple Silicon)

```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@hospital.local","password":"123456"}'
```

### Desde dentro del container (siempre funciona)

```bash
docker exec cola-turnos-api curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hospital.local","password":"123456"}'
```

## ⚠️ Problema Conocido: macOS con Apple Silicon

Si estás en un Mac con chip M1/M2/M3 y **curl desde el terminal no funciona** pero **el navegador sí**, es un problema conocido de Docker Desktop con Apple Silicon.

### Solución Rápida

**El navegador y las aplicaciones frontend SÍ pueden conectarse** a `http://localhost:4000` aunque curl falle. Esto es suficiente para desarrollo.

### Solución Completa (Opcional)

1. **Abre Docker Desktop**
2. Ve a **Settings** → **Features in Development**
3. **Activa:** "Use Rosetta for x86_64/amd64 emulation on Apple Silicon"
4. **Reinicia Docker Desktop**
5. Ejecuta de nuevo: `./start-services.sh`

### Alternativa: Cambiar a Colima

Si Docker Desktop sigue dando problemas:

```bash
# Instalar Colima
brew install colima

# Iniciar con arquitectura x86_64
colima start --arch x86_64

# Cambiar contexto de Docker
docker context use colima

# Levantar servicios
docker-compose up -d
```

## 📁 Estructura del Proyecto

```
proyecto final/
├── apps/
│   ├── api/                    # API Node.js + Express + Prisma
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   │   └── modules/
│   │   │   │       └── auth.routes.ts    # Rutas de autenticación
│   │   │   ├── middlewares/
│   │   │   ├── libs/
│   │   │   └── config/
│   │   ├── prisma/
│   │   │   └── schema.prisma   # Esquema de base de datos
│   │   └── .env                # Variables de entorno
│   └── web/                    # Frontend React + Vite
├── database/
│   ├── schema.sql              # Esquema SQL Server
│   └── seed-users.js           # Script para crear usuarios
├── docker-compose.yml          # Configuración Docker
├── start-services.sh           # Script de inicio automatizado
└── test-login.html            # Página de prueba de login
```

## 🐳 Comandos Docker Útiles

```bash
# Ver estado de los containers
docker ps

# Ver logs en tiempo real
docker logs -f cola-turnos-api
docker logs -f cola-turnos-sqlserver

# Reiniciar servicios
docker-compose restart

# Detener servicios
docker-compose down

# Detener y eliminar volúmenes (⚠️ borra la base de datos)
docker-compose down -v

# Reconstruir containers
docker-compose up -d --build

# Ejecutar comandos dentro del container
docker exec -it cola-turnos-api sh
docker exec -it cola-turnos-sqlserver /bin/bash

# Verificar salud de SQL Server
docker exec cola-turnos-sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P 'ColaTurnosPwd123!' -C -Q 'SELECT @@VERSION'
```

## 🔧 Troubleshooting

### SQL Server no inicia

```bash
# Ver logs
docker logs cola-turnos-sqlserver

# Verificar recursos (necesita ~4GB RAM)
# En Docker Desktop: Settings → Resources → Memory = 4GB

# Reiniciar container
docker restart cola-turnos-sqlserver
```

### API no se conecta a SQL Server

```bash
# Verificar que SQL Server esté healthy
docker ps | grep sqlserver

# Verificar conectividad desde el container
docker exec cola-turnos-api npx prisma db execute --stdin <<< "SELECT 1"

# Regenerar Prisma client
docker exec cola-turnos-api npx prisma generate
```

### Puerto 4000 ocupado

```bash
# Ver qué proceso usa el puerto
lsof -i :4000

# Matar el proceso (cambiar PID)
kill <PID>

# O usar puerto alternativo en docker-compose.yml
ports:
  - "4001:4000"  # Usa puerto 4001 en el host
```

### Resetear todo

```bash
# Detener y eliminar todo
docker-compose down -v
docker system prune -a

# Recrear desde cero
./start-services.sh
```

## 📚 Documentación Adicional

- **Arquitectura:** `docs/arquitectura.md`
- **Requerimientos:** `docs/requerimientos.md`
- **Plan de Trabajo:** `docs/plan_trabajo.md`

## 🎓 Desarrollo

### Iniciar en modo desarrollo

```bash
# API (con hot-reload)
cd apps/api
npm run dev

# Frontend
cd apps/web
npm run dev
```

### Ejecutar tests

```bash
# API
cd apps/api
npm test

# Frontend
cd apps/web
npm test
```

### Base de datos

```bash
# Crear migración
cd apps/api
npx prisma migrate dev --name nombre_migracion

# Aplicar migraciones
npx prisma migrate deploy

# Abrir Prisma Studio
npx prisma studio
```

## ✅ Checklist de Verificación

- [ ] Docker Desktop instalado y corriendo
- [ ] Memoria asignada a Docker ≥ 4GB
- [ ] Puertos 1433 y 4000 libres
- [ ] `docker-compose up -d` ejecutado exitosamente
- [ ] SQL Server en estado "healthy" (`docker ps`)
- [ ] API respondiendo en http://localhost:4000/health
- [ ] Login funcionando desde el navegador (test-login.html)
- [ ] Frontend conectándose correctamente a la API

---

**¿Problemas?** Revisa la sección de Troubleshooting o ejecuta `./start-services.sh` para diagnóstico automático.

**Última actualización:** 5 de noviembre de 2025
