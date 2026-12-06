/** document 常用函數 */
class _Docu {
    /** 依完整 id 查詢範圍內的第一個元素。 */
    static getById(id: string): HtmlElmN {
        return document.querySelector('#' + id);
    }

    /** 查詢第一個符合 CSS selector 的元素 */
    static find(selector: string): HtmlElmN {
        return document.querySelector(selector) ?? null;
    }

    /** 查詢所有符合的元素；找不到時回傳空陣列。 */
    static findAll(selector: string): HtmlElm[] {
        return Array.from(document.querySelectorAll<HtmlElm>(selector));
    }

}
window._Docu = _Docu;
