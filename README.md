# DemoAdm 前端建置

前端使用 Vite，ASP.NET MVC 繼續提供頁面與 wwwroot 靜態檔案。
請使用 Node.js 22.12 以上版本，先執行 `npm ci`。
前端來源檔統一使用 UTF-8 編碼。

- `npm run build`：完整建置共用程式、頁面、擴充套件、CSS 與三種語系。
- `npm run build:views`：只建置 `_src/tsView/*.ts`，對應原本的預設 Gulp 任務。
- `npm run dev` 或 `npm run watch`：先完整建置，之後監看來源異動並重新產出檔案；另行啟動 ASP.NET 專案並重新整理頁面。
- `npm run test:bundles`：以本機 Edge 驗證共用 bundle、Frappe Charts 與 Quill 按需載入；執行前先完成建置。

`vite.config.mjs` 保留既有固定檔名、傳統 script 全域變數與第三方套件順序，Razor 頁面不需更改。`wwwroot` 亦包含手動維護的靜態檔案，因此建置不清空該目錄。JS 會產生 source map；字型及圖片沿用既有路徑。移除或更名來源時，請同步移除對應的舊產出檔案。

建置程式集中在單一 `vite.config.mjs`：① 共用 JS／CSS 清單（順序即載入順序）；② `buildProjectAssets` 專案建置規則（來源目錄、輸出檔名、順序）；③ Vite 設定與外掛銜接；④ 通用編譯、壓縮與複製函式。修改建置規則時看 `buildProjectAssets`，不必進入外掛。`context` 是 Vite 提供的監看與輸出介面。來源路徑相對於專案根目錄，輸出路徑相對於 `wwwroot`。選用套件只要放入 `_src/ext`，完整建置就會複製到 `wwwroot/ext`。

`base.min.js` 由 Vite library 模式打包；其他傳統腳本、CSS、語系及擴充資產由 Vite plugin 產出。Frappe Charts、Quill 與 SVG 保留在 `wwwroot/ext`，不併入共用程式。

圖表採用 Frappe Charts 2.3.0，JS、CSS 與授權檔保存在 `_src/ext`，完整建置時複製到 `wwwroot/ext`。個別頁面自行載入下列 JS 與 CSS，共用 bundle 只包含 `_Chart` 封裝，不包含圖表套件。容器使用獨立 `<div>`，不再使用 `<canvas>`。方法保留 `line`、`hbar`、`pie`、`doughnut`、`groupLine`、`groupBar`、`drawLine` 與 `initPie`。

```html
<link rel="stylesheet" href="/ext/frappe-charts-2.3.0.min.css">
<script src="/ext/frappe-charts-2.3.0.min.js"></script>
<div id="salesChart"></div>
<script>
    const chart = _Chart.groupBar(document.getElementById('salesChart'), {
        title: '銷售統計',
        labels: ['一月', '二月'],
        datasets: [
            { name: '今年', values: [30, 45] },
            { name: '去年', values: [20, 35] }
        ],
        options: { height: 300, colors: ['#295AE7', '#22E352'] }
    });
</script>
```

單組資料可以直接傳入 `values: [30, 45]`。`options` 和 `initPie` 最後一個參數採用 Frappe Charts 的設定，不接受舊 Chart.js 的 `plugins`、`scales` 或 `datasets[].data` 設定。圓餅與甜甜圈提示會顯示數值及百分比；預設關閉動畫。重畫同一容器會先清理舊圖，PJAX 替換區塊前會自動清理該區圖表；其他手動移除的區塊請先呼叫 `_Chart.destroyWithin(container)` 或 `chart.destroy()`。
