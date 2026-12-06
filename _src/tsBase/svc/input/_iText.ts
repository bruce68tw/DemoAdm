class _iText extends _iBase {
    /** 套用 data-mask；包含容器本身為 input 的情況。 */
    static mask(box: ParentNode = document): void {
        const inputs = _Obj.findAll('input[data-mask]:not([data-mask=""])', box);
        if (box instanceof HTMLInputElement && box.dataset.mask) inputs.unshift(box);
        for (const input of inputs) {
            if (input instanceof HTMLInputElement) input.mask(input.dataAttr('mask') ?? '');
        }
    }
}
window._iText = _iText;
