#!/bin/bash

echo "⏳ Esperando que SQL Server esté listo..."
sleep 40

echo "📊 Creando base de datos y tablas..."
docker exec -i cola-turnos-sqlserver /opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P 'ColaTurnosPwd123!' <<-EOSQL
CREATE DATABASE ColaTurnos;
GO
USE ColaTurnos;
GO

CREATE TABLE [User] (
    id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
    email NVARCHAR(255) NOT NULL UNIQUE,
    passwordHash NVARCHAR(255) NOT NULL,
    firstName NVARCHAR(100) NOT NULL,
    lastName NVARCHAR(100) NOT NULL,
    role NVARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'TRIAGE', 'MEDIC', 'DISPLAY')),
    isActive BIT NOT NULL DEFAULT 1,
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

CREATE TABLE RefreshToken (
    id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
    token NVARCHAR(500) NOT NULL UNIQUE,
    userId NVARCHAR(36) NOT NULL,
    expiresAt DATETIME2 NOT NULL,
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    FOREIGN KEY (userId) REFERENCES [User](id) ON DELETE CASCADE
);
GO

CREATE TABLE Clinic (
    id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    description NVARCHAR(500),
    isActive BIT NOT NULL DEFAULT 1,
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

CREATE TABLE Patient (
    id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
    documentNumber NVARCHAR(50) NOT NULL UNIQUE,
    firstName NVARCHAR(100) NOT NULL,
    lastName NVARCHAR(100) NOT NULL,
    dateOfBirth DATE,
    phone NVARCHAR(20),
    email NVARCHAR(255),
    address NVARCHAR(255),
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

CREATE TABLE Queue (
    id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
    patientId NVARCHAR(36) NOT NULL,
    clinicId NVARCHAR(36) NOT NULL,
    queueNumber INT NOT NULL,
    priority NVARCHAR(20) NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
    status NVARCHAR(20) NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING', 'CALLED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    triageNotes NVARCHAR(MAX),
    estimatedWaitTime INT,
    calledAt DATETIME2,
    completedAt DATETIME2,
    reassignedAt DATETIME2,
    reassignmentReason NVARCHAR(500),
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    updatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    FOREIGN KEY (patientId) REFERENCES Patient(id),
    FOREIGN KEY (clinicId) REFERENCES Clinic(id)
);
GO

-- Insertar usuarios
INSERT INTO [User] (id, email, passwordHash, firstName, lastName, role, isActive)
VALUES 
('12CDFF2F-529B-4BFE-8592-01D10B0B5C30', 'admin@hospital.local', '\$2a\$10\$M3qLJ9Wgzx9OKp4z5N1OT.jD8/7Cx3Hq9vX5WZ8pLm2Kf4Rt6Yj8m', 'Administrador', 'Sistema', 'ADMIN', 1),
('c8f5e7d6-1234-5678-90ab-cdef12345678', 'triage@hospital.local', '\$2a\$10\$M3qLJ9Wgzx9OKp4z5N1OT.jD8/7Cx3Hq9vX5WZ8pLm2Kf4Rt6Yj8m', 'Enfermera', 'Triage', 'TRIAGE', 1),
('b7d6c5a4-9876-5432-10fe-dcba98765432', 'medico@hospital.local', '\$2a\$10\$M3qLJ9Wgzx9OKp4z5N1OT.jD8/7Cx3Hq9vX5WZ8pLm2Kf4Rt6Yj8m', 'Doctor', 'Médico', 'MEDIC', 1),
('a6c5d4e3-2109-8765-4321-09fedcba8765', 'display@hospital.local', '\$2a\$10\$M3qLJ9Wgzx9OKp4z5N1OT.jD8/7Cx3Hq9vX5WZ8pLm2Kf4Rt6Yj8m', 'Pantalla', 'Display', 'DISPLAY', 1),
('d4e3f2a1-8765-4321-09fe-dcba87654321', 'walterfuentes12@gmail.com', '\$2a\$10\$M3qLJ9Wgzx9OKp4z5N1OT.jD8/7Cx3Hq9vX5WZ8pLm2Kf4Rt6Yj8m', 'Walter', 'Fuentes', 'ADMIN', 1);
GO

SELECT 'Base de datos creada exitosamente' AS Resultado;
SELECT COUNT(*) AS TotalUsuarios FROM [User];
GO
EOSQL

echo "✅ Base de datos lista!"
