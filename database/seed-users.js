const bcrypt = require('bcryptjs');

const users = [
  { email: 'admin@hospital.local', password: '123456', firstName: 'Administrador', lastName: 'Sistema', role: 'ADMIN' },
  { email: 'triage@hospital.local', password: '123456', firstName: 'Recepción', lastName: 'Triage', role: 'TRIAGE' },
  { email: 'medico@hospital.local', password: '123456', firstName: 'Doctor', lastName: 'Médico', role: 'MEDIC' },
  { email: 'display@hospital.local', password: '123456', firstName: 'Pantalla', lastName: 'Display', role: 'DISPLAY' },
  { email: 'walterfuentes12@gmail.com', password: '123456', firstName: 'Walter', lastName: 'Fuentes', role: 'ADMIN' }
];

async function generateSQLInserts() {
  console.log('-- Inserciones de usuarios con contraseñas hasheadas\n');
  
  for (const user of users) {
    const hash = await bcrypt.hash(user.password, 10);
    console.log(`-- Usuario: ${user.email} (contraseña: ${user.password})`);
    console.log(`UPDATE [dbo].[User] SET passwordHash = '${hash}' WHERE email = '${user.email}';`);
    console.log(`IF @@ROWCOUNT = 0`);
    console.log(`BEGIN`);
    console.log(`    INSERT INTO [dbo].[User](id, email, passwordHash, firstName, lastName, role, isActive, createdAt, updatedAt)`);
    console.log(`    VALUES (NEWID(), '${user.email}', '${hash}', '${user.firstName}', '${user.lastName}', '${user.role}', 1, SYSUTCDATETIME(), SYSUTCDATETIME());`);
    console.log(`END;`);
    console.log(`GO\n`);
  }
}

generateSQLInserts().catch(console.error);
