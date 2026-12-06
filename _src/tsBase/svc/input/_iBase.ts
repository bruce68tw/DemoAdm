/** 欄位共用操作；容器使用 ParentNode，欄位使用單一 HTML 元素。 */
class _iBase {
    /** 僅表單控制項具有 value；不把一般 HTMLElement 強制視為輸入欄位。 */
    static input(obj: HtmlElm): InputElm | null {
        return obj instanceof HTMLInputElement || obj instanceof HTMLSelectElement ||
            obj instanceof HTMLTextAreaElement ? obj : null;
    }

    static get(fid: string, box: HtmlElm): string {
        return this.getO(_Obj.get(fid, box));
    }

    static getO(obj: HtmlElm): string {
        return this.input(obj)?.value ?? '';
    }

    static set(fid: string, value: string, box: HtmlElm): void {
        for (const obj of _Obj.getAll(fid, box)) this.setO(obj, value);
    }

    static setO(obj: HtmlElm, value: string): void {
        const input = this.input(obj);
        if (input) input.value = value ?? '';
    }

    static getBorder(obj: HtmlElm): HtmlElmN {
        return obj ?? null;
    }

    static setEdit(fid: string, status: boolean, box: HtmlElm): void {
        for (const obj of _Obj.getAll(fid, box)) this.setEditO(obj, status);
    }

    static setEditO(obj: HtmlElm, status: boolean): void {
        const input = this.input(obj);
        if (input instanceof HTMLSelectElement) input.disabled = !status;
        else if (input) input.readOnly = !status;
    }
}
window._iBase = _iBase;
