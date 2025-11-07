# 🏥 Sistema Cola de Turnos - Inicio Rápido

## ✅ Prerequisitos
- Docker Desktop instalado y corriendo
- Node.js v20+ instalado

## 🚀 Inicio Rápido

### Opción 1: Script Automático (Recomendado)
```bash
./start.sh
```

Este script:
1. Verifica Docker
2. Inicia SQL Server (Azure SQL Edge en ARM64)
3. Inicia el API en puerto 4000
4. Inicia el Frontend en puerto 5173
5. Abre el navegador automáticamente

### Opción 2: Manual

#### 1. Iniciar SQL Server
```bash
docker compose up -d sqlserver
```

#### 2. Iniciar API (en una terminal)
```bash
cd apps/api
npx tsx src/index.ts
```

#### 3. Iniciar Frontend (en otra terminal)
```bash
npm run dev:web
```

## 🔑 Credenciales de Prueba

Todos los usuarios tienen la contraseña: `123456`

| Email | Rol | Descripción |
|-------|-----|-------------|
| admin@hospital.local | ADMIN | Administrador del sistema |
| triage@hospital.local | TRIAGE | Enfermera de triage |
| medico@hospital.local | MEDIC | Médico |
| display@hospital.local | DISPLAY | Pantalla de turnos |
| walterfuentes12@gmail.com | ADMIN | Usuario administrador alternativo |

## 📱 Acceso

- **Frontend**: http://localhost:5173
- **API**: http://localhost:4000
- **API Health**: http://localhost:4000/api/v1/health

## 🛑 Detener Servicios

```bash
# Detener API y Frontend: Ctrl+C en cada terminal

# Detener SQL Server
docker compose down
```

## 🐛 Solución de Problemas

### SQL Server no inicia
```bash
docker compose down -v
docker compose up -d sqlserver
docker logs cola-turnos-sqlserver
```

### API no se conecta a la base de datos
1. Verifica que SQL Server esté corriendo: `docker ps`
2. Verifica el puerto: `lsof -i :1433`
3. Revisa los logs: `tail -f /tmp/cola-turnos-api.log`

### Puerto 5173 o 4000 ocupado
```bash
# Ver qué proceso usa el puerto
lsof -i :5173
lsof -i :4000

# Matar el proceso (reemplaza PID con el número mostrado)
kill -9 PID
```

## 📊 Base de Datos

La base de datos se crea automáticamente al iniciar el API por primera vez con Prisma.

Para recrear la base de datos:
```bash
docker compose down -v
docker compose up -d sqlserver
# Esperar 30 segundos
cd apps/api
npx tsx src/index.ts
```

## 🏗️ Arquitectura

```
┌─────────────────┐
│   Frontend      │
│  React + Vite   │
│   Port: 5173    │
└────────┬────────┘
         │
         │ HTTP/REST + Socket.IO
         │
┌────────▼────────┐
│      API        │
│  Express + TS   │
│   Port: 4000    │
└────────┬────────┘
         │
         │ Prisma ORM
         │
┌────────▼────────┐
│   SQL Server    │
│  Azure SQL Edge │
│   Port: 1433    │
│   (en Docker)   │
└─────────────────┘
```

## 💡 Notas de Desarrollo

- El API usa **hot reload** con tsx
- El Frontend usa **Vite HMR**
- SQL Server corre en **Azure SQL Edge** (compatible con Apple Silicon)
- Las credenciales de SQL Server:
  - Usuario: `sa`
  - Password: `ColaTurnosPwd123!`
  - Database: `ColaTurnos`

## 📝 Variables de Entorno

Ver `apps/api/.env` para configuración del API.

Variables principales:
- `DATABASE_URL`: Conexión a SQL Server
- `JWT_SECRET`: Secret para tokens de acceso
- `JWT_REFRESH_SECRET`: Secret para tokens de refresh
- `CORS_ORIGIN`: Orígenes permitidos
- `PORT`: Puerto del API (default: 4000)
