//操作DOM元素
class _Dom {

    //傳回字串, 不會自動轉型
    static getData(elm: HtmlElm, fid: string): string | null {
        return elm.getAttribute("data-" + fid);
    }

    static setData(elm: HtmlElm, fid: string, value: string): void {
        elm.setAttribute("data-" + fid, value);
    }
}
window._Dom = _Dom;
