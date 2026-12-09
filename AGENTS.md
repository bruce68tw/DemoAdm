# DemoAdm 專案重點（AGENTS.md）

> 給後續接手的 AI／工程師：這份文件整理 DemoAdm 的架構、設定、資料庫、建置與部署重點。
> 最後更新：2026-12-08

## 1. 專案定位

- **DemoAdm**：ASP.NET Core 8 **MVC + Razor** 的後台管理系統（Demo 系統-後台管理）。
- 後端提供頁面與 API；前端以 **Vite** 建置後輸出到 `wwwroot`（Razor 頁面不需大改，沿用傳統 script 全域變數）。
- 系統包含：登入/權限（Xp 系列）、CRUD 產生器（Table2/Column2/Project）、簽核流程（XpFlow 系列）、Excel 匯入/匯出、多語系（Locale zh-TW/zh-CN/en-US）。

## 2. 技術棧

| 層 | 內容 |
|---|---|
| 後端 | .NET 8（`net8.0`）、ASP.NET Core MVC、Razor |
| DB | **SQL Server**（`Microsoft.Data.SqlClient`；本機 `.\SQLEXPRESS`、VM `sql-express` 容器） |
| 套件 | Newtonsoft.Json、Microsoft.AspNetCore.Mvc.NewtonsoftJson、DocumentFormat.OpenXml（Excel） |
| 共用框架 | `..\Base\` 下的 `Base`、`BaseApi`、`BaseWeb`、`BaseFlow`、`MsOffice` |
| 前端 | Vite + TypeScript、`_src/`（SCSS/TS 來源）、輸出 `wwwroot/`；選用 Frappe Charts、Quill、SVG |
| 建置工具 | Node.js **22.12+**、npm |

> 註：本專案原本是 SQL Server，期間曾切到 MySQL/MariaDB 開發；**目前工作樹已回到 SQL Server 版本**（`Program.cs` 用 `SqlConnection`、`DbTypeEnum.MSSql`）。

## 3. 目錄結構（重點）

```
C:\_project\DemoAdm\
├─ Controllers\        # MVC 控制器（Home、XpRole、XpImport、Table、Column 等）
├─ Services\           # 商業邏輯（Base 框架的 *_Svc/_XpCode 等）
├─ Models\             # DTO / VoIP
├─ Views\              # Razor 頁面（Home/Login.cshtml、CRUD 頁面等）
├─ wwwroot\            # 建置產物 + 手動靜態檔（不建議手改產物）
├─ _src\               # 前端來源（ts/css/ext）
├─ _template\          # Excel 等範本（目前只有 Border.png）
├─ _data\              # SQL 腳本、部署文件（deploy google vm.md、AGENTS.md）
├─ appsettings.*.json  # 環境設定
├─ Program.cs
└─ DemoAdm.csproj
```

共用專案在 `C:\_project\Base`（`Base`、`BaseApi`、`BaseWeb`、`BaseFlow`、`MsOffice`），以 `..\Base\...` 相對路徑引用。

## 4. 程式啟動與設定

`Program.cs` 重點流程：

```csharp
var builder = WebApplication.CreateBuilder(args);
var config = new ConfigDto();
builder.Configuration.GetSection("FunConfig").Bind(config);
_Fun.Config = config;
builder.SetMyBuilder(multiLang: false);

services.AddTransient<DbConnection, SqlConnection>();
services.AddTransient<DbCommand, SqlCommand>();
services.AddMemoryCache();
services.AddSingleton<ICacheSvc, CacheMemSvc>();

var app = builder.Build();
_Fun.Init(isDev, app.Services, DbTypeEnum.MSSql, AuthTypeEnum.Row, multiLang);
await _Locale.SetCultureA(_Fun.Config.Locale);
app.SetMyApp(isDev);
app.Run();
```

`appsettings.json` 的 `FunConfig` 欄位：

| 欄位 | 說明 |
|---|---|
| `Db` | 連線字串（SQL Server；`Encode=true` 時會用 key 解密） |
| `Encode` | 是否解密敏感設定（部署時建議 `false` + 明文連線，或提供 key 檔） |
| `Locale` | 介面語系（`zh-TW`） |
| `LogSql` / `LogDebug` | 是否寫 SQL/除錯 log（`_log/`） |
| `Smtp` | 寄信設定（`Host,Port,Ssl,Id,Pwd,FromEmail,FromName`） |

環境設定檔：`appsettings.Development.json`（本機）、`appsettings.Production.json`（VM；`Encode=false`）。

## 5. 資料庫

- 資料庫名稱：`DemoAdm`（SQL Server，collation `Chinese_Taiwan_Stroke_CI_AS`）。
- 資料表（15 張）：
  - CRUD 產生器：`Table2`、`Column2`、`Project`
  - 權限/人員：`XpUser`、`XpRole`、`XpUserRole`、`XpProg`、`XpRoleProg`、`XpCode`、`XpDept`
  - 簽核流程：`XpFlow`、`XpFlowNode`、`XpFlowLine`、`XpFlowSign`
  - 範例：`CustInput`
- 程式 SQL 會寫 `dbo.XpUser` 等；Base 的 `Db.cs` 對非 SQL Server 會移除 `dbo.` 前綴。
- **表名大小寫**：SQL Server 不敏感；若改用 MySQL/MariaDB，Linux 需注意 `lower_case_table_names`。
- 本機資料庫在 `.\SQLEXPRESS`；VM 上在 `sql-express` 容器（見第 8 節）。

## 6. 建置與執行

```powershell
# 前端（Node 22.12+）
cd C:\_project\DemoAdm
npm ci
npm run build          # 完整建置到 wwwroot
npm run build:views    # 只建置 _src/tsView/*.ts
npm run watch          # 監看

