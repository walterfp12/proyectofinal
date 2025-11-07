#!/bin/bash

echo "🚀 Iniciando Sistema Cola de Turnos"
echo "=================================="

# Verificar Docker
if ! docker ps >/dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Por favor inicia Docker Desktop."
    exit 1
fi

# Verificar SQL Server
if ! docker ps --filter "name=cola-turnos-sqlserver" --filter "status=running" | grep -q cola-turnos-sqlserver; then
    echo "📊 Iniciando SQL Server..."
    docker compose up -d sqlserver
    echo "⏳ Esperando que SQL Server esté listo..."
    sleep 30
fi

echo "✅ SQL Server corriendo"

# Iniciar API en background
echo "🔧 Iniciando API en puerto 4000..."
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final/apps/api"
npx tsx src/index.ts > /tmp/cola-turnos-api.log 2>&1 &
API_PID=$!
echo "✅ API iniciado (PID: $API_PID)"

# Esperar a que API esté listo
sleep 5

# Iniciar Frontend
echo "🎨 Iniciando Frontend en puerto 5173..."
cd "/Users/walterfuentes/Desktop/UNIVERSIDAD/2025/desarrollo web/proyecto final"
npm run dev:web

# Cleanup al salir
trap "echo '🛑 Deteniendo servicios...'; kill $API_PID 2>/dev/null" EXIT
