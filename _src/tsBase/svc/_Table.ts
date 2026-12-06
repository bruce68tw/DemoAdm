class _Table {
    /**
     * 讀取某個欄位值
     * 傳回字串陣列
     */
    static getFidValues(box: HtmlElm, trFilter: string, fid: string): string[] {
        return box.findAll<HtmlElm>(trFilter).map(obj => _Input.get(fid, obj));
    }

    /**
     * btn: fun button in tr
     */
    static rowMoveUp(): void {
        const row = _Fun.getMeElm()?.closest('tr');
        row?.previousElementSibling?.before(row);
    }

    static rowMoveDown(): void {
        const row = _Fun.getMeElm()?.closest('tr');
        row?.nextElementSibling?.after(row);
    }

    /**
     * get rows count
     * @param table table object
     * @param fid field id(name attribute)
     * @returns rows count
     */
    static getRowCount(table: ParentNode, fid: string): number {
        return _Obj.getAll(fid, table).length;
    }
}
window._Table = _Table;