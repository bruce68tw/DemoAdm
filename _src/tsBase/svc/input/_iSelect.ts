//下拉式欄位, 欄位型態為 string
class _iSelect extends _iBase {

    //get label text
    static getLabelO(obj: HtmlElm): string {
        const label = obj?.closest('.x-input')?.previousElementSibling;
        if (!label?.matches('.x-label,.x-vlabel')) return '';
        const copy = label.cloneNode(true) as HtmlElm;
        copy.findAll('.x-required,.ico-info').forEach(elm => elm.remove());
        return copy.textContent.trim();
    }

    //#region override
    static getO(obj: HtmlElm): string { return obj instanceof HTMLSelectElement ? obj.selectedOptions[0]?.value ?? '' : ''; }

    static setO(obj: HtmlElm, value: string): HtmlElmN {
        if (!(obj instanceof HTMLSelectElement)) return null;
        obj.value = value ?? '';
        return obj.selectedOptions[0] ?? null;
    }

    static setEditO(obj: HtmlElm, status: boolean): void { if (obj instanceof HTMLSelectElement) obj.disabled = !status; }
    //#endregion

    //get selected index(base 0)
    static getIndex(fid: string, box: HtmlElm): number { return this.getIndexO(_Obj.get(fid, box)); }
    static getIndexO(obj: HtmlElm): number { return obj instanceof HTMLSelectElement ? obj.selectedIndex : -1; }

    //get options count
    static getCount(fid: string, box: HtmlElm): number { return this.getCountO(_Obj.get(fid, box)); }
    static getCountO(obj: HtmlElm): number { return obj instanceof HTMLSelectElement ? obj.options.length : 0; }

    //set by index(base 0)
    static setIndex(fid: string, idx: number, box: HtmlElm): void {
        for (const obj of _Obj.getAll(fid, box)) this.setIndexO(obj, idx);
    }
    static setIndexO(obj: HtmlElm, idx: number): void {
        if (!(obj instanceof HTMLSelectElement)) return;
        const option = obj.options[idx < 0 ? obj.options.length + idx : idx];
        if (option) option.selected = true;
    }

    //傳回選取的欄位的文字
    static getText(fid: string, box: HtmlElm): string { return this.getTextO(_Obj.get(fid, box)); }
    static getTextO(obj: HtmlElm): string {
        return obj instanceof HTMLSelectElement ? Array.from(obj.selectedOptions).map(option => option.textContent).join('') : '';
    }

    //傳回data屬性(name)值
    static getData(fid: string, name: string, box: HtmlElm): any { return this.getDataO(_Obj.get(fid, box), name); }
    static getDataO(obj: HtmlElm, name: string): any {
        // 保留既有 jQuery data 快取及型別解析語意。
        return obj instanceof HTMLSelectElement ? $(obj.selectedOptions[0]).data(name) : undefined;
    }

    //重新設定option內容
    //items: 來源array, 欄位為:Id,Str
    static setItems(fid: string, items: IdStrDto[], box: HtmlElm): void {
        for (const obj of _Obj.getAll(fid, box)) this.setItemsO(obj, items);
    }
    //by object
    static setItemsO(obj: HtmlElm, items?: IdStrDto[]): void {
        if (!(obj instanceof HTMLSelectElement)) return;
        obj.replaceChildren(...(items ?? []).map(item => new Option(item.Str, item.Id)));
    }

    //get all options
    //getIdStrExts -> getExts
    static getExts(fid: string, box: HtmlElm): IdStrExtDto[] {
        const obj = _Obj.get(fid, box);
        return obj instanceof HTMLSelectElement ? Array.from(obj.options).map(option => ({
            Id: option.value, Str: option.textContent, Ext: $(option).data('ext')
        })) : [];
    }

    //重新設定option內容, 欄位為:Id,Str,Ext
    //setItems2 -> setExts
    static setExts(fid: string, items: IdStrExtDto[], box: HtmlElm): void {
        const obj = _Obj.getById(fid, box ?? document);
        if (!(obj instanceof HTMLSelectElement)) return;
        obj.replaceChildren(...(items ?? []).map(item => {
            const option = new Option(item.Str, item.Id);
            option.dataset.ext = String(item.Ext ?? '');
            return option;
        }));
    }

    /**
     * 把多欄位值寫入json
     * @param json 要傳回的Json
     * @param fids 欄位名稱 array
     * @param box container
     * @returns
     */
    static valuesToJson(json: Json, fids: string[], box: HtmlElm): Json {
        for (let i = 0; i < fids.length; i++) {
            json[fids[i]] = this.get(fids[i], box);
        }
        return json;
    }

    /**
     * ie 不支援 option display:none !!, filter options by data-ext value
     * @param fid
     * @param value
     * @param rows 所有option 資料(Id,Text,Ext)
     * @param box
     * @param allItem
     * @param addEmptyStr
     */
    static filterByExt(fid: string, value: string, rows: IdStrExtDto[], box: HtmlElm,
        allItem = false, addEmptyStr?: string): void {
        const obj = _Obj.get(fid, box);
        if (!(obj instanceof HTMLSelectElement)) return;
        const options = rows.filter(row => (allItem && row.Ext === '') || row.Ext == value)
            .map(row => new Option(row.Str, row.Id));
        if (addEmptyStr !== '') options.unshift(new Option(addEmptyStr ?? '', ''));
        obj.replaceChildren(...options);
        if (options.length) obj.selectedIndex = 0;
    }

    /**
     * onChangeParent -> changeParent
     * 處理2個下拉欄位的連動, 例如:城市-鄉鎮, parent欄位改變時, child欄位的內容也改變
     * param parentFid {string} parent欄位Id
     * param childFid {string} child欄位Id
     * param childId {string} child欄位值, 如果空白表示不設定此欄位值(只更新來源)
     * param action {string} 後端action讀取來源, 固定傳入parentId
     * param isEdit {bool} true(編輯畫面), false(查詢畫面)
     */
    static changeParent(upFid: string, childFid: string, childId: string, action: string, isEdit: boolean) {
        const box = isEdit ? _me.divEdit : _me.divRead; 
        const thisId = this.get(upFid, box);
        _Ajax.getJsonsA(action, { parentId: thisId }, (rows) => {
            this.setItems(childFid, rows as IdStrExtDto[], box);
            if (_Str.notEmpty(childId)) {
                this.set(childFid, childId, box);
            }
        });
    }
}
window._iSelect = _iSelect;