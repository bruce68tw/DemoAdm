type HtmlEditorState = {
    source: HtmlElm; host: HtmlElm; quill: import('quill').default;
    originalHtml: string; baseline: string; hidden: HtmlElm['hidden']; validClass: boolean;
    loading: boolean; enabled: boolean; onChange: () => void;
    uploads: Set<Promise<void>>; requests: Set<AbortController>; uploadError: string;
};

/**
 * Quill 圖文欄位；原欄位保留 data-fid、HTML 值與驗證規則。
 * 使用畫面須先載入 /ext/quill.snow-2.0.3.css 與 /ext/quill-2.0.3.min.js。
 */
class _iHtml extends _iBase {
    static Filter = '[data-type="html"]';
    private static instances = new Map<HtmlElm, HtmlEditorState>();
    private static observer: MutationObserver | null = null;

    /** 相容既有介面；重複呼叫不建立第二組工具列。 */
    static init(edit: OneMany, prog: string, height = 200): void {
        this.initWithin(edit.eform, height);
    }

    /** 主檔與動態明細共用入口，亦支援尚未插入頁面的列。 */
    static initWithin(box: HtmlElm, height = 200): void {
        const sources = box.findAll<HtmlElm>(this.Filter);
        if (box instanceof HTMLElement && box.matches(this.Filter)) sources.unshift(box);
        for (const source of sources) this.ensure(source, height);
    }

    /** 未修改時傳回原始 HTML，避免 Quill 正規化標籤造成假異動。 */
    static getO(obj: HtmlElm): string {
        if (!obj) return '';
        const state = this.ensure(obj);
        return this.signature(state) === state.baseline ? state.originalHtml : this.html(state);
    }

    /** 載入資料重設比較基準及復原歷史，不視為使用者修改。 */
    static setO(obj: HtmlElm, value: string): void {
        if (!obj) return;
        const state = this.ensure(obj);
        this.cancelUploads(state);
        this.load(state, value ?? '');
    }

    static setEditO(obj: HtmlElm, status: boolean): void {
        if (!obj) return;
        const state = this.ensure(obj);
        state.enabled = status && !obj.matches(':disabled');
        state.quill.enable(state.enabled);
        state.host.findAll<HTMLButtonElement | HTMLSelectElement>('.ql-toolbar button,.ql-toolbar select')
            .forEach(control => control.disabled = !state.enabled);
        state.host.classList.toggle('xi-read2', !state.enabled);
    }

    /** 逐欄比對 subFilter，避免逗號 selector 擴大選取範圍。 */
    static setEdits(box: ParentNode, subFilter: string, status: boolean): void {
        for (const obj of _Obj.findAll(this.Filter, box))
            if (!subFilter || obj.matches(subFilter)) this.setEditO(obj, status);
    }

    static isEditor(obj: Element): boolean { return this.instances.has(obj as HtmlElm); }

    static isEnabled(obj: Element): boolean { return this.instances.get(obj as HtmlElm)?.enabled ?? false; }

    static getHost(obj: Element): HtmlElmN { return this.instances.get(obj as HtmlElm)?.host ?? null; }

    /** 必填及長度驗證使用文字；圖片等嵌入物也算內容。 */
    static validationValue(obj: Element): string {
        const state = this.instances.get(obj as HtmlElm);
        return state ? state.quill.getContents().ops.map(op => typeof op.insert === 'string'
            ? op.insert : '\uFFFC').join('').replace(/\n$/, '') : '';
    }

    static uploadError(obj: Element): string { return this.instances.get(obj as HtmlElm)?.uploadError ?? ''; }

    /** 儲存驗證前等待圖片，避免送出尚未完成插入的內容。 */
    static async waitUploads(box: Element): Promise<void> {
        const states = Array.from(this.instances.values()).filter(state => box.contains(state.source));
        while (states.some(state => state.uploads.size))
            await Promise.all(states.flatMap(state => Array.from(state.uploads)));
    }

    /** PJAX、刪除明細時移除事件、工具列並取消未完成上傳。 */
    static destroyWithin(box: Element): void {
        for (const [source, state] of this.instances) {
            if (!box.contains(source)) continue;
            this.dispose(state);
            this.instances.delete(source);
        }
        this.stopObserver();
    }

