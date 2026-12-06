class _iText extends _iBase {
    static mask(box: HtmlElm = document): void {
        for (const obj of _Obj.findAll('[data-mask]:not([data-mask=""])', box))
            ($(obj) as any).mask(obj.dataset.mask);
    }
}
window._iText = _iText;
