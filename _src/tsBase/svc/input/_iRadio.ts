/** Radio 以 name 定位群組，O 函數接受群組中的單一元素。 */
class _iRadio extends _iBase {
    static get(fid: string, box: ParentNode = document): string {
        return this.getObj(fid, box)?.dataset.value ?? '';
    }

    static getO(obj: HtmlElm, box: ParentNode = document): string {
        return obj ? this.get(_Obj.getName(obj), box) : '';
    }

    static getObj(fid: string, box: ParentNode = document): HtmlElmN {
        return this.group(fid, box).find(obj => obj.checked) ?? null;
    }

    /** name 可能包含明細索引，直接比對屬性以避免 selector 跳脫問題。 */
    private static group(name: string, box: ParentNode): HTMLInputElement[] {
        return _Obj.findAll('input[type="radio"]', box).map(obj => obj as HTMLInputElement)
            .filter(obj => obj.name === name);
    }

    static set(fid: string, value: string, box: ParentNode = document): void {
        for (const obj of this.group(fid, box)) obj.checked = obj.dataset.value == value;
    }

    static setO(obj: HtmlElm, value: string, box: ParentNode = document): void {
        if (obj) this.set(_Obj.getName(obj), value, box);
    }

    static reset(fid: string, box: ParentNode = document): void {
        for (const obj of this.group(fid, box)) obj.checked = false;
    }

    static setEdit(fid: string, status: boolean, box: ParentNode = document): void {
        for (const obj of _Obj.getAll(fid, box)) this.setEditO(obj, status);
    }

    static setEditO(obj: HtmlElm, status: boolean): void {
        if (obj instanceof HTMLInputElement) obj.disabled = !status;
    }

    //for modal單選畫面
    //傳回checked一筆資料, 讀取tr全部data欄位
    static getCheck0Tr(form: ParentNode): HtmlElmN {
        return _Obj.find(_iCheck.ftCheckeds, form)?.closest<HtmlElm>('tr') ?? null;
    }

    /** * ?? for 多筆資料only(data-id)
     * 產生 checkbox html 內容, 與後端 XiCheckHelper 一致
     * @param {string} fid (optional)id/data-id 
     * @param {string} label (optional)show label 
     * @param {bool} checked default false, 是否勾選
     * @param {string} value (optional) 如果null則為1
     * @param {bool} editable default true, 是否可編輯
     * @param {string} extClass (optional) extClass
     * @param {string} extProp (optional) extProp
     * @return {string} html string.
    */
    static render(fid: string, label?: string, checked?: boolean, value?: string, editable?: boolean, extClass?: string, extProp?: string): string {
        const html = "" +
            "<label class='xi-check {0}'>" +
            "   <input type='radio'{1}>{2}" +
            "   <span class='xi-rspan'></span>" +
            "</label>";

        //adjust
        label = label || '';
        extClass = extClass || '';
        extProp = extProp || '';
        let valStr = value || '';
        if (label == '')
            label = '&nbsp;';
        if (_Str.isEmpty(valStr as string))
            valStr = '1';

        //attr
        extProp += " data-id='" + fid + "' name='" + fid + "'" + 
            " value='" + valStr + "'";
        if (checked)
            extProp += ' checked';
        if (editable !== undefined && !editable)
            extProp += ' disabled'; //disabled='disabled'

        return _Str.format(html, extClass, extProp, label);
    }
}
window._iRadio = _iRadio;