    private static ensure(source: HtmlElm, height = 200): HtmlEditorState {
        const existing = this.instances.get(source);
        if (existing) return existing;
        if (typeof Quill === 'undefined') {
            throw new Error('Load ext/quill-2.0.3.min.js and ext/quill.snow-2.0.3.css before initializing HTML fields.');
        }
        const originalHtml = this.input(source)?.value ?? source.html();
        const host = document.createElement('div');
        host.className = 'xd-quill';
        const editor = document.createElement('div');
        editor.style.minHeight = `${height}px`;
        host.append(editor);
        source.after(host);
        let state: HtmlEditorState;
        const quill = new Quill(editor, {
            theme: 'snow', bounds: host, placeholder: source.getAttribute('placeholder') ?? '',
            formats: ['header', 'bold', 'italic', 'underline', 'strike', 'color', 'background',
                'list', 'indent', 'align', 'blockquote', 'code-block', 'link', 'image'],
            modules: {
                toolbar: {
                    container: [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline', 'strike'],
                        [{ color: [] }, { background: [] }], [{ list: 'ordered' }, { list: 'bullet' }],
                        [{ align: [] }], ['blockquote', 'link', 'image'], ['clean']],
                    handlers: { image: () => this.chooseImage(state) }
                },
                uploader: {
                    mimetypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
                    handler: (range: { index: number }, files: File[]) => this.startUpload(state, files, range.index)
                },
                clipboard: { matchers: [['IMG', (_node: Node, delta: import('quill-delta').default) => {
                    // 檔案貼上走 uploader；不讓 HTML 貼上夾帶新的 base64 圖片。
                    if (state?.loading) return delta;
                    const Delta = Quill.import('delta');
                    return new Delta(delta.ops.filter(op => typeof op.insert !== 'object' ||
                        !String(op.insert.image ?? '').startsWith('data:')));
                }]] }
            }
        });
        state = { source, host, quill, originalHtml: '', baseline: '', hidden: source.hidden,
            validClass: source.classList.contains('xd-valid'), loading: false, enabled: true,
            onChange: () => {
                if (state.loading) return;
                this.syncValue(state);
                void _Valid.elementA(source);
            }, uploads: new Set(), requests: new Set(), uploadError: '' };
        this.instances.set(source, state);
        source.hidden = true;
        source.classList.add('xd-valid');
        quill.on('text-change', state.onChange);
        this.load(state, originalHtml);
        this.setEditO(source, !source.matches(':disabled,[readonly],.xi-read'));
        if (!this.observer) {
            this.observer = new MutationObserver(records => {
                for (const [obj, entry] of this.instances) {
                    // 只清除被移除的子樹，保留尚未插入頁面的明細。
                    if (!obj.isConnected && records.some(record => Array.from(record.removedNodes)
                        .some(node => node === obj || node.contains(obj)))) {
                        this.dispose(entry);
                        this.instances.delete(obj);
                    }
                }
                this.stopObserver();
            });
            this.observer.observe(document.body, { childList: true, subtree: true });
        }
        return state;
    }

    private static load(state: HtmlEditorState, html: string): void {
        state.loading = true;
        try {
            state.quill.clipboard.dangerouslyPasteHTML(html, 'silent');
            state.quill.history.clear();
            state.originalHtml = html;
            state.baseline = this.signature(state);
            state.uploadError = '';
            this.syncValue(state);
        } finally { state.loading = false; }
    }

    private static signature(state: HtmlEditorState): string { return JSON.stringify(state.quill.getContents().ops); }

    private static html(state: HtmlEditorState): string {
        return this.validationValue(state.source).trim() ? state.quill.getSemanticHTML() : '';
    }

    private static syncValue(state: HtmlEditorState): void {
        const value = this.signature(state) === state.baseline ? state.originalHtml : this.html(state);
        const input = this.input(state.source);
        if (input) input.value = value;
        else state.source.textContent = value;
    }

    private static chooseImage(state: HtmlEditorState): void {
        if (!state.enabled) return;
        const index = state.quill.getSelection()?.index ?? state.quill.getLength() - 1;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/png,image/jpeg,image/gif,image/webp';
        input.multiple = true;
        input.addEventListener('change', () => this.startUpload(state, Array.from(input.files ?? []), index), { once: true });
        input.click();
    }

    private static startUpload(state: HtmlEditorState, files: File[], index: number): void {
        if (!state.enabled || this.instances.get(state.source) !== state) return;
        files = files.filter(file => ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type));
        if (!files.length) return;
        const task = this.upload(state, files, index);
        state.uploads.add(task);
        void task.finally(() => state.uploads.delete(task));
    }

    private static async upload(state: HtmlEditorState, files: File[], index: number): Promise<void> {
        state.uploadError = '';
        const request = new AbortController();
        state.requests.add(request);
        try {
            for (const file of files) {
                const data = new FormData();
                data.append('file', file);
                const headers = new Headers({ 'X-Requested-With': 'XMLHttpRequest' });
                const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;
                if (token) headers.set('RequestVerificationToken', token);
                if (_Fun.jwtToken) headers.set('Authorization', _Jwt.getJwtBearer());
                const response = await fetch('SetHtmlImage', { method: 'POST', body: data, headers,
                    credentials: 'same-origin', signal: request.signal });
                if (!response.ok || response.redirected) throw new Error(`Image upload HTTP ${response.status}`);
                const url = response.headers.get('Content-Type')?.includes('application/json')
                    ? await response.json() : (await response.text()).trim();
                if (typeof url !== 'string' || !url || /[<>\s]/.test(url) || _Ajax.resultToErrMsg(url) ||
                    !['http:', 'https:'].includes(new URL(url, document.baseURI).protocol))
                    throw new Error('Image upload did not return an image URL.');
                if (request.signal.aborted || this.instances.get(state.source) !== state) return;
                if (!state.enabled) return;
                index = Math.min(index, state.quill.getLength() - 1);
                state.quill.insertEmbed(index++, 'image', url, 'user');
            }
        } catch (error) {
            if (request.signal.aborted) return;
            state.uploadError = _Valid.messages.invalid;
            console.error(error);
            _Tool.msg(state.uploadError);
            void _Valid.elementA(state.source);
        } finally { state.requests.delete(request); }
    }

    private static cancelUploads(state: HtmlEditorState): void {
        for (const request of state.requests) request.abort();
        state.requests.clear();
        state.uploads.clear();
    }

    private static dispose(state: HtmlEditorState): void {
        this.syncValue(state);
        this.cancelUploads(state);
        state.quill.off('text-change', state.onChange);
        state.quill.disable();
        state.host.remove();
        state.source.hidden = state.hidden;
        state.source.classList.toggle('xd-valid', state.validClass);
    }

    private static stopObserver(): void {
        if (!this.instances.size) {
            this.observer?.disconnect();
            this.observer = null;
        }
    }
}
window._iHtml = _iHtml;
