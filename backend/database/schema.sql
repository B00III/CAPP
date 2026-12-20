-- ============================================================================
-- Employee Attendance System - SQL Server schema
-- Uses ONLY the 8 tables of the attendance system:
--   Account, Roles, AccountRoles, StaffExtension, Shifts,
--   FingerprintLogs, TranscationTypes, Tbl_transaction
--
-- WARNING: This script DROPS and RECREATES these tables.
-- Do not run it on the production database. It is for local development/tests.
-- ============================================================================

IF OBJECT_ID('dbo.Tbl_transaction', 'U') IS NOT NULL DROP TABLE dbo.Tbl_transaction;
IF OBJECT_ID('dbo.FingerprintLogs', 'U') IS NOT NULL DROP TABLE dbo.FingerprintLogs;
IF OBJECT_ID('dbo.StaffExtension', 'U') IS NOT NULL DROP TABLE dbo.StaffExtension;
IF OBJECT_ID('dbo.AccountRoles', 'U') IS NOT NULL DROP TABLE dbo.AccountRoles;
IF OBJECT_ID('dbo.Shifts', 'U') IS NOT NULL DROP TABLE dbo.Shifts;
IF OBJECT_ID('dbo.TranscationTypes', 'U') IS NOT NULL DROP TABLE dbo.TranscationTypes;
IF OBJECT_ID('dbo.Account', 'U') IS NOT NULL DROP TABLE dbo.Account;
IF OBJECT_ID('dbo.Roles', 'U') IS NOT NULL DROP TABLE dbo.Roles;
GO

CREATE TABLE dbo.Roles (
    Id             BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Roles PRIMARY KEY,
    RoleName       NVARCHAR(100)        NOT NULL,
    OrderNo        INT                  NULL,
    BusinessEntity NVARCHAR(100)        NULL
);
GO

CREATE TABLE dbo.Account (
    Id               BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Account PRIMARY KEY,
    NationalId       NVARCHAR(50)         NULL,
    PasswordHash     NVARCHAR(255)        NOT NULL,
    Email            NVARCHAR(150)        NOT NULL,
    Phone            NVARCHAR(50)         NULL,
    RoleId           BIGINT               NULL CONSTRAINT FK_Account_Roles REFERENCES dbo.Roles(Id),
    FullNameEN       NVARCHAR(200)        NULL,
    FullNameAR       NVARCHAR(200)        NULL,
    ResetToken       NVARCHAR(200)        NULL,
    ResetTokenExpiry DATETIME2            NULL,
    Created_at       DATETIME2            NOT NULL CONSTRAINT DF_Account_Created_at DEFAULT (GETDATE()),
    IsActive         BIT                  NOT NULL CONSTRAINT DF_Account_IsActive DEFAULT (1),
    StatusId         INT                  NULL
);
GO
CREATE UNIQUE INDEX UX_Account_Email ON dbo.Account(Email);
CREATE INDEX IX_Account_RoleId ON dbo.Account(RoleId);
GO

CREATE TABLE dbo.AccountRoles (
    ID                 BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_AccountRoles PRIMARY KEY,
    RoleID             BIGINT               NOT NULL CONSTRAINT FK_AccountRoles_Roles REFERENCES dbo.Roles(Id),
    AccountID          BIGINT               NOT NULL CONSTRAINT FK_AccountRoles_Account REFERENCES dbo.Account(Id),
    BusinessEntityName NVARCHAR(100)        NOT NULL
);
GO
CREATE INDEX IX_AccountRoles_AccountID ON dbo.AccountRoles(AccountID);
CREATE INDEX IX_AccountRoles_RoleID ON dbo.AccountRoles(RoleID);
GO

