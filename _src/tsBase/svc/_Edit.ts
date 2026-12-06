/**
 * 做為 EditOne/EditMany 的延伸函數庫, 可以在這裡存取其 instance 變數!!
 * 許多函數在初始化執行, 所以無法放在CrudE.js
 * 主要called by CrudE.js, EditOne.js, EditMany.js, 但其它程式也可呼叫 !!
 * 內容為: 
 * 1.靜態 constant
 * 2.初始化函數
 * 3.原始資料快照與欄位異動比較
 * 4.判斷是否為新資料 & 處理
 */ 
class _Edit {

    //constant with underline
    static readonly Rows = '_rows';
    static readonly Childs = '_childs';      //注意: 同時用在json資料、EditOne/EditMany(表達下層物件)
    static readonly Deletes = '_deletes';

    static readonly DataFkeyFid = '_fkeyfid';  //data field for fkey fid, lowercase

    //server side fid for file input collection, must pre '_'
    //key-value of file serverFid vs row key
    static readonly FileJson = '_fileJson';

    //前後端欄位: isNew, new row flag
    //IsNew: '_IsNew',

    //edit form mode
    //ModeBase: 'Base',
    //ModeUR: 'UR',   //user role mode

    /**
     * setFidTypeVars + setFileVars -> initVars
     * 設定: fidTypes, fidTypeLen, fileFids, fileLen, hasFile
     * param edit {object} EditOne/EditMany object
     * param box {object} container
     * return void
     */
    static initVars(edit: OneMany, box: HtmlElm): void {
        const inputs = box.findAll<HtmlElm>(_Input.fidFilter());
        edit.fidTypes = inputs.flatMap(obj => [_Input.getFid(obj), _Input.getType(obj)]);
        edit.fidTypeLen = edit.fidTypes.length;
        edit.fidRadios = [...new Set(inputs.filter(obj => _Input.getType(obj) === 'radio').map(obj => _Input.getFid(obj)))];
        edit.fileFids = box.findAll<HtmlElm>('[data-type=file]').map(obj => _Input.getFid(obj));
        edit.fileLen = edit.fileFids.length;
        edit.hasFile = edit.fileLen > 0;
    }

    //#region get/set this/child json/rows
    /**
     * get rows of json 
     * @param {any} json
     * @returns
     */
    static jsonGetRows(json: Json): Json[] | null {
        return (json == null || json[_Edit.Rows] == null)
            ? null
            : json[_Edit.Rows];
    }

    static jsonGetRows0(json: Json): JsonN {
        const rows = _Edit.jsonGetRows(json);
        return (rows == null || rows.length == 0)
            ? null
            : rows[0];
    }

    //upJson get child json
    //_getChildJson -> getChildJson
    static getChildJson(upJson: Json, childIdx: number): JsonN {
        const childs = _Edit.Childs;
        return (upJson == null || upJson[childs] == null || upJson[childs].length <= childIdx)
            ? null
            : upJson[childs][childIdx];
    }

    //upJson get child rows
    static getChildRows(upJson: Json, childIdx: number): Json[] | null {
        const child = _Edit.getChildJson(upJson, childIdx);
        return _Edit.jsonGetRows(child);
    }

    static getChildRows0(upJson: Json, childIdx: number): JsonN {
        const rows = _Edit.getChildRows(upJson, childIdx);
        return (rows == null || rows.length == 0)
            ? null : rows[0];
    }

    /**
     * upJson set child rows
     * @param upJson {json}
     * @param childIdx {int}
     * @param rows {jsons}
     * @returns {json} child json
     */
    static setChildRows(upJson: Json, childIdx: number, rows: Json[]): Json {
        const fid = _Edit.Childs;
        if (upJson == null)
            upJson = {};
        if (upJson[fid] == null)
            upJson[fid] = [];
        if (upJson[fid].length <= childIdx)
            upJson[fid][childIdx] = {};

        const child = upJson[fid][childIdx];
        child[_Edit.Rows] = rows;
        return child;
    }
    //#endregion

    static isEditOne(edit: OneMany): boolean {
        return (edit instanceof EditOne);
    }

    /** 每個畫面列只定位一次原始列；明細以主鍵比對，不依賴目前畫面順序。 */
    static getOldRow(edit: OneMany, key: StrNum): JsonN {
        return edit instanceof EditOne ? edit.oldRow
            : _Json.filterRows(edit.oldRows, edit.kid, key)?.[0] ?? null;
    }

    /** 統一空值及寬鬆比較，日期／時間另以實際時間值比較。 */
    static sameValue(row: Json, oldRow: JsonN, fid: string, type: string): boolean {
        const value = _Json.getValue(row, fid);
        const old = _Json.getValue(oldRow, fid);
        if (value == old) return true;
        return (type === 'date' || type === 'dt') &&
            _Date.dtsToValue(value) === _Date.dtsToValue(old);
    }

    /** 複製新增時保留欄位值，遞迴重設主鍵與原始快照。 */
    static toNew(edit: OneMany): void {
        if (edit instanceof EditOne) edit.resetKey();
        else edit.rowsToNew();
        for (const child of edit._childs ?? []) _Edit.toNew(child);
    }

