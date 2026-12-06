//檔案欄位, 欄位值型態為 string(表示上傳檔名)
class _iFile extends _iBase {
    //#region overwrite start
    /**
     * get border object
     * param obj {object} input object
     */ 
    static getBorder(obj: HtmlElm): HtmlElmN {
        return obj?.previousElementSibling as HtmlElmN;
    }

    static setO(obj: HtmlElm, value: string): void {
        _iBase.setO(obj, value);
        const link = this._eloToLink(obj);
        if (link) link.textContent = value ?? '';
        if (obj) void _Valid.elementA(obj);
    }
    //#endregion

    /**
     * formData add file for upload, called by EditOne/EditMany.js
     * param data {formData}
     * param fid {string} file field id
     * param serverFid {string} server side variable name
     * param box {object} form/row object
     * return {boolean} has file or not
     */
    static dataAddFile(data: FormData, fid: string, serverFid: string, box: HtmlElm): boolean {
        const file = this.getUploadFile(this._eloToFile(_Obj.get(fid, box)));
        if (file) data.append(serverFid, file);
        return file != null;
    }

    //#region event start
    //onclick file button
    static onOpenFile(): void { this._eloToFile(_Fun.getMe())?.click(); }

    //file: input element
    static onChangeFile(): void {
        //case of empty file
        const fileElm = _Fun.getMe() as HTMLInputElement;
        const obj = _iFile._eloToObj(fileElm);
        const value = fileElm.value; //full path
        if (_Str.isEmpty(value)) {
            _iFile.setO(obj, '');
            return;
        }

        //check file ext
        let exts = (fileElm.dataAttr('exts') ?? '').toLowerCase();
        if (_Str.notEmpty(exts) && exts !== '*') {
            const ext = _File.getFileExt(value);
            exts = ',' + exts + ',';
            if (exts.indexOf(',' + ext + ',') < 0) {
                _Tool.msg(_BR.UploadFileNotMatch);
                fileElm.value = '';
                return;
            }
        }

        //check file size
        const max = Number(fileElm.dataAttr('max'));
        if (fileElm.files && fileElm.files[0] && fileElm.files[0].size > max * 1024 * 1024) {
            _Tool.msg(_Str.format(_BR.UploadFileNotBig, max));
            fileElm.value = '';
            return;
        }

        //case ok
        _iFile.setO(obj, _File.getFileName(value));
    }

    static onDeleteFile(): void {
        const btn = _Fun.getMe();
        _iFile.setO(_iFile._eloToObj(btn), '');
    }
    //#endregion

    //?? initial after load rows
    static zz_init(fid: string, path: string, form?: ParentNode): void {
        if (!form) return;
        for (const obj of _Obj.getAll(fid, form)) {
            const input = _iBase.input(obj);
            if (input) input.value = '';
        }
        //_iFile.setFun(fileObj, ''); //set fun to empty
        //_iFile.setPathByFile(fileObj, path);

    }

    //=== private function below ===
    /**
     * element/object(elo) to file box object(file input container)
     * param elm {element}
     * return {object} file box object
     */
    private static _eloToBox(elm: HtmlElm): HtmlElmN { return elm?.closest<HtmlElm>('.xi-box') ?? null; }

    //get file object
    private static _eloToFile(elm: HtmlElm): HtmlElmN { return this._boxGetFile(this._eloToBox(elm)); }

    //get input object
    private static _eloToObj(elm: HtmlElm): HtmlElmN { return this._boxGetInput(this._eloToBox(elm)); }

    //get link object
    private static _eloToLink(elm: HtmlElm): HtmlElmN { return this._boxGetLink(this._eloToBox(elm)); }

    /**
     * box get link object
     * param box {object} box object
     */
    private static _boxGetLink(box: HtmlElm): HtmlElmN {
        const links = box.findAll<HtmlElm>('a');
        return links[links.length - 1] ?? null;
    }

    private static _boxGetFile(box: HtmlElm): HtmlElmN { return box.find<HtmlElm>('input[type="file"]'); }

    //_boxGetObj -> _boxGetInput
    //box get input object
    private static _boxGetInput(box: HtmlElm): HtmlElmN { return box.find<HtmlElm>('[data-type=file]'); }

    //border get uploaded file, return null if empty
    static getUploadFile(fileObj: HtmlElm): File | null {
        return fileObj instanceof HTMLInputElement ? fileObj.files?.[0] ?? null : null;
    }
}
window._iFile = _iFile;
