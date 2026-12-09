import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { minify } from 'terser';
import CleanCSS from 'clean-css';
import ts from 'typescript';

const root = fileURLToPath(new URL('.', import.meta.url));

// 1. 共用套件：照清單順序合併，新增套件時改這裡。
// Frappe Charts、Quill 等選用套件放 _src/ext，由個別頁面載入。
const jsLibs = [
    '_src/jsLib/bootstrap.bundle-5.2.3.min.js',
    '_src/jsLib/vanillajs-datepicker-1.3.4.min.js',
    '_src/jsLib/dataTables-3.1.6.min.js',
    '_src/jsLib/dataTables.bootstrap5-3.1.6.min.js',
    '_src/jsLib/just-validate-4.3.0.min.js',
    '_src/jsLib/dayjs-1.11.21.min.js',
    '_src/jsLib/mustache-3.1.0.min.js',
];

const cssLibs = [
    '_src/cssLib/bootstrap-5.2.3.css',
    '_src/cssLib/dataTables.bootstrap5-3.1.6.min.css',
    '_src/cssLib/vanillajs-datepicker-bs5-1.3.4.min.css',
    '_src/cssLib/icomoon.css',
];

// 2. 專案建置規則：要處理哪些目錄、檔名與執行順序。
async function buildProjectAssets(context, viewsOnly) {
    // 建置流程：來源相對於專案根目錄，輸出相對於 wwwroot。
    await compileTsDirectory(context, '_src/tsView', 'jsView');
    if (viewsOnly) return;

    await compileTsDirectory(context, '_src/ext', 'ext');
    copyDirectory(context, '_src/ext', 'ext'); // 原樣複製 JS、CSS、授權文字檔

    await mergeJsDirectory(context, '_src/jsBase', 'jsBase.min.js');
    await mergeJs(context, jsLibs, 'lib.min.js');

    mergeCssDirectory(context, '_src/cssBase', 'base.min.css');
    mergeCss(context, cssLibs, 'lib.min.css');

    for (const lang of ['zh-TW', 'zh-CN', 'en-US']) {
        await mergeJsDirectory(context, `wwwroot/locale/${lang}`, `locale/${lang}.min.js`);
    }
}

// 3. Vite 設定：npm run build 完整建置；build:views 只編譯頁面。
export default defineConfig(({ mode }) => {
    const viewsOnly = mode === 'views';

    return {
        root,
        publicDir: false,
        plugins: [buildExtraAssets(viewsOnly)],
        build: {
            outDir: 'wwwroot',
            emptyOutDir: false, // wwwroot 還有圖片、字型等檔案，不可清空
            target: 'es2019',
            sourcemap: true,
            minify: 'terser',
            lib: {
                // 只編譯頁面時使用空入口，避免重建 base.min.js。
                entry: viewsOnly ? 'virtual:views' : '_src/forBoth.ts',
                name: 'AppBundle', // IIFE 匯出用的固定全域名稱，與專案名稱無關
                formats: ['iife'], // 一般 script 載入，沿用現有全域變數
                fileName: () => viewsOnly ? 'jsView/.vite-entry.js' : 'base.min.js',
            },
            rolldownOptions: {
                treeshake: false, // 保留透過 window 提供給各頁面的類別
            },
        },
    };
});


//=== 以下內容不含商業規則, 可不必檢視 !! ===
// Vite 外掛：提供空入口，並在輸出前呼叫專案建置規則。
function buildExtraAssets(viewsOnly) {
    return {
        name: 'mvc-assets',
        // Vite 需要入口；只建置頁面時提供空入口，結束後移除空產物。
        resolveId(id) {
            if (id === 'virtual:views' || id.replaceAll('\\', '/').endsWith('/virtual:views')) {
                return '\0virtual:views';
            }
        },
        load(id) {
            if (id === '\0virtual:views') return '';
        },
        async generateBundle(_options, bundle) {
            if (viewsOnly) {
                delete bundle['jsView/.vite-entry.js'];
                delete bundle['jsView/.vite-entry.js.map'];
            }
            await buildProjectAssets(this, viewsOnly);
        },
    };
}

// 4. 通用任務實作：context 是 Vite 提供的監看與輸出介面。
function read(context, file) {
    const fullPath = path.join(root, file);
    context.addWatchFile(fullPath);
    return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(fullPath));
}

function listFiles(context, directory, extension) {
    const fullPath = path.join(root, directory);
    context.addWatchFile(fullPath); // 也監看新增／刪除檔案
    return readdirSync(fullPath, { withFileTypes: true })
        .filter(item => item.isFile() && item.name.endsWith(extension))
        .map(item => `${directory}/${item.name}`)
        .sort();
}

function write(context, fileName, source) {
    context.emitFile({ type: 'asset', fileName, source });
}

async function writeJs(context, sources, output, inputMap) {
    const result = await minify(sources, {
        ecma: 2019,
        sourceMap: {
            content: inputMap,
            includeSources: true,
            filename: path.basename(output),
            url: path.basename(output) + '.map',
        },
    });
    write(context, output, result.code);
    write(context, output + '.map', result.map);
}

// 每個 TS 各自編譯成一個 JS，不把共用 base 再打包一次。
async function compileTsDirectory(context, sourceDirectory, outputDirectory) {
    for (const file of listFiles(context, sourceDirectory, '.ts')) {
        const originalSource = read(context, file);
        const result = ts.transpileModule(originalSource, {
            fileName: file,
            compilerOptions: {
                target: ts.ScriptTarget.ES2019,
                module: ts.ModuleKind.None,
                sourceMap: true,
                inlineSources: true,
            },
        });
        const source = '(function(){\n' + result.outputText.replace(/^\/\/# sourceMappingURL=.*$/m, '') + '\n})();';
        const inputMap = JSON.parse(result.sourceMapText);
        inputMap.sources = [file];
        inputMap.sourcesContent = [originalSource];
        // IIFE 開頭多一行，讓壓縮後的位置仍對應原始 TS。
        inputMap.mappings = ';' + inputMap.mappings;
        const output = `${outputDirectory}/${path.basename(file, '.ts')}.js`;
        await writeJs(context, { [file]: source }, output, inputMap);
    }
}

// 依清單順序合併 JS，再壓縮及產生 source map。
async function mergeJs(context, files, output) {
    const sources = {};
    for (const file of files) sources[file] = read(context, file);
    await writeJs(context, sources, output);
}

async function mergeJsDirectory(context, directory, output) {
    await mergeJs(context, listFiles(context, directory, '.js'), output);
}

function mergeCss(context, files, output) {
    const source = files.map(file => read(context, file)).join('\n');
    // CSS 裡的字型、圖片路徑沿用原值。
    const result = new CleanCSS({ rebase: false }).minify(source);
    if (result.errors.length) throw new Error(result.errors.join('\n'));
    write(context, output, result.styles);
}

function mergeCssDirectory(context, directory, output) {
    mergeCss(context, listFiles(context, directory, '.css'), output);
}

// 遞迴複製選用套件；TS 由 compileTsDirectory 處理。
function copyDirectory(context, sourceDirectory, outputDirectory) {
    const fullPath = path.join(root, sourceDirectory);
    context.addWatchFile(fullPath);
    for (const item of readdirSync(fullPath, { withFileTypes: true })) {
        const source = `${sourceDirectory}/${item.name}`;
        const output = `${outputDirectory}/${item.name}`;
        if (item.isDirectory()) copyDirectory(context, source, output);
        else if (/\.(js|css|txt)$/.test(item.name)) write(context, output, read(context, source));
    }
}