    /**
     * check a new row or not, parseInt(ABC123) will get int, cannot use it!!
     * param row {json}
     * param kid {string} key fid
     * return {bool}
     */
    static isNewRow(row: Json, kid: string): boolean {
        return _Edit.isNewKey(row[kid]);
    }

    /**
     * check a new JQuery object or not
     * param box {ParentNode} container
     * param key {string}
     * return {bool}
     */
    static isNewBox(box: HtmlElm, kid: string): boolean {
        return _Edit.isNewKey(_Input.get(kid, box));
    }

    /**
     * check is new key or not, key為空值或是小於0都視為new key
     * param key {string}
     * return {bool}
     */
    static isNewKey(key?: StrNum): boolean {
        if (key == null) return true;

        const num = Number(key);
        return (!isNaN(num) && num <= 0);   //0也是new key
    }

    /**
     * load row into 單筆UI
     * called by EditOne
     * @param edit {EditOne}
     * @param box {ParentNode}
     * @param row {json}
     */
    static loadRow(edit: EditOne, box: HtmlElm, row: Json): void {
        edit.oldRow = row == null ? null : structuredClone(row);
        // null 代表空欄位，須清除前一筆 UI 值；快照仍保留後端原始型別。
        _Form.loadRow(box, row && Object.fromEntries(
            Object.entries(row).map(([fid, value]) => [fid, value ?? ''])
        ));
    }

    /**
     * get one updated row for New/Updated
     * 只讀取有異動的欄位
     * @param edit {EditOne/EditMany}
     * @param box {object} form object
     * @returns json row
     */
    static getUpdRow(edit: OneMany, box: HtmlElm): JsonN {
        //case new return row
        const result: Json = {};
        let fid: string, ftype: string, value: any;
        const row = _Form.toRow(box);     //內容只包含需要儲存的欄位, PKey如何為唯讀可能不會寫入!!

        //無條件加入PKey欄位, 才能判斷是否新增
        row[edit.kid] = _Input.get(edit.kid, box);

        //case of New row
        if (_Edit.isNewRow(row, edit.kid)) {
            for (let j = 0; j < edit.fidTypes.length; j = j + 2) {
                fid = edit.fidTypes[j];
                ftype = edit.fidTypes[j + 1];
                value = row[fid];
                if (_Var.notEmpty(value)) {
                    if ((ftype === 'date' || ftype === 'dt') &&
                        _Date.dtsToValue(value) === _Date.dtsToValue(undefined))
                        continue;

                    result[fid] = value;
                }
            }
            return result;
        }

        /*
        var key = _Input.get(edit.kid, box);
        if (_Str.isEmpty(key))
            return row;
        */

        //case update: 讀取有異動的欄位
        let diff = false;
        const oldRow = _Edit.getOldRow(edit, row[edit.kid]);
        for (let j = 0; j < edit.fidTypes.length; j = j + 2) {
            //skip read only type
            fid = edit.fidTypes[j];
            ftype = edit.fidTypes[j + 1];
            //if (ftype === 'link' || ftype === 'read')
            //    continue;

            // 僅比較實際會送出的欄位，略過 xi-unsave 等已排除欄位。
            if (!Object.prototype.hasOwnProperty.call(row, fid)) continue;
            value = row[fid];
            if (!_Edit.sameValue(row, oldRow, fid, ftype)) {
                result[fid] = value;
                diff = true;
            }
        }
        if (!diff)
            return null;

        //無條件加入PKey, 後端才能判是否新增
        result[edit.kid] = _Input.get(edit.kid, box);
        return result;
    }

    /**
     * onclick viewFile
     * 雖然直接開啟(pdf,docx...)比較方便, 但是各瀏覽器行為不同, 最後只有圖檔直接開啟, 其他則下載
     * window.open(url, "_blank") 會出現小方塊, 故不採用
     * @param table {string} table name
     * @param fid {string}
     * @param elm {element} link element
     * @param key {string} row key
     */
    static async viewFileA(table: string, fid: string, elm: HtmlElm, key: string) {
        /*
        if (this.isNewKey(key)) {
            _Tool.msg(_BR.NewFileNotView);
        } else {
        */
        const data = {
            table: table,
            fid: fid,
            key: key,
            ext: _File.getFileExt(elm.innerText),
        };
        await _Ajax.getFileA('ViewFile', data, elm);

        /*
        //var url = _Str.format('ViewFile?table={0}&fid={1}&key={2}&ext={3}', table, fid, key, ext);
        if (_File.isImageExt(ext))
            _Tool.showImage(elm.innerHTML, url);
        else
            window.location = url;
        */
    }

    /**
     * getServerFid -> getFileSid
     * get server side variables name for file field
     * @param levelStr {string} 
     * @param fid {string} ui file id
     * @returns {string} format: Table_Fid
     */
    static getFileSid(levelStr: string, fid: string): string {
        return 't' + levelStr + '_' + fid;
    }


    /**
     * 增加隱藏欄位 _IsNew, 同時設為1
     * param obj {box} JQuery object
     */

    /**
     * 刪除隱藏欄位 _IsNew
     * param obj {box} JQuery object
     */
}
window._Edit = _Edit;
