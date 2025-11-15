-- Script maestro de SQL Server para el Sistema Visual de Cola de Turnos
-- Ejecutar con el usuario SA u otro con privilegios de creación de base de datos

IF DB_ID(N'ColaTurnos') IS NULL
BEGIN
    PRINT 'Creando base de datos ColaTurnos...';
    CREATE DATABASE ColaTurnos;
END;
GO

USE ColaTurnos;
GO

-- Limpieza opcional para entornos de desarrollo
IF OBJECT_ID('dbo.Consultation', 'U') IS NOT NULL DROP TABLE dbo.Consultation;
IF OBJECT_ID('dbo.RefreshToken', 'U') IS NOT NULL DROP TABLE dbo.RefreshToken;
IF OBJECT_ID('dbo.AuditLog', 'U') IS NOT NULL DROP TABLE dbo.AuditLog;
IF OBJECT_ID('dbo.QueueEntry', 'U') IS NOT NULL DROP TABLE dbo.QueueEntry;
IF OBJECT_ID('dbo.Patient', 'U') IS NOT NULL DROP TABLE dbo.Patient;
IF OBJECT_ID('dbo.Clinic', 'U') IS NOT NULL DROP TABLE dbo.Clinic;
IF OBJECT_ID('dbo.[User]', 'U') IS NOT NULL DROP TABLE dbo.[User];
GO

BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[User] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [email] NVARCHAR(191) NOT NULL,
    [passwordHash] NVARCHAR(255) NOT NULL,
    [firstName] NVARCHAR(80) NOT NULL,
    [lastName] NVARCHAR(80) NOT NULL,
    [role] VARCHAR(20) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [User_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [User_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [User_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [User_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[Clinic] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(120) NOT NULL,
    [description] NVARCHAR(255),
    [priorityLevels] INT NOT NULL CONSTRAINT [Clinic_priorityLevels_df] DEFAULT 3,
    [isActive] BIT NOT NULL CONSTRAINT [Clinic_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Clinic_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Clinic_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Patient] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [documentId] NVARCHAR(50),
    [firstName] NVARCHAR(80) NOT NULL,
    [lastName] NVARCHAR(80) NOT NULL,
    [birthDate] DATETIME2,
    [phoneNumber] NVARCHAR(30),
    [email] NVARCHAR(191),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Patient_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Patient_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Patient_documentId_key] UNIQUE NONCLUSTERED ([documentId])
);

-- CreateTable
CREATE TABLE [dbo].[QueueEntry] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [clinicId] UNIQUEIDENTIFIER NOT NULL,
    [patientId] UNIQUEIDENTIFIER NOT NULL,
    [triageUserId] UNIQUEIDENTIFIER,
    [triageNotes] NVARCHAR(500),
    [priority] INT NOT NULL CONSTRAINT [QueueEntry_priority_df] DEFAULT 3,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [QueueEntry_status_df] DEFAULT 'WAITING',
    [calledAt] DATETIME2,
    [attendedAt] DATETIME2,
    [finishedAt] DATETIME2,
    [reassignedAt] DATETIME2,
    [reassignmentReason] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [QueueEntry_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [QueueEntry_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Consultation] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [clinicId] UNIQUEIDENTIFIER NOT NULL,
    [doctorId] UNIQUEIDENTIFIER NOT NULL,
    [queueEntryId] UNIQUEIDENTIFIER NOT NULL,
    [patientId] UNIQUEIDENTIFIER NOT NULL,
    [diagnosis] NVARCHAR(500),
    [notes] NVARCHAR(2000),
    [startedAt] DATETIME2,
    [endedAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Consultation_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Consultation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Consultation_queueEntryId_key] UNIQUE NONCLUSTERED ([queueEntryId])
);

-- CreateTable
CREATE TABLE [dbo].[RefreshToken] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [token] NVARCHAR(191) NOT NULL,
    [revoked] BIT NOT NULL CONSTRAINT [RefreshToken_revoked_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [RefreshToken_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [expiresAt] DATETIME2 NOT NULL,
    CONSTRAINT [RefreshToken_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [RefreshToken_token_key] UNIQUE NONCLUSTERED ([token])
);

-- CreateTable
CREATE TABLE [dbo].[AuditLog] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER,
    [action] NVARCHAR(150) NOT NULL,
    [metadata] NVARCHAR(2000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [AuditLog_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [AuditLog_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[QueueEntry] ADD CONSTRAINT [QueueEntry_clinicId_fkey] FOREIGN KEY ([clinicId]) REFERENCES [dbo].[Clinic]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[QueueEntry] ADD CONSTRAINT [QueueEntry_patientId_fkey] FOREIGN KEY ([patientId]) REFERENCES [dbo].[Patient]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[QueueEntry] ADD CONSTRAINT [QueueEntry_triageUserId_fkey] FOREIGN KEY ([triageUserId]) REFERENCES [dbo].[User]([id]) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Consultation] ADD CONSTRAINT [Consultation_clinicId_fkey] FOREIGN KEY ([clinicId]) REFERENCES [dbo].[Clinic]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Consultation] ADD CONSTRAINT [Consultation_doctorId_fkey] FOREIGN KEY ([doctorId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Consultation] ADD CONSTRAINT [Consultation_queueEntryId_fkey] FOREIGN KEY ([queueEntryId]) REFERENCES [dbo].[QueueEntry]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Consultation] ADD CONSTRAINT [Consultation_patientId_fkey] FOREIGN KEY ([patientId]) REFERENCES [dbo].[Patient]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RefreshToken] ADD CONSTRAINT [RefreshToken_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[AuditLog] ADD CONSTRAINT [AuditLog_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE SET NULL ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
GO

-- Datos semilla
IF NOT EXISTS (SELECT 1 FROM [dbo].[User] WHERE email = 'admin@hospital.local')
BEGIN
    INSERT INTO [dbo].[User](id, email, passwordHash, firstName, lastName, role, isActive, createdAt, updatedAt)
    VALUES (NEWID(), 'admin@hospital.local', '$2a$10$hashDemostracion', 'Administrador', 'Sistema', 'ADMIN', 1, SYSUTCDATETIME(), SYSUTCDATETIME());
END;
GO

IF NOT EXISTS (SELECT 1 FROM [dbo].[Clinic])
BEGIN
    INSERT INTO [dbo].[Clinic](id, name, description, priorityLevels, isActive, createdAt, updatedAt)
    VALUES
        (NEWID(), 'Clínica General', 'Atención médica general', 3, 1, SYSUTCDATETIME(), SYSUTCDATETIME()),
        (NEWID(), 'Pediatría', 'Atención especializada para niños', 3, 1, SYSUTCDATETIME(), SYSUTCDATETIME()),
        (NEWID(), 'Cardiología', 'Diagnóstico y tratamiento cardiovascular', 3, 1, SYSUTCDATETIME(), SYSUTCDATETIME());
END;
GO
