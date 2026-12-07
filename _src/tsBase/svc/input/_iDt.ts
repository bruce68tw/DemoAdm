//datetime���, ���ȫ��A�� string
class _iDt extends _iBase {
    //constant
    //BoxFilter: '.date',

    //=== get/set start ===
    static getO(obj: HtmlElm): string {
        const date = _iDate.getO(this._boxGetDate(obj));
        return date ? date + ' ' + _iSelect.getO(this._boxGetHour(obj)) + ':' + _iSelect.getO(this._boxGetMin(obj)) : '';
    }

    /**
     * set input value
     * param obj {object} datetime box object
     * param value {string} _Fun.MmDtFmt
     */
    static setO(obj: HtmlElm, value?: string): void {
        const dt = value ? _Date.getObj(value) : null;
        const hour = dt?.isValid() ? dt.hour() : 0;
        const min = dt?.isValid() ? dt.minute() : 0;
        _iDate.setO(this._boxGetDate(obj), value ?? '');
        _iSelect.setO(this._boxGetHour(obj), String(hour));
        _iSelect.setO(this._boxGetMin(obj), String(min));
    }

    static setEditO(obj: HtmlElm, status: boolean): void {
        _iDate.setEditO(this._boxGetDate(obj), status);
        _iSelect.setEditO(this._boxGetHour(obj), status);
        _iSelect.setEditO(this._boxGetMin(obj), status);
    }

    //=== private function below ===
    /**
     * get date input object(not date box)
     * param box {object} datetime box
     * return {object}
     */
    private static _boxGetDate(box: HtmlElm): HtmlElmN { return box.find<HtmlElm>('input'); }

    /**
     * get hour object
     * param box {object} datetime box
     * return {object}
     */
    private static _boxGetHour(box: HtmlElm): HtmlElmN { return box.find<HtmlElm>('select'); }

    /**
     * get minute object
     * param box {object} datetime box
     * return {object}
     */
    private static _boxGetMin(box: HtmlElm): HtmlElmN {
        const selects = box.findAll<HtmlElm>('select');
        return selects[selects.length - 1] ?? null;
    }
}
window._iDt = _iDt;
