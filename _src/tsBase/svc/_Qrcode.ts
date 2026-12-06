//todo
declare const QRCode: any;

//https://github.com/davidshimjs/qrcodejs
class _Qrcode {

    static set(id: string, box: HtmlElm, url: string, width?: number): any {
        return this.setO(_Obj.getById(id, box), url, width);
    }

    static setO(obj: HtmlElm, url: string, width = 128): any {
        if (!obj) return null;
        return new QRCode(obj, { text: url, width, height: width,
            colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
    }
}
window._Qrcode = _Qrcode;