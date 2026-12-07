class _Pjax {
    private static _onBeforeReplace = (event: Event) => {
        const container = event.target as Element;
        _Chart.destroyWithin(container);
        _iDate.destroyWithin(container);
        _iHtml.destroyWithin(container);
        _Valid.destroyWithin(container);
    };
    /** 使用原生 MyPjax 載入功能畫面。 */
    static init(boxFt: string) {
        document.removeEventListener('mypjax:beforeReplace', _Pjax._onBeforeReplace);
        document.addEventListener('mypjax:beforeReplace', _Pjax._onBeforeReplace);
        MyPjax.init({
            container: boxFt,
            method: 'POST',
            beforeNavigate: ({ url, target }) => {
                // 上一頁／下一頁沒有點擊目標，改由 URL 尋找對應選單。
                const link = target?.closest<HTMLAnchorElement>('.x-leftmenu a[data-pjax]') ||
                    Array.from(document.querySelectorAll<HTMLAnchorElement>('.x-leftmenu a[data-pjax]'))
                        .find(item => item.href === url);
                if (!link) return;
                _Prog.storePathAndCode(
                    _Leftmenu.getMenuPath(link),
                    _Prog.urlToProgCode(url)
                );
            },
            transformResponse: (data) => {
                // 包含 HTTP 錯誤回應；沿用原本的業務錯誤訊息處理。
                const json = _Str.toJson(data);
                return json == null ? data : (_Ajax.resultToErrMsg(json) || data);
            }
        });
    }
}
window._Pjax = _Pjax;
