//顏色欄位, 不繼承 iBase
//bootstrap-colorpicker 支援到 bootstrap4, 若要用此功能可改用其他元件
class _iColor {
    /*
    static init(): void {
        $('.x-color').colorpicker({
            //component: true,
            //onchange: function (me, color) {
            //    $(me).css('background-color', color.toHex());
            //},
        });
    }
    */

    static get(fid: string, box: HtmlElm): string { return this.getO(_Obj.get(fid, box)); }

    //value by filter
    static getF(filter: string, box: HtmlElm): string { return this.getO(box.find<HtmlElm>(filter)); }

    //value by object
    static getO(obj: HtmlElm): string {
        const icon = obj?.find('i');
        return icon ? this.rgbToHex(getComputedStyle(icon).backgroundColor) : '';
    }

    //convert jquery RGB color to hex(has #)
    //https://stackoverflow.com/questions/5999209/how-to-get-the-background-color-code-of-an-element
    static rgbToHex(rgb: string): string {
        const parts = rgb.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
        if (!parts) {
            return '';
        }

        const hexParts: string[] = [];
        for (let i = 1; i <= 3; ++i) {
            let part = parseInt(parts[i], 10).toString(16);
            if (part.length === 1) {
                part = '0' + part;
            }
            hexParts.push(part);
        }
        return '#' + hexParts.join('');
    }

    /*
    onChange: function(me) {
        $(me).css('background-color', me.color.toHex());
    },
    */

}
window._iColor = _iColor;