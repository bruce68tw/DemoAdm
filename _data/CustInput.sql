-- 在 DemoAdm 使用的資料庫執行；既有資料表與功能設定不會被覆寫。
IF OBJECT_ID(N'dbo.CustInput', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustInput (
        Id varchar(10) NOT NULL CONSTRAINT PK_CustInput PRIMARY KEY,
        FldText nvarchar(20) NULL,
        FldInt int NULL,
        FldDec float NULL,
        FldCheck bit NULL,
        FldRadio tinyint NULL,
        FldSelect varchar(10) NULL,
        FldDate date NULL,
        FldDt datetime NULL,
        FldFile nvarchar(100) NULL,
        FldColor varchar(10) NULL,
        FldTextarea nvarchar(max) NULL,
        FldHtml nvarchar(max) NULL
    );
END;

IF NOT EXISTS (SELECT 1 FROM dbo.XpProg WHERE Code = 'CustInput')
BEGIN
    INSERT dbo.XpProg
        (Id, Code, Name, Icon, Url, Sort, AuthRow,
         FunCreate, FunRead, FunUpdate, FunDelete, FunPrint, FunExport, FunView, FunOther)
    VALUES
        ('CustInput', 'CustInput', N'自訂輸入欄位', NULL, '/CustInput/Read', 90, 0,
         1, 1, 1, 1, 0, 0, 1, 0);
END;
-- 執行後，請透過角色權限維護授權 CustInput 的新增、查詢、修改、刪除及檢視。
