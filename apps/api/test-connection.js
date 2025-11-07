require('dotenv').config({ path: '.env' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn']
});

async function testConnection() {
  try {
    console.log('Intentando conectar a la base de datos...');
    console.log('DATABASE_URL:', process.env.DATABASE_URL?.replace(/password=[^;]+/, 'password=***'));
    
    const result = await prisma.$executeRaw`SELECT 1 as test`;
    console.log('✅ Conexión exitosa!', result);
    
    const users = await prisma.user.findMany({ take: 1 });
    console.log('✅ Usuarios encontrados:', users.length);
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    console.error('Código:', error.code);
    process.exit(1);
  }
}

testConnection();
