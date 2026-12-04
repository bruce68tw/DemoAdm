/** 原生 PJAX 設定；專案相關處理由 _Pjax.ts 提供。 */
interface MyPjaxOptions {
    /** 要替換內容的容器 CSS selector。 */
    container: string;
    /** 請求方法，預設 POST。 */
    method?: string;
    /** 要攔截的連結，預設 a[data-pjax]。 */
    selector?: string;
    /** 額外請求標頭；PJAX 與 CSRF 標頭由模組設定。 */
    headers?: HeadersInit;
    /** 導覽前執行；回傳 false 取消導覽，歷史導覽的 target 為 null。 */
    beforeNavigate?: (context: { url: string; target: Element | null }) => boolean | void;
    /** 將回應轉為 HTML；有設定時也由此函數處理 HTTP 錯誤內容。 */
    transformResponse?: (text: string, response: Response) => string | Promise<string>;
    /** 內容替換、script 執行與捲動完成後通知。 */
    onSuccess?: (context: { url: string; response: Response }) => void;
    /** 回傳 true 表示已處理錯誤；否則改為整頁導覽。 */
    onError?: (error: unknown) => boolean | void;
}

/** 單次導覽選項，供程式導覽與瀏覽器歷史還原使用。 */
interface MyPjaxNavigation {
    /** 觸發導覽的元素；程式或歷史導覽時可省略。 */
    target?: Element;
    /** false 表示不新增歷史紀錄，供 popstate 使用。 */
    history?: boolean;
    /** 要還原的位置；省略時捲到頂端或網址錨點。 */
    scroll?: { x: number; y: number };
}

/** 對外提供初始化、導覽及清理三個入口。 */
interface MyPjaxApi {
    init(options: MyPjaxOptions): void;
    navigateA(url: string, settings?: MyPjaxNavigation): Promise<boolean>;
    destroy(): void;
}

/** 已套用預設值的設定，以及銷毀時需還原的瀏覽器狀態。 */
type MyPjaxState = MyPjaxOptions & {
    method: string;
    selector: string;
    previousScrollRestoration: ScrollRestoration;
};

/**
 * 原生 PJAX 導覽模組，以 IIFE 隔離單一導覽實例的狀態。
 * @example
 * MyPjax.init({ container: '.x-main-right', method: 'POST' });
 * await MyPjax.navigateA('/Column/Read');
 */