# 後端
dotnet build
dotnet run
```

- `wwwroot` 內含手動維護的靜態檔，建置不會清空整包。
- `npm run test:bundles` 用本機 Edge 驗證 JS bundle（需先 build）。

## 7. 發佈

```powershell
# 本機 Windows 資料夾發佈（VS Publish / pubxml）
dotnet publish -c Release -p:PublishProfile=FolderProfile   # 輸出到 C:\_projectRun\DemoAdm

# Linux 容器用
dotnet publish -c Release -r linux-x64 --no-self-contained -o <out>
```

- `DemoAdm.csproj` 內有 `ExcludeSharedViewImportsFromPublish` target，避開
  `NETSDK1152`（BaseWeb/BaseFlow 的 `Views\_ViewImports.cshtml` 重複發佈）。
- 若 VS 仍報同樣錯誤：清 `bin/obj`、重開 VS，或直接用 `dotnet publish` 驗證。

## 8. 正式部署（GCE VM）

| 項目 | 值 |
|---|---|
| 網址 | **https://demoadm.datapool.tw**（Caddy 自動憑證） |
| GCP | project `stately-lyceum-340802`、zone `asia-east1-c`、VM `main`（34.81.53.98） |
| 目錄 | `/opt/demoadm`（`app/`、`appsettings.Production.json`、`compose.yaml`、`_log`、`_upload`、`_temp`、`_keys`） |
| 容器 | `demoadm-demoadm-1`（`mcr.microsoft.com/dotnet/aspnet:8.0`，`127.0.0.1:8082→8080`，user `1654:1654`） |
| DB | VM SQL Server 2025 容器（`sql-express`），資料庫 `DemoAdm`，登入 `demoadm_app`（db_owner） |
| 網路 | `caddy_default` + `sql-express_default`（`FunConfig__ProxyIps__0=172.18.0.2`） |

重新部署（本機）：

```powershell
dotnet publish 'C:\_project\DemoAdm\DemoAdm.csproj' -c Release -r linux-x64 --no-self-contained -o "$env:TEMP\demoadm-linux-prod"
tar -czf "$env:TEMP\app.tar.gz" -C "$env:TEMP\demoadm-linux-prod" .
gcloud compute scp "$env:TEMP\app.tar.gz" main:. --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap
gcloud compute ssh main --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap --command="sudo -n tar -xzf ~/app.tar.gz -C /opt/demoadm/app && rm -f ~/app.tar.gz && cd /opt/demoadm && sudo -n docker compose -f compose.yaml up -d --remove-orphans"
```

健康檢查：

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://demoadm.datapool.tw/Home/Login   # 200
```

更完整的 VM 資訊與 DB 匯出/匯入流程：
- `C:\_project\DemoAdm\_data\deploy google vm.md`
- `C:\_project\google vm\datapool-main.md`

## 9. 已知限制與注意事項

- **Linux 相容性**：Excel 匯入/匯出使用 `DocumentFormat.OpenXml`（可跨平台）；但舊 `OleDb`（ACE）、`System.Drawing.Common` 驗證碼、`System.DirectoryServices` AD 登入、`mpr.dll` 網路磁碟等 Windows-only 路徑在 Linux 不保證可用。
- 若使用 SkiaSharp 繪圖（驗證碼、QR），Linux 容器需加 `SkiaSharp.NativeAssets.Linux`。
- 上傳/暫存目錄：`_upload`、`_temp`、`_log` 需可寫（部署時掛載並 chown 1654）。
- ASP.NET DataProtection keys 需持久化（VM 上 `/opt/demoadm/_keys`），否則重啟後登入 cookie／antiforgery 失效。
- `_template` 內目前缺少 Excel 範本（如 `Table.xlsx`）；Excel 匯出功能若用到範本需補檔。
- 後台目前公開於網路，建議加來源 IP 白名單或 basic auth（改 Caddy `demoadm.datapool.tw` 區塊）。
- 工作樹仍有未 commit 變更（`Column`→`Column2`、`Table`→`Table2` 改名、SQL Server 切換、publish 修正 target 等），部署前先確認 `git status`。

## 10. 常用指令速查

```powershell
# 編譯 / 發佈
dotnet build
dotnet publish -c Release -r linux-x64 --no-self-contained -o <out>

# 本機 DB 查詢（SQL Express）
sqlcmd -S .\SQLEXPRESS -E -C -W -d DemoAdm -Q "SELECT COUNT(*) FROM dbo.XpUser"

# VM 操作
gcloud compute ssh main --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap --command="<cmd>"
gcloud compute scp <file> main:. --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap
```

## 11. 開發慣例

- 後台頁面多由 `Xg*` 系列共用控制項/服務（`XgUser`、`XgRole`、`XgProg`、`XgImport` 等）組合而成；新增 CRUD 頁面時先看既有 `Table`/`Column` 與 `Services/*Svc`。
- 共用框架的 SQL 建構與 CRUD 都走 `Base` 的 `_Db`／`_Fun`；避免在專案內重造。
- 前端來源統一 UTF-8；移除或更名來源時要同步清掉 `wwwroot` 舊產物。
- 回覆使用繁體中文；技術名詞保留英文。
