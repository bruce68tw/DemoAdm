// DOM 操作工具；既有 jQuery 方法保留，供呼叫端逐步遷移。
class _Obj {
    /**
     * 取得範圍內第一個符合 CSS selector 的 HTML 元素，找不到時回傳 null。
     * @param selector 原生 CSS selector，不支援 jQuery 專用選擇器。
     * @param box 查詢範圍，預設為 document；不包含範圍元素本身。
     * @typeParam T 預設 HTMLElement；可指定 HTMLInputElement 等具體型別。
     * 泛型僅供型別檢查，不會在執行時驗證元素種類。
     */
    static find<T extends HTMLElement = HTMLElement>(
        selector: string,
        box: ParentNode = document
    ): T | null {
        return box.querySelector<T>(selector);
    }

    /* ??
    static toAny(obj: JQuery): any {
        return obj as any;
    }
    */

    static setEdit(obj: JQuery, status: boolean) {
        obj.prop('disabled', !status);
    }

    /**
     * get object by name for input field
     */
    static get(fid: string, box: JQuery): JQuery {
        return _Obj.getByFt(_Input.fidFilter(fid), box);
    }

    /**
     * getF -> getByFt
     * get object by filter string
     * 傳回JQuery物件, 裡面包含多個 element, 
     */
    static getByFt(ft: string, box: JQuery): JQuery {
        const obj = box.find(ft);
        if (obj.length === 0) {
            return null;
        } else {
            return obj;
        }
    }

    /**
     * get object by id (#id), like for button
     */
    static getById(id: string, box: JQuery): JQuery {
        return _Obj.getByFt('#' + id, box);
    }

    //??
    static getByPreFid(id: string, box: JQuery): JQuery {
        return _Obj.getByFt('#' + id, box);
    }

    /**
     * get id of object
     */
    static getId(obj: JQuery): string {
        return (obj && obj.length > 0) ? (obj.attr('id') || '') : '';
    }

    /**
     * get name of object
     */
    static getName(obj: JQuery): string {
        return (obj && obj.length > 0) ? (obj.attr('name') || '') : '';
    }

    /**
     * check object is visible or not
     */
    static isShow(obj: JQuery): boolean {
        return obj.is(':visible');
    }

    /**
     * check object existed or not
     */
    static isEmpty(obj: JQuery): boolean {
        return (obj == null || obj.length === 0);
    }

    /**
     * isExist -> notEmpty
     * check object existed or not
     */
    static notEmpty(obj: JQuery): boolean {
        return !_Obj.isEmpty(obj);
    }

    /**
     * check object has attribute or not
     * return boolean
     */
    static hasAttr(obj: JQuery, attr: string): boolean {
        return (obj.attr(attr) != null);
    }

    //如果使用show()/hide()會動態寫入 inline style, 造成CSRF !!
    static show(obj: JQuery) {
        obj.removeClass('d-none');
    }

    static hide(obj: JQuery) {
        obj.addClass('d-none');
    }

    //status可能傳入文字!!
    static showByStatus(obj: JQuery, status: any) {
        if (_Var.toBool(status)) {
            _Obj.show(obj);
        } else {
            _Obj.hide(obj);
        }
    }

    //如果data-屬性不存在會傳回''
    static getData(obj: JQuery, fid: string): string {
        //return obj.attr('data-' + fid) || '';
        return String(obj.data(fid) ?? '');
    }

    /**
     * jquery data() 只寫入 jquery 暫存, 不寫入 DOM !!
     * param {object} obj
     * param {string} fid
     * param {string} value
     */
    static setData(obj: JQuery, fid: string, value: string) {
        //obj.attr('data-' + fid, value);
        obj.data(fid, value);
    }

    //傳回小寫tagName
    static tagName(obj: JQuery): string {
        return obj[0].tagName.toLowerCase();
    }

    //rename css class
    static renameCss(obj: JQuery, oldCss: string, newCss: string) {
        obj.removeClass(oldCss).addClass(newCss);
    }
}
window._Obj = _Obj;
