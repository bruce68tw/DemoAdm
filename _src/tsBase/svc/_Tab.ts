class _Tab {
    static moveLeft(obj: HtmlElm): void { obj?.previousElementSibling?.before(obj); }

    static moveRight(obj: HtmlElm): void { obj?.nextElementSibling?.after(obj); }
}
window._Tab = _Tab;