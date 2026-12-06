//不繼承 _iBase
class _iLink {
    //value by fid
    static get(fid: string, box: ParentNode = document): string { return this.getO(_Obj.get(fid, box)); }
    
    //value by object
    static getO(obj: HtmlElm): string {
        return obj?.textContent ?? '';
    }

    static set(fid: string, value: string, box: ParentNode = document): void {
        for (const obj of _Obj.getAll(fid, box)) this.setO(obj, value);
    }
    
    static setO(obj: HtmlElm, value: string) {
        if (obj) obj.textContent = value ?? '';
    }
}
window._iLink = _iLink;
