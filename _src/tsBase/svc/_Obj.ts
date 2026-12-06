/** 原生 HTML 元素工具；getData 暫保留既有 jQuery 快取讀取方式。 */
class _Obj {
    /** 查詢範圍內第一個符合 CSS selector 的元素，不包含 box 本身。 */
    static find(selector: string, box: ParentNode = document): HtmlElmN {
        return box instanceof HTMLElement
            ? box.find<HtmlElm>(selector)
            : box.querySelector<HtmlElm>(selector);
    }

    /** 查詢所有符合的元素；找不到時回傳空陣列。 */
    static findAll(selector: string, box: ParentNode = document): HtmlElm[] {
        return box instanceof HTMLElement
            ? box.findAll<HtmlElm>(selector)
            : Array.from(box.querySelectorAll<HtmlElm>(selector));
    }

    /** 依 data-fid 取得第一個欄位；fid 限英數字。 */
    static get(fid: string, box: ParentNode = document): HtmlElmN {
        return this.find(`[data-fid="${fid}"]`, box);
    }

    /** 依 data-fid 取得所有欄位；fid 限英數字，供 radio 群組或重複欄位使用。 */
    static getAll(fid: string, box: ParentNode = document): HtmlElm[] {
        return this.findAll(`[data-fid="${fid}"]`, box);
    }

    /** 依完整 id 查詢範圍內的第一個元素。 */
    static getById(id: string, box: ParentNode = document): HtmlElmN {
        return this.find('#' + id, box);
    }

    // 暫停使用：原方法並非前綴查詢，語意確認後再決定是否恢復。
    // static getByPreFid(id: string, box: HtmlElm): HtmlElmN {
    //     return this.getById(id, box);
    // }

    /** 設定單一表單控制項的停用狀態；集合請由呼叫端迭代。 */
    static setEdit(obj: HtmlElmN, status: boolean): void {
        if (obj?.matches('button,input,select,textarea,fieldset,optgroup,option')) {
            obj.toggleAttribute('disabled', !status);
        }
    }

    /** 取得元素 id；元素不存在時回傳空字串。 */
    static getId(obj: HtmlElm): string {
        return obj.id ?? '';
    }

    /** 取得元素 name；沒有該屬性時回傳空字串。 */
    static getName(obj: HtmlElm): string {
        return obj.getAttribute('name') ?? '';
    }

    /** 依版面尺寸判斷可見性，保留原本 jQuery :visible 的判斷方式。 */
    static isShow(obj: HtmlElm): boolean {
        return !!obj && !!(obj.offsetWidth || obj.offsetHeight || obj.getClientRects().length);
    }

    /** 判斷單一元素是否不存在；集合改由呼叫端檢查 length。 */
    static isEmpty(obj: HtmlElmN): boolean {
        return obj == null;
    }

    /** 判斷單一元素是否存在。 */
    static notEmpty(obj: HtmlElmN): boolean {
        return obj != null;
    }

    /** 判斷元素是否具有指定屬性。 */
    static hasAttr(obj: HtmlElm, attr: string): boolean {
        return obj.hasAttribute(attr) ?? false;
    }

    /** 移除 d-none，避免寫入 inline style。 */
    static show(obj: HtmlElm): void {
        obj.classList.remove('d-none');
    }

    /** 加上 d-none；集合請由呼叫端迭代。 */
    static hide(obj: HtmlElm): void {
        obj.classList.add('d-none');
    }

    /** 依專案布林轉換規則切換顯示狀態。 */
    static showByStatus(obj: HtmlElm, status: any): void {
        if (_Var.toBool(status)) this.show(obj);
        else this.hide(obj);
    }

    //??
    // 如果 data- 屬性不存在會傳回 ''；依要求暫不修改此實作。
    static getData(obj: HtmlElm, fid: string): string {
        //return obj.attr('data-' + fid) || '';
        return String($(obj).data(fid) ?? '');
    }

    //??
    /**
     * 接受原生元素，但暫時仍寫入與 getData 相同的 jQuery 快取。
     * 待 getData 語意討論後再一併遷移，避免編輯舊值讀寫不一致。
     */
    static setData(obj: HtmlElmN, fid: string, value: string): void {
        if (obj) $(obj).data(fid, value);
    }

    /** 取得小寫 tagName；元素不存在時回傳空字串。 */
    static tagName(obj: HtmlElm): string {
        return obj.tagName.toLowerCase() ?? '';
    }

    /** 替換 CSS class；支援空白分隔的多個 class。 */
    static renameCss(obj: HtmlElm, oldCss: string, newCss: string): void {
        //if (!obj) return;
        const oldNames = oldCss.split(/\s+/).filter(Boolean);
        const newNames = newCss.split(/\s+/).filter(Boolean);
        obj.classList.remove(...oldNames);
        obj.classList.add(...newNames);
    }
}
window._Obj = _Obj;
