//UI表
class _Form {
    //讀取畫面輸入欄位的 Fid(Id), Label(Str), Type(Ext)
    static getInputInfos(form: ParentNode): IdStrExtDto[] {
        const infos: IdStrExtDto[] = [];
        for (const input of _Obj.findAll('.x-input', form)) {
            const label = input.previousElementSibling;
            const copy = label?.matches('.x-label') ? label.cloneNode(true) as HtmlElm : null;
            copy?.findAll('.x-required,.ico-info').forEach(obj => obj.remove());
            const text = copy?.textContent.trim() ?? '';
            for (const obj of input.findAll<HtmlElm>('[data-fid]')) {
                if (obj.dataset.fid) infos.push({ Id: obj.dataset.fid, Str: text, Ext: obj.dataset.type });
            }
        }
        return infos;
    }

    /**
     * get input values, 排除不儲存的欄位, 可用在多筆的單行
     * param form {object} input form
     * return {json}
     */ 
    static toRow(form: ParentNode): Json {
        const row: Json = {};
        for (const obj of _Obj.findAll('[data-fid]:not(.xi-unsave)', form)) {
            row[_Input.getFid(obj)] = _Input.getO(obj, form);
        }
        return row;
    }

    static toRowStr(form: ParentNode): string { return JSON.stringify(this.toRow(form)); }

    /**
     * load json row into form UI (container object)
     * param form {object} form or box object
     * param json {json}
     */
    static loadRow(form: ParentNode, row: Json): void {
        for (const fid of Object.keys(row ?? {})) _Input.set(fid, row[fid], form);
    }

    /**
     * reset all inputs with name attribute
     * param form {object}
     * param init {bool} 是否填入初始值, default false
     */
    static reset(form: ParentNode, init?: boolean): void {
        _Valid.reset(form);
        for (const obj of _Obj.findAll(_Input.fidFilter(), form))
            _Input.setO(obj, init ? $(obj).data('init') : '', form);
    }

    /**
     * check has file input or not
     */ 
    static hasFile(form: ParentNode): boolean { return !!_Obj.find('input[type="file"]', form); }

    /**
     * set form inputs edit status
     * param form {object} jquery form/box
     * param status {bool} edit status
     */
    static setEdit(form: ParentNode, status: boolean): void {
        for (const obj of _Obj.findAll('input,textarea,select', form)) {
            if (obj.matches('input[type="checkbox"],input[type="radio"]')) _iCheck.setEditO(obj, status);
            else if (obj.matches('.date input')) _iDate.setEditO(obj, status);
            else _iBase.setEditO(obj, status);
        }
        for (const obj of _Obj.findAll('button', form)) _Obj.setEdit(obj, status);
        _iHtml.setEdits(form, '', status);
    }

    /**
     * hide(first) & show div with effect
     * param hides {array} object array to hide
     * param shows {array} object array to show
     */
    static hideShow(hides?: HtmlElmN[], shows?: HtmlElmN[]): void {
        for (const form of hides ?? []) $(form).fadeOut(500, () => _Obj.hide(form));
        for (const form of shows ?? []) $(form).fadeIn(500, () => _Obj.show(form));
    }
}
window._Form = _Form;