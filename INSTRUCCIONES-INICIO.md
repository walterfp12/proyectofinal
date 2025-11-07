# 🚀 Guía de Inicio - Sistema Cola de Turnos

## ✅ Estado Actual
- ✅ SQL Server configurado (Azure SQL Edge para Mac ARM64)
- ✅ Base de datos ColaTurnos creada con 5 usuarios
- ✅ API configurado y listo
- ✅ Frontend configurado y listo

## 📋 Iniciar el Sistema (3 terminales)

### Terminal 1️⃣ - SQL Server
```bash
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final"
docker compose up sqlserver
```
**Espera** a ver: `SQL Server is now ready for client connections`

---

### Terminal 2️⃣ - API (Backend)
```bash
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final/apps/api"
npx tsx src/index.ts
```
**Espera** a ver: `🚀 Sistema Cola de Turnos escuchando en http://localhost:4000`

---

### Terminal 3️⃣ - Frontend (React)
```bash
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final"
npm run dev:web
```
**Espera** a ver: `➜ Local: http://localhost:5173/`

---

## 🌐 URLs

- **Aplicación Web**: http://localhost:5173
- **API Backend**: http://localhost:4000
- **Health Check**: http://localhost:4000/api/v1/health

---

## 🔑 Usuarios de Prueba

| Email | Contraseña | Rol |
|-------|------------|-----|
| admin@hospital.local | 123456 | ADMIN |
| triage@hospital.local | 123456 | TRIAGE |
| medico@hospital.local | 123456 | MEDIC |
| display@hospital.local | 123456 | DISPLAY |
| walterfuentes12@gmail.com | 123456 | ADMIN |

---

## 🛑 Detener el Sistema

Presiona `Ctrl + C` en cada terminal en este orden:
1. Terminal 3 (Frontend)
2. Terminal 2 (API)
3. Terminal 1 (SQL Server) - o deja corriendo con: `docker compose down`

---

## ⚡ Inicio Rápido (Un solo comando - Experimental)

```bash
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final"
./start.sh
```

---

## 🐛 Solución de Problemas

### ❌ Error: "Cannot connect to Docker"
```bash
# Inicia Docker Desktop
open -a Docker
# Espera 30 segundos y vuelve a intentar
```

### ❌ Error: "Port 4000 already in use"
```bash
# Encuentra y mata el proceso
lsof -ti:4000 | xargs kill -9
```

### ❌ Error: "Port 5173 already in use"
```bash
# Encuentra y mata el proceso
lsof -ti:5173 | xargs kill -9
```

### ❌ Error: "Connection refused localhost:1433"
```bash
# Verifica que SQL Server esté corriendo
docker ps | grep cola-turnos-sqlserver
# Si no está, inícialo
docker compose up -d sqlserver
```

---

## 📝 Notas Importantes

1. **SIEMPRE** inicia SQL Server primero (Terminal 1)
2. **ESPERA** ~30 segundos a que SQL Server esté listo
3. **LUEGO** inicia el API (Terminal 2)
4. **FINALMENTE** inicia el Frontend (Terminal 3)
5. **NO CIERRES** las terminales mientras uses la aplicación

---

## 🎯 Primer Login

1. Abre el navegador en: http://localhost:5173
2. Ingresa:
   - Email: `admin@hospital.local`
   - Contraseña: `123456`
3. Click en **Iniciar Sesión**
4. ¡Listo! 🎉

---

**Creado:** 6 de noviembre de 2025  
**Última actualización:** Configuración completa y funcionando
