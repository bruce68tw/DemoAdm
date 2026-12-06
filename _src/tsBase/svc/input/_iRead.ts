//唯讀文字欄位, 不繼承 _iBase, 欄位型態為 string
class _iRead {
    //value by fid
    static get(fid: string, box: HtmlElm): string { return this.getO(_Obj.get(fid, box)); }

    //value by filter
    static getF(filter: string, box: HtmlElm): string { return this.getO(box.find<HtmlElm>(filter)); }

    //value by object
    static getO(obj: HtmlElm): string {
        return obj?.textContent ?? '';
    }

    static set(fid: string, value: string, box: HtmlElm): void {
        for (const obj of _Obj.getAll(fid, box)) this.setO(obj, value);
    }

    static setF(filter: string, value: string, box: HtmlElm): void {
        for (const obj of box.findAll<HtmlElm>(filter)) this.setO(obj, value);
    }

    static setO(obj: HtmlElm, value: string) {
        if (obj) obj.textContent = value ?? '';
        //obj.text(value);    //for XiRead
    }
}
window._iRead = _iRead;