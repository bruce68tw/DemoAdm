/** 專案支援驗證的原生輸入元素。 */
type ValidInput = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * 管理單份表單的 JustValidate 實例，由 _Valid 統一建立與清理。
 * 每個元素有獨立 selector，避免多筆明細的重複 name/id 相互覆蓋。
 */
class MyValidator {
    // JustValidate 負責驗證調度、欄位事件及訊息顯示。
    private engine: import('just-validate').default;
    // 元素對應唯一 selector 與錯誤容器；以元素本身區分同名明細欄位。
    private fields = new Map<ValidInput, { selector: string; host: HTMLElement }>();
    // 追蹤動態新增／刪除的欄位，不監聽驗證訊息本身的變更。
    private observer: MutationObserver;
    private disposed = false;
    // 銷毀時還原表單原本是否停用瀏覽器驗證。
    private originalNoValidate: boolean;
    // capture 階段先同步欄位，讓 JustValidate 的 submit 事件看見最新明細。
    private onSubmit = () => this.sync();

    /** 建立表單驗證、註冊現有欄位並開始觀察明細變動。 */
    constructor(readonly form: HTMLFormElement) {
        this.originalNoValidate = form.noValidate;
        form.addEventListener('submit', this.onSubmit, true);
        this.engine = new JustValidate(form, {
            errorFieldCssClass: 'error', errorLabelCssClass: 'error',
            errorFieldStyle: {}, errorLabelStyle: {}, successFieldStyle: {},
            focusInvalidField: false, lockForm: false, submitFormAutomatically: false
        });
        this.engine.onValidate(() => this.updateBoxes());
        this.sync();
        this.observer = new MutationObserver(records => {
            if (records.some(record => [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)]
                .some(node => node instanceof Element &&
                    (node.matches('input,select,textarea') || node.querySelector('input,select,textarea'))))) this.sync();
        });
        this.observer.observe(form, { childList: true, subtree: true });
    }

    /** 排除不可編輯及一般隱藏欄位；.xd-valid 隱藏代理欄位仍需驗證。 */
    private eligible(input: ValidInput): boolean {
        if (input.closest('.datepicker-dropdown,.xd-quill')) return false;
        if (_iHtml.isEditor(input)) return _iHtml.isEnabled(input) && !input.matches(':disabled,.xi-unsave');
        if (input.matches(':disabled, .xi-read, .xi-unsave')) return false;
        if (input.classList.contains('xd-valid')) return true;
        return !input.matches('input[type=hidden],input[type=button],input[type=submit],input[type=reset]') &&
            _Obj.isShow(input);
    }

    /** 移除失效欄位並註冊新欄位，將各欄位錯誤容器放在 .xi-box 後方。 */
    sync(): void {
        if (this.disposed) return;
        for (const [input, field] of this.fields) {
            if (!this.form.contains(input) || !this.eligible(input)) {
                this.engine.removeField(field.selector);
                (input.closest('.xi-box') || _iHtml.getHost(input) || input).classList.remove('error');
                field.host.remove();
                input.removeAttribute('data-jv-key');
                this.fields.delete(input);
            }
        }
        this.form.findAll<ValidInput>('input,select,textarea').forEach(input => {
            if (!this.eligible(input) || this.fields.has(input)) return;
            const key = _Valid.nextKey();
            input.setAttribute('data-jv-key', key);
            const selector = `[data-jv-key="${key}"]`;
            const host = document.createElement('span');
            host.className = 'xd-valid-errors';
            host.setAttribute('aria-live', 'polite');
            (input.closest('.xi-box') || _iHtml.getHost(input) || input).after(host);
            this.fields.set(input, { selector, host });
            // 動態讀取屬性，讓 required/min/max 的切換立即生效。
            this.engine.addField(selector, [{
                validator: () => !this.error(input), errorMessage: () => this.error(input)
            }], { errorsContainer: host });
        });
        this.updateBoxes();
    }

    /**
     * 讀取目前 HTML／data-rule-* 屬性，回傳第一個錯誤訊息；通過時回傳空字串。
     * 訊息優先使用 data-msg-*，其次採 _Valid.messages 的目前語系。
     */
    private error(input: ValidInput): string {
        if (!this.eligible(input)) return '';
        const attr = (name: string) => input.getAttribute('data-rule-' + name.toLowerCase()) ?? input.getAttribute(name);
        const enabled = (name: string) => attr(name) !== null && attr(name) !== 'false';
        const message = (name: string, ...args: any[]) =>
            (input.getAttribute('data-msg-' + name.toLowerCase()) || _Valid.messages[name] || _Valid.messages.invalid)
                .replace(/\{(\d+)\}/g, (_, index) => String(args[Number(index)] ?? ''));
        const type = input.getAttribute('type') || '';
        const editor = _iHtml.isEditor(input);
        if (editor && _iHtml.uploadError(input)) return _iHtml.uploadError(input);
        let value = editor ? _iHtml.validationValue(input) : input.value.replace(/\r/g, '');
        if (type === 'number' && (input as HTMLInputElement).validity.badInput) return message('number');
        // 同名選項群組只要任一項勾選即可滿足必填；無 name 時單獨判斷。
        if (type === 'radio' || type === 'checkbox') {
            const group = this.form.findAll<HTMLInputElement>(`input[type="${type}"]`)
                .filter(item => item.name && item.name === input.name && !item.disabled);
            value = (group.length ? group.some(item => item.checked) : (input as HTMLInputElement).checked) ? '1' : '';
        }
        if (enabled('required') && !value.trim()) return message('required');
        if (!value) return '';
        if ((type === 'email' || enabled('email')) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return message('email');
        if (type === 'url' || enabled('url')) {
            try { if (!/^https?:$/.test(new URL(value).protocol)) return message('url'); }
            catch { return message('url'); }
        }
        if ((type === 'number' || enabled('number')) && !Number.isFinite(Number(value))) return message('number');
        if (enabled('digits') && !/^\d+$/.test(value)) return message('digits');
        for (const name of ['minlength', 'maxlength', 'min', 'max']) {
            const limit = attr(name);
            if (limit === null) continue;
            const number = name.endsWith('length') ? value.length : Number(value);
            if ((name.startsWith('min') && number < Number(limit)) ||
                (name.startsWith('max') && number > Number(limit))) return message(name, limit);
        }
        const pattern = attr('pattern');
        if (pattern) {
            try { if (!new RegExp(`^(?:${pattern})$`).test(value)) return message('pattern'); }
            catch { return message('pattern'); }
        }
        const equalTo = attr('equalTo');
        if (equalTo && value !== this.form.find<HTMLInputElement>(equalTo)?.value) return message('equalTo');
        return '';
    }

    /** 依錯誤容器是否有訊息，更新外層 .xi-box 的 error class。 */
    private updateBoxes(): void {
        const boxes = new Set<Element>();
        this.fields.forEach((_, input) => boxes.add(input.closest('.xi-box') || _iHtml.getHost(input) || input));
        boxes.forEach(box => box.classList.toggle('error', Array.from(this.fields).some(([input, field]) =>
            (input.closest('.xi-box') || _iHtml.getHost(input) || input) === box && field.host.childElementCount > 0)));
    }

    /**
     * 驗證整份表單或指定範圍（例如明細 tbody）。
     * 逐一等待所有欄位，讓錯誤一次顯示；實例在等待期間被銷毀時回傳 false。
     */
    async validA(scope: Element = this.form): Promise<boolean> {
        await _iHtml.waitUploads(scope);
        this.sync();
        let valid = true;
        for (const [input, field] of this.fields) {
            if (this.disposed) return false;
            if (scope.contains(input)) valid = await this.engine.revalidateField(field.selector) && valid;
        }
        this.updateBoxes();
        return !this.disposed && valid;
    }

    /** 驗證單一欄位並更新外層樣式；未註冊或不需驗證的欄位回傳 true。 */
    async elementA(input: Element): Promise<boolean> {
        this.sync();
        const field = this.fields.get(input as ValidInput);
        if (!field) return true;
        const valid = await this.engine.revalidateField(field.selector);
        this.updateBoxes();
        return valid;
    }

    /** 將後端或自訂錯誤顯示在指定元素，避免同名明細欄位誤定位。 */
    showError(input: Element, message: string): void {
        this.sync();
        const field = this.fields.get(input as ValidInput);
        if (!field) return;
        this.engine.showErrors({ [field.selector]: message });
        this.updateBoxes();
    }

    /**
     * 以 { 欄位識別: 訊息 } 顯示多個錯誤，依 data-fid、name 或 id 尋找欄位。
     * 同名明細須傳入對應列的 scope，否則使用表單內第一個符合的欄位。
     */
    showErrors(errors: Json, scope: Element = this.form): void {
        Object.keys(errors).forEach(fid => {
            const input = Array.from(scope.querySelectorAll<ValidInput>('input,select,textarea'))
                .find(item => item.getAttribute('data-fid') === fid || item.name === fid || item.id === fid);
            if (input) this.showError(input, errors[fid]);
        });
    }

    /** 清除驗證訊息與狀態，保留欄位值及驗證規則。 */
    reset(): void {
        this.engine.refresh();
        this.updateBoxes();
    }

    /** 停止監聽、銷毀套件並移除識別與訊息容器，還原表單原始設定。 */
    destroy(): void {
        this.disposed = true;
        this.form.removeEventListener('submit', this.onSubmit, true);
        this.observer.disconnect();
        this.engine.destroy();
        this.fields.forEach((field, input) => {
            (input.closest('.xi-box') || _iHtml.getHost(input) || input).classList.remove('error');
            input.removeAttribute('data-jv-key');
            field.host.remove();
        });
        this.fields.clear();
        this.form.noValidate = this.originalNoValidate;
    }
}
window.MyValidator = MyValidator;