(function (global: Window) {
    'use strict';

    // null 表示尚未初始化，或已銷毀。
    let options: MyPjaxState | null = null;
    // 新導覽取消舊請求；流水號另用來忽略已完成但過時的回應。
    let controller: AbortController | null = null;
    let generation = 0;
    // 使用目前完整文件的 CSP nonce，避免套用局部回應中的另一組 nonce。
    let nonce = '';
    // history.state 中屬於本模組的捲動位置紀錄。
    const stateKey = 'myPjax';

    /** 將網址轉為絕對 URL，僅接受同源 HTTP／HTTPS 位址。 */
    function resolveUrl(value: string): URL {
        const url = new URL(value, location.href);
        if (!/^https?:$/.test(url.protocol) || url.origin !== location.origin)
            throw new Error('MyPjax only supports same-origin HTTP URLs.');
        return url;
    }

    /** 保存目前捲動位置，並保留 history.state 中其他模組的資料。 */
    function saveScroll(): void {
        history.replaceState(Object.assign({}, history.state, {
            [stateKey]: { x: scrollX, y: scrollY }
        }), '', location.href);
    }

    /** 攔截一般左鍵連結；另開分頁、下載、外站及同頁錨點仍由瀏覽器處理。 */
    function onClick(event: MouseEvent): void {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target instanceof Element
            ? event.target.closest<HTMLAnchorElement>(options.selector) : null;
        if (!link || !link.matches('a[href]') || link.hasAttribute('download') ||
            (link.target && link.target !== '_self')) return;
        let url: URL;
        try { url = resolveUrl(link.href); } catch (_) { return; }
        if (url.pathname === location.pathname && url.search === location.search &&
            url.hash) return;
        event.preventDefault();
        void navigateA(url.href, { target: link });
    }

    /** 上一頁／下一頁重新請求內容，不新增紀錄；未知狀態則整頁重載。 */
    function onPopState(event: PopStateEvent): void {
        if (!event.state || !event.state[stateKey]) {
            location.reload();
            return;
        }
        void navigateA(location.href, { history: false, scroll: event.state[stateKey] });
    }

    /**
     * innerHTML 不會執行 script，因此依文件順序重建可執行的 script。
     * 等待外部檔案與 module 載入，保留 text/template、JSON 等資料節點。
     */
    async function runScriptsA(container: Element, signal: AbortSignal): Promise<void> {
        for (const old of Array.from(container.querySelectorAll<HTMLScriptElement>('script'))) {
            if (signal.aborted) return;
            const type = (old.getAttribute('type') || '').trim().toLowerCase();
            if (type && !/^(module|(?:text|application)\/(?:java|ecma)script)$/.test(type))
                continue;
            const script = document.createElement('script');
            for (const attr of old.attributes) {
                if (attr.name !== 'nonce') script.setAttribute(attr.name, attr.value);
            }
            if (nonce) script.nonce = nonce;
            script.async = false;
            script.textContent = old.textContent;
            if (script.hasAttribute('src') || type === 'module') {
                await new Promise<void>((resolve, reject) => {
                    const abort = () => {
                        script.remove();
                        reject(new DOMException('Navigation aborted', 'AbortError'));
                    };
                    const cleanup = () => signal.removeEventListener('abort', abort);
                    script.onload = () => { cleanup(); resolve(); };
                    script.onerror = () => {
                        cleanup();
                        reject(new Error('Unable to load PJAX script: ' + script.src));
                    };
                    signal.addEventListener('abort', abort, { once: true });
                    old.replaceWith(script);
                });
            } else {
                old.replaceWith(script);
            }
        }
    }

    /**
     * 請求局部 HTML、更新歷史紀錄並執行頁面初始化程式。
     * @returns 完成局部導覽時為 true；取消、被新請求取代或改整頁導覽時為 false。
     * @throws 尚未初始化或傳入不支援的網址。
     */
    async function navigateA(value: string, settings: MyPjaxNavigation = {}): Promise<boolean> {
        if (!options) throw new Error('Call MyPjax.init first.');
        const url = resolveUrl(value);
        if (options.beforeNavigate && options.beforeNavigate({ url: url.href,
            target: settings.target || null }) === false) return false;
        if (controller) controller.abort();
        const current = controller = new AbortController();
        const id = ++generation;
        const config = options;
        try {
            const container = document.querySelector(config.container);
            if (!container) throw new Error('PJAX container not found: ' + config.container);
            const headers = new Headers(config.headers);
            headers.set('X-PJAX', 'true');
            headers.set('X-PJAX-Container', config.container);
            headers.set('X-Requested-With', 'XMLHttpRequest');
            const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
            if (token) headers.set('RequestVerificationToken', token.content);
            const method = config.method.toUpperCase();
            const request: RequestInit = { method, headers, credentials: 'same-origin', signal: current.signal };
            const data = new URLSearchParams({ _pjax: config.container });
            const requestUrl = new URL(url.href);
            if (method === 'GET') requestUrl.searchParams.set('_pjax', config.container);
            else request.body = data;
            const response = await fetch(requestUrl.href, request);
            let text = await response.text();
            if (id !== generation) return false;
            // 登入失效等重新導向，改由完整文件載入處理。
            if (response.redirected) {
                location.assign(resolveUrl(response.url).href);
                return false;
            }
            if (config.transformResponse) text = await config.transformResponse(text, response);
            if (id !== generation) return false;
            if (!response.ok && !config.transformResponse)
                throw new Error('PJAX HTTP ' + response.status);
            if (typeof text !== 'string') throw new Error('PJAX response must be HTML text.');
            // 完整 Layout 不能塞入局部容器，改為整頁導覽。
            if (/<(?:!doctype|html|head|body)(?:\s|>)/i.test(text)) {
                location.assign(url.href);
                return false;
            }
            const fragment = document.createElement('template');
            fragment.innerHTML = text;
            const title = fragment.content.querySelector('title');
            const nextTitle = title ? title.textContent : null;
            fragment.content.querySelectorAll('title').forEach(node => node.remove());
            const finalUrl = resolveUrl(response.headers.get('X-PJAX-URL') || url.href);
            if (settings.history !== false) {
                saveScroll();
                history.pushState({ [stateKey]: { x: 0, y: 0 } }, '', finalUrl.href);
            }
            // 讓專案在舊 DOM 移除前清理驗證等頁面資源。
            container.dispatchEvent(new CustomEvent('mypjax:beforeReplace', { bubbles: true }));
            container.replaceChildren(fragment.content);
            if (nextTitle !== null) document.title = nextTitle;
            await runScriptsA(container, current.signal);
            if (id !== generation) return false;
            const position = settings.scroll || { x: 0, y: 0 };
            scrollTo(position.x, position.y);
            if (!settings.scroll && finalUrl.hash) {
                const anchor = document.getElementById(decodeURIComponent(finalUrl.hash.slice(1)));
                if (anchor) anchor.scrollIntoView();
            }
            if (config.onSuccess) config.onSuccess({ url: finalUrl.href, response });
            return true;
        } catch (error) {
            if (current.signal.aborted || id !== generation) return false;
            if (!config.onError || config.onError(error) !== true) location.assign(url.href);
            return false;
        }
    }

    /** 取消請求、移除導覽監聽器，並還原原有的捲動還原設定。 */
    function destroy(): void {
        if (controller) controller.abort();
        generation++;
        document.removeEventListener('click', onClick);
        global.removeEventListener('popstate', onPopState);
        if (options) history.scrollRestoration = options.previousScrollRestoration;
        options = null;
    }

    /** 初始化導覽；重複呼叫時先清理舊實例，避免重複攔截點擊。 */
    function init(config: MyPjaxOptions): void {
        if (!config || !config.container || !document.querySelector(config.container))
            throw new Error('MyPjax.init requires an existing container selector.');
        destroy();
        options = Object.assign({ selector: 'a[data-pjax]', method: 'POST' }, config, {
            previousScrollRestoration: history.scrollRestoration
        });
        nonce = Array.from(document.querySelectorAll<HTMLScriptElement>('script[nonce]'))
            .map(script => script.nonce).find(Boolean) || '';
        history.scrollRestoration = 'manual';
        saveScroll();
        document.addEventListener('click', onClick);
        global.addEventListener('popstate', onPopState);
    }

    global.MyPjax = { init, navigateA, destroy };
})(window);
