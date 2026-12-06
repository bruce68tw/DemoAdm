//checkbox 欄位
class _iCheck extends _iBase {
    /**
     * Check0Id -> FidCheck0
     * default data-fid attribute value for multiple selection
     */
    static fidCheck0 = '_check0';

    /**
     * filter of checked
     */
    static ftChecked = 'input[type="checkbox"]:checked';

    /**
     * check0 field id, 初始代階段不可使用 _Input
     */
    static ftCheck0: string = "[data-fid='_check0']";

    /**
     * filter for get checked list objects, 初始代階段不可使用 _Input
     */
    static ftCheckeds: string = "[data-fid='_check0']:checked";

    /**
     * (override)get data-value, not checked status !!, return '0' if unchecked.
     */
    static getO(obj: HtmlElm): string {
        return obj instanceof HTMLInputElement && obj.checked ? obj.dataset.value ?? '' : '0';
    }

    /**
     * (override)set checked or not
     */
    static setO(obj: HtmlElm, value: StrNumB) {
        const status:boolean = !(value == null || value === '' || value == '0' || value == 'False' || value === false);
        if (obj instanceof HTMLInputElement) obj.checked = status;
    }

    /**
     * (override) set status by object(s)
     */
    static setEditO(obj: HtmlElm, status: boolean): void {
        if (obj instanceof HTMLInputElement) obj.disabled = !status;
    }

    /**
     * checked -> isChecked
     * get checked status by fid
     * return {bool}
     */
    static isChecked(fid: string, box: HtmlElm): boolean {
        return _iCheck.isCheckedO(_Obj.get(fid, box));
    }

    /**
     * checkedO -> isCheckedO
     * get checked status by object
     * return {bool}
     */
    static isCheckedO(obj: HtmlElm): boolean {
        return obj instanceof HTMLInputElement && obj.checked;
    }

    /**
     * getCheckeds -> getCheck0Values
     * get checked checkebox data-value string array
     * form {object} container
     * fid {string} (optional '_check0') data-fid value
     * return {string array} checked value list
     */
    static getCheck0Values(box: HtmlElm): string[] {
        return box.findAll<HtmlElm>(this.ftCheckeds).map(obj => obj.dataset.value ?? '');
    }

    /**
     * (不是處理_check0)讀取群組內多個checkbox的值(有勾選的欄位only)
     * box {object} container
     * preFid {string} fid前面字元
     * return {string[]} checked value list
     */
    static getCheckedValues(box: HtmlElm, preFid: string): string[] {
        return box.findAll<HtmlElm>('[data-fid]:checked')
            .filter(obj => obj.dataset.fid.startsWith(preFid)).map(obj => obj.dataset.value ?? '');
    }

    /**
     * 對象為 _check0 !!
     * get checked checkebox data-value string array
     * form {object} container
     * fid {string} (optional '_check0') data-fid value
     * return {string array}
     */ 
    static checkAll(form: ParentNode, status: boolean): void {
        for (const obj of _Obj.findAll(this.ftCheck0, form)) this.setO(obj, status);
    }
}
window._iCheck = _iCheck;
