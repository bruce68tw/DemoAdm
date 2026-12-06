/** 日期欄位的 vanillajs-datepicker 封裝；UI 格式依語系，傳回值維持 YYYY/MM/DD。 */
class _iDate extends _iBase {
    static BoxFilter = '.date';
    private static instances = new Map<HTMLInputElement, import('vanillajs-datepicker').Datepicker>();
    private static listeners = new WeakMap<HTMLInputElement, EventListener>();
    private static observer: MutationObserver | null = null;

    /** 初始化指定容器內的日期欄位；重複呼叫時沿用既有實例。 */
    static init(box: HtmlElm, fid?: string): void {
        const dates = fid ? _Obj.getAll(fid, box).map(obj => obj.closest(this.BoxFilter))
            : [...box.findAll<HtmlElm>(this.BoxFilter), ...(box instanceof Element && box.matches(this.BoxFilter) ? [box] : [])];
        for (const element of new Set(dates)) {
            const input = element?.querySelector<HTMLInputElement>('input');
            if (input) this.getInstance(input);
        }
    }

    /** 讀取 UI 日期，以本地年月日輸出，避免日期因 UTC 轉換而偏移。 */
    static getO(obj: HtmlElm): string {
        const input = obj instanceof HTMLInputElement ? obj : null;
        if (!input?.value) return '';
        const date = Datepicker.parseDate(input.value, this.format(), this.language());
        return date == null ? '' : Datepicker.formatDate(date, 'yyyy/mm/dd');
    }

    /** 接受後端日期或 datetime；更新 input、日曆及欄位驗證。 */
    static setO(obj: HtmlElm, value: string): void {
        if (!(obj instanceof HTMLInputElement)) return;
        const picker = this.getInstance(obj);
        if (value) picker.setDate(_Date.dsToUiDate(value));
        else picker.setDate({ clear: true });
        void _Valid.elementA(obj);
    }

    /** 切換編輯狀態；停用時同步關閉日曆。 */
    static setEditO(obj: HtmlElm, status: boolean): void {
        if (!(obj instanceof HTMLInputElement)) return;
        obj.disabled = !status;
        if (!status) this.instances.get(obj)?.hide();
    }

    /** 日曆按鈕入口；停用欄位不開啟。 */
    static onToggle(): void {
        const input = this.buttonInput();
        if (input && !input.disabled) this.getInstance(input).show();
    }

    /** 清除按鈕入口；停用欄位維持原值。 */
    static onReset(): void {
        const input = this.buttonInput();
        if (input && !input.disabled) this.getInstance(input).setDate({ clear: true });
    }

    /** 讀取欄位是否可編輯。 */
    static getEditO(obj: HtmlElm): boolean {
        return obj instanceof HTMLInputElement && !obj.disabled;
    }

    /** 語系腳本載入後，保留選取日期並更新現有日曆的語系及格式。 */
    static refreshLocale(): void {
        for (const [input, picker] of this.instances) {
            const date = picker.getDate();
            picker.setOptions({ language: this.language(), format: this.format(),
                weekStart: _Fun.locale.startsWith('zh') ? 1 : 0 });
            if (date instanceof Date) picker.setDate(date);
        }
    }

    /** 在明細刪除或 PJAX 替換前移除 body 上的日曆及事件。 */
    static destroyWithin(container: Element): void {
        for (const [input, picker] of this.instances) {
            if (container.contains(input)) {
                this.dispose(input, picker);
                this.instances.delete(input);
            }
        }
        this.stopObserverIfEmpty();
    }

    /** 取得日期實例；保留手動輸入，按鈕負責開啟日曆。 */
    private static getInstance(input: HTMLInputElement): import('vanillajs-datepicker').Datepicker {
        let picker = this.instances.get(input);
        if (picker) {
            // 明細可能先在離線 DOM 初始化，再插入 modal。
            const parent = input.closest<HTMLElement>('.modal') || document.body;
            if (picker.pickerElement && picker.pickerElement.parentElement !== parent) {
                parent.append(picker.pickerElement);
                picker.config.container = parent;
            }
            return picker;
        }
        picker = new Datepicker(input, {
            format: this.format(), language: this.language(),
            container: input.closest<HTMLElement>('.modal') || document.body,
            buttonClass: 'btn', autohide: true, todayHighlight: true,
            showOnFocus: false, showOnClick: false, updateOnBlur: true,
            weekStart: _Fun.locale.startsWith('zh') ? 1 : 0
        });
        const onChange: EventListener = () => {
            void _Valid.elementA(input);
            input.dispatchEvent(new Event('change', { bubbles: true }));
        };
        input.addEventListener('changeDate', onChange);
        this.listeners.set(input, onChange);
        this.instances.set(input, picker);
        // 處理未經 EditMany 刪除的欄位，避免日曆及事件殘留。
        if (!this.observer) {
            this.observer = new MutationObserver(() => {
                for (const [element, instance] of this.instances) {
                    if (!element.isConnected) {
                        this.dispose(element, instance);
                        this.instances.delete(element);
                    }
                }
                this.stopObserverIfEmpty();
            });
            this.observer.observe(document.body, { childList: true, subtree: true });
        }
        return picker;
    }

    /** 將目前使用的 Day.js 日期 token 轉成 vanillajs-datepicker token。 */
    private static format(): string {
        const tokens: Record<string, string> = { YYYY: 'yyyy', MMM: 'M', MM: 'mm', DD: 'dd', D: 'd', M: 'm' };
        return _BR.MmUiDateFmt.replace(/YYYY|MMM|MM|DD|D|M/g, token => tokens[token]);
    }

    /** 對應已由語系檔註冊的 vanillajs-datepicker locale。 */
    private static language(): string {
        return _Fun.locale === 'en-US' ? 'en' : _Fun.locale;
    }

    /** 移除專案 changeDate 監聽器與套件實例。 */
    private static dispose(input: HTMLInputElement, picker: import('vanillajs-datepicker').Datepicker): void {
        const listener = this.listeners.get(input);
        if (listener) input.removeEventListener('changeDate', listener);
        this.listeners.delete(input);
        picker.destroy();
    }

    /** 從目前日曆／清除按鈕找到同組 input。 */
    private static buttonInput(): HTMLInputElement | null {
        return _Fun.getMeElm().closest(this.BoxFilter)?.querySelector<HTMLInputElement>('input') || null;
    }

    /** 沒有日期欄位時停止觀察；之後初始化時再啟動。 */
    private static stopObserverIfEmpty(): void {
        if (!this.instances.size) {
            this.observer?.disconnect();
            this.observer = null;
        }
    }
}
window._iDate = _iDate;
