/** 管理表單驗證實例，統一欄位驗證、錯誤顯示與換頁清理。 */
class _Valid {
    // 同一份表單共用實例，避免重複註冊驗證事件。
    private static instances = new Map<HTMLFormElement, MyValidator>();

    // 明細列可能有重複 name/id，使用流水號產生獨立的欄位識別。
    private static key = 0;

    // 預設英文訊息；locale/{語系}/validate.js 載入後覆寫。
    static messages: Record<string, string> = {
        invalid: 'Please correct this field.', required: 'This field is required.',
        email: 'Please enter a valid email address.', url: 'Please enter a valid URL.',
        number: 'Please enter a valid number.', digits: 'Please enter only digits.',
        minlength: 'Please enter at least {0} characters.', maxlength: 'Please enter no more than {0} characters.',
        min: 'Please enter a value greater than or equal to {0}.', max: 'Please enter a value less than or equal to {0}.',
        pattern: 'Please enter a valid value.', equalTo: 'Please enter the same value again.'
    };

    /** 產生 JustValidate 欄位使用的唯一識別。 */
    static nextKey(): string {
        return 'jv-' + ++this.key;
    }

    /**
     * 取得表單的驗證實例，尚未建立時才初始化。
     * @param form jQuery 表單物件或原生 form 元素。
     * @throws 傳入的物件不是 form 元素。
     */
    static init(form: JQuery | HTMLFormElement): MyValidator {
        const element = form instanceof HTMLFormElement ? form : form?.[0];
        if (!(element instanceof HTMLFormElement)) throw new Error('_Valid.init requires a form.');
        let validator = this.instances.get(element);
        if (!validator) {
            validator = new MyValidator(element);
            this.instances.set(element, validator);
        }
        return validator;
    }

    /**
     * 驗證單一欄位，例如日期或富文字內容變更後呼叫。
     * 所屬表單尚未初始化驗證時直接回傳 true，不自動建立實例。
     */
    static async elementA(element: Element): Promise<boolean> {
        const form = element.closest('form');
        const validator = form ? this.instances.get(form) : null;
        return validator ? validator.elementA(element) : true;
    }

    /** 清除表單的驗證訊息與狀態，不修改欄位值；沒有實例時略過。 */
    static reset(form: JQuery): void {
        if (form?.[0]) this.instances.get(form[0] as HTMLFormElement)?.reset();
    }

    /**
     * 顯示指定欄位的錯誤訊息，例如後端回傳的欄位錯誤。
     * @param fid 欄位識別，對應 data-fid、name 或 id。
     * @param msg 要顯示的錯誤訊息。
     * @param eformId 表單 id；省略時使用目前的 _me.eform0。
     * @param rowId 明細列的 Id 值；找到時將欄位搜尋範圍限於該列。
     */
    static showError(fid: string, msg: string, eformId?: string, rowId?: string): void {
        const form = eformId ? document.getElementById(eformId) : _me.eform0?.[0];
        if (!(form instanceof HTMLFormElement)) return;
        let scope: Element = form;
        if (rowId != null) {
            const key = Array.from(form.querySelectorAll<HTMLInputElement>('input[data-fid="Id"]'))
                .find(input => input.value === String(rowId));
            scope = key?.closest('tr, .xd-tr') || form;
        }
        this.init(form).showErrors({ [fid]: msg }, scope);
    }

    /** 銷毀容器內的表單驗證並移除紀錄，供 PJAX 替換頁面前清理。 */
    static destroyWithin(container: Element): void {
        for (const [form, validator] of this.instances) {
            if (container.contains(form)) {
                validator.destroy();
                this.instances.delete(form);
            }
        }
    }
}
window._Valid = _Valid;
