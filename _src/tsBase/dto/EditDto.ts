class EditDto {
    edits: OneMany[];
    divEdit: HtmlElmN;
    updName?: string;

    /**
     * initial jquery datatables, 參數參考前面的建構子
     * @param edits {array} OneMany array, 不可空白
     * @param divEdit {HtmlElmN} 編輯容器
     * @param updName {string} update name, default by system
     */
    constructor(edits: OneMany[], divEdit: HtmlElmN, updName?: string) {
        this.edits = edits;
        this.divEdit = divEdit; //default _me.divEdit
        this.updName = updName; //default by system
    }
}
window.EditDto = EditDto;