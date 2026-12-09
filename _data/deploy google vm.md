# DemoAdm GCE 部署筆記

## 上線位置

- 網址：https://demoadm.datapool.tw （Caddy 自動憑證，轉送到容器）
- GCP：project `stately-lyceum-340802`、zone `asia-east1-c`、VM `main`（34.81.53.98）
- 容器：`demoadm-demoadm-1`（image `mcr.microsoft.com/dotnet/aspnet:8.0`，127.0.0.1:8082 → 8080）
- 目錄：`/opt/demoadm`
  - `app/`：`dotnet publish -r linux-x64` 的輸出
  - `appsettings.Production.json`：正式設定（SQL Server 連線；含 `demoadm_app` 密碼，root:644）
  - `compose.yaml`：容器定義（加入 `caddy_default`、`sql-express_default` 網路）
  - `_log/`、`_upload/`、`_temp/`：掛載到容器內對應目錄（uid 1654 可寫）
  - `_keys/`：ASP.NET DataProtection keys（持久化登入 cookie 加密金鑰）

## 資料庫

- SQL Server 2025 容器 `sql-express-sql-express-1`（網路 `sql-express_default`）
- Database：`DemoAdm`，collation `Chinese_Taiwan_Stroke_CI_AS`
- 應用登入：`demoadm_app`（db_owner），密碼只看 `/opt/demoadm/appsettings.Production.json`
- 資料來源：本機 SQL Server Express 的 `DemoAdm` 資料庫，以腳本方式匯出後在 VM 匯入
  （欄位/資料由 `sys` 中繼資料 + `System.Data.SqlClient` 產生，未使用 .bak，因為 SQL Express 備份資料夾權限讀不到）

## 反向代理

- `/opt/caddy/Caddyfile` 新增：

```
demoadm.datapool.tw {
    reverse_proxy demoadm:8080
}
```

- 修改前備份：`/opt/caddy/Caddyfile.before-demoadm.20261208-062242`
- 套用：`sudo docker exec caddy-caddy-1 caddy validate --config /etc/caddy/Caddyfile`
  然後 `sudo docker exec caddy-caddy-1 caddy reload --config /etc/caddy/Caddyfile`

## 重新部署（更新程式）

本機（Windows）：

```powershell
dotnet publish 'C:\_project\DemoAdm\DemoAdm.csproj' -c Release -r linux-x64 --no-self-contained -o "$env:TEMP\demoadm-linux-prod"
# 把 _template 一併放入（如需）
tar -czf "$env:TEMP\app.tar.gz" -C "$env:TEMP\demoadm-linux-prod" .
gcloud compute scp "$env:TEMP\app.tar.gz" main:. --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap
gcloud compute ssh main --zone=asia-east1-c --project=stately-lyceum-340802 --tunnel-through-iap --command="sudo -n tar -xzf ~/app.tar.gz -C /opt/demoadm/app && rm -f ~/app.tar.gz && cd /opt/demoadm && sudo -n docker compose -f compose.yaml up -d --remove-orphans"
```

驗證：

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://demoadm.datapool.tw/Home/Login
```

## 注意

- 之前 VS 發佈的 `NETSDK1152`（`_ViewImports.cshtml` 重複）已由 `DemoAdm.csproj` 的
  `ExcludeSharedViewImportsFromPublish` target 排除；`dotnet publish` 已驗證成功。
- VM 記憶體 4GB，目前可用約 1.1GB；若不穩可升級 `e2-standard-2`（8GB）。
- 後台目前公開於網路；如需限制來源 IP 或加 basic auth，可調整 Caddy `demoadm.datapool.tw` 區塊。
- 若之後用到 SkiaSharp 繪圖功能（驗證碼、QR 等），Linux 容器需加
  `SkiaSharp.NativeAssets.Linux` 套件（目前 DemoAdm 登入/CRUD 未使用）。
- 本機 SQL Express 的 `MSSQL15.SQLEXPRESS\MSSQL\Backup\DemoAdm_deploy.bak` 是先前嘗試留下的備份檔，
  可請管理員刪除。

## VM 資源設定（2026-12-08 調整）

### 2GB swap（保底，避免 OOM）

- `/swapfile`（2 GiB，root:600），`/etc/fstab` 已加 `/swapfile none swap sw 0 0`
- `/etc/sysctl.d/99-swap.conf`：`vm.swappiness=10`（只在記憶體吃緊時才用 swap）
- 檢查：`sudo /sbin/swapon --show`、`free -h`

### SQL Server 記憶體（sql-express 容器，SQL Server 2025 Express）

- `max server memory` 已由預設無限制改為 **512 MB**（動態生效，不需重啟）：
  `EXEC sp_configure 'max server memory (MB)', 512; RECONFIGURE;`
- 容器 compose（`/opt/sql-express/compose.yaml`）新增：
  `MSSQL_MEMORY_LIMIT_MB: "512"`（程序總記憶體上限，重啟後生效）
- 修改前備份：`/opt/sql-express/compose.yaml.before-memlimit.20261208-071355`
- 調整後：SQL Server 容器 RSS 由約 **1009 MB → 436 MB**，VM 可用記憶體由約 1.0 GB → 約 **1.6 GB**
- 若之後有大報表/大量匯出出現「記憶體不足」錯誤，把 `MSSQL_MEMORY_LIMIT_MB` 改成 `768`（同時可調高
  `max server memory` 到 768），再 `sudo docker compose -f /opt/sql-express/compose.yaml up -d` 即可（約 5 秒）。
- 還原方式：`sudo cp /opt/sql-express/compose.yaml.before-memlimit.20261208-071355 /opt/sql-express/compose.yaml`
  後重新 `up -d`，並把 `max server memory` 調回需要的值。