CREATE TABLE dbo.Shifts (
    Id                  BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Shifts PRIMARY KEY,
    ShiftName           NVARCHAR(150)        NOT NULL,
    StartTime           TIME(0)              NOT NULL,
    EndTime             TIME(0)              NOT NULL,
    GracePeriodMinutes  INT                  NOT NULL CONSTRAINT DF_Shifts_GracePeriod DEFAULT (0),
    BreakMinutes        INT                  NOT NULL CONSTRAINT DF_Shifts_BreakMinutes DEFAULT (0),
    MinWorkingMinutes   INT                  NOT NULL CONSTRAINT DF_Shifts_MinWorking DEFAULT (0),
    IsOvertimeAllowed   BIT                  NOT NULL CONSTRAINT DF_Shifts_IsOvertimeAllowed DEFAULT (0),
    IsFlexible          BIT                  NOT NULL CONSTRAINT DF_Shifts_IsFlexible DEFAULT (0),
    StatusId            INT                  NOT NULL CONSTRAINT DF_Shifts_StatusId DEFAULT (1)
);
GO

CREATE TABLE dbo.StaffExtension (
    Id                 BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_StaffExtension PRIMARY KEY,
    DateofEmployment   DATE                 NULL,
    AccountId          BIGINT               NOT NULL CONSTRAINT FK_StaffExtension_Account REFERENCES dbo.Account(Id),
    FingerPrintUserID  NVARCHAR(100)        NULL,
    Department_StatusId INT                 NULL,
    StatusId           INT                  NOT NULL CONSTRAINT DF_StaffExtension_StatusId DEFAULT (1),
    MACAddress         NVARCHAR(50)         NULL,
    HostName           NVARCHAR(100)        NULL,
    ShiftId            BIGINT               NULL CONSTRAINT FK_StaffExtension_Shifts REFERENCES dbo.Shifts(Id)
);
GO
CREATE INDEX IX_StaffExtension_AccountId ON dbo.StaffExtension(AccountId);
CREATE INDEX IX_StaffExtension_FingerPrintUserID ON dbo.StaffExtension(FingerPrintUserID);
GO

CREATE TABLE dbo.FingerprintLogs (
    Id                BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_FingerprintLogs PRIMARY KEY,
    FingerPrintUserID NVARCHAR(100)        NOT NULL,
    LogTime           DATETIME2            NOT NULL,
    EventType         NVARCHAR(50)         NULL,
    DeviceInfo        NVARCHAR(150)        NULL,
    StatusId          INT                  NOT NULL CONSTRAINT DF_FingerprintLogs_StatusId DEFAULT (1)
);
GO
CREATE INDEX IX_FingerprintLogs_User_Time ON dbo.FingerprintLogs(FingerPrintUserID, LogTime);
GO

CREATE TABLE dbo.TranscationTypes (
    Id               BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_TranscationTypes PRIMARY KEY,
    BusinessEntityId INT                  NULL,
    Name             NVARCHAR(150)        NOT NULL,
    Description      NVARCHAR(500)        NULL,
    Unit             NVARCHAR(50)         NULL,
    Sign             INT                  NULL,
    Stock            INT                  NULL,
    OrderNo          INT                  NULL
);
GO

CREATE TABLE dbo.Tbl_transaction (
    Id                   BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Tbl_transaction PRIMARY KEY,
    TransactionTypeId    BIGINT               NOT NULL CONSTRAINT FK_Tbl_transaction_TransactionType REFERENCES dbo.TranscationTypes(Id),
    Quantity             INT                  NOT NULL CONSTRAINT DF_Tbl_transaction_Quantity DEFAULT (1),
    CreatedAt            DATETIME2            NOT NULL CONSTRAINT DF_Tbl_transaction_CreatedAt DEFAULT (GETDATE()),
    AssignedByAccountId  BIGINT               NULL CONSTRAINT FK_Tbl_transaction_AssignedBy REFERENCES dbo.Account(Id),
    AssignedToAccountId  BIGINT               NULL CONSTRAINT FK_Tbl_transaction_AssignedTo REFERENCES dbo.Account(Id),
    StatusId             INT                  NOT NULL CONSTRAINT DF_Tbl_transaction_StatusId DEFAULT (1),
    StartDate            DATETIME2            NULL,
    EndDate              DATETIME2            NULL
);
GO
CREATE INDEX IX_Tbl_transaction_AssignedTo ON dbo.Tbl_transaction(AssignedToAccountId, StartDate, EndDate);
CREATE INDEX IX_Tbl_transaction_Status ON dbo.Tbl_transaction(StatusId);
CREATE INDEX IX_Tbl_transaction_Type ON dbo.Tbl_transaction(TransactionTypeId);
GO
