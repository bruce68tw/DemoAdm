class _Fun {
    // #region constant (big camel) ===
    static readonly MmDateFmt = 'YYYY/MM/DD';
    static readonly MmDtFmt = 'YYYY/MM/DD HH:mm:ss';
    static readonly FidErrorMsg = '_ErrorMsg';
    static readonly PreBrError = 'B:';
    static readonly CssFlag = 'x-flag';
    static readonly HideRwd = 'x-hide-rwd';
    static readonly FidAiData = '_aiData';
    // #endregion

    // variables
    static pkeyFid = 'Id';
    static userId = '';
    static locale = 'zh-TW';
    static maxFileSize = 50971520;  //upload file limit(50M)
    static isRwd = false;   
    static pageRows = 10;   //must be 10,20(not 25),50,100
    static nowElm: HtmlElm;    //now dom event element
    private static readonly eventListeners = new WeakMap<HtmlElm, Map<string, EventListener>>();
    static lengthMenu = [10, 20, 50, 100];  //名稱配合 jquery datatables
    static jwtToken = '';   //for JWT, 登入後自行設定內容

    // mid variables
    //static data: Json = {};

    // datatables column define default values
    static dtColDef: Json = {
        className: 'x-center',
        targets: '_all',
        type: 'string',
        orderable: false,
        orderSequence: ['asc', 'desc'],
    };

    //for test
    static async onHelloA() {
        await _Ajax.getStrA('../Fun/Hello', null, function (msg: string) {
            alert(msg);
        });
    }

    /**
     * initial
     * param {string} locale
     * param {string} pjaxArea Filter
     */
    static init(locale: string) {
        //set jwt token
        _Fun.jwtToken = localStorage.getItem('_jwtToken') || '';
        localStorage.removeItem('_jwtToken');

        //initial
        _Fun.locale = locale;
        //_Pjax.init('.x-main-right');
        //await _Fun.setLocaleA(locale);
        _Date.setLocale(locale);


        //??可能是F5重整, 要新載入目前功能
        //_Prog.init();
    }

    /** 保留 ready 非同步執行特性，支援完整載入與 PJAX 插入的腳本。 */
    static ready(callback: () => void): void {
        const run = () => window.setTimeout(callback, 0);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
        else run();
    }

    static init2() {
        _Pjax.init('.x-main-right');
        _Leftmenu.init();
        _Tool.init();
        _Fun.setEvent();    //最後執行
    }

    static setEvent(): void {
        _Fun._setEvent2(document.body, 'click');
        _Fun._setEvent2(document.body, 'change');
    }

    //#region AI 自動開啟/執行 查詢畫面
    //args type 為 VoiceProgArgDto
    static getAiData() {
        return _aa[_Fun.FidAiData];
    }
    static setAiData(aiData: Json) {
        if (_Json.notEmpty(aiData))
            _aa[_Fun.FidAiData] = aiData;
    }
    static clearAiData() {
        _aa[_Fun.FidAiData] = null;
    }
    //檢查 ai data 欄位內容, 使用正向比對
    static checkAiFid(fid: string, value: string): boolean {
        var aiData = _aa[_Fun.FidAiData];
        return (aiData == null || aiData[fid] == null)
            ? false
            : (aiData[fid] === value);
    }
    //#endregion

    //改變語系時呼叫
    static async setLocaleA(locale: string) {
        await _Fun.loadScriptA(`/locale/${locale}.min.js`);
        _Fun.locale = locale;

        // Dayjs locale
        //dayjs.locale(code.toLowerCase());
        _Date.setLocale(locale);

        _iDate.refreshLocale();
    }

    //載入 & 執行 script
    //這裡不能省略 Promise<void>
    static async loadScriptA(url: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = url;
            script.onload = () => resolve();
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    /** 取得目前觸發委派處理函數的 HTML 元素。 */
    static getMe(): HtmlElm {
        return _Fun.nowElm;
    }

    static getMeValue(): string {
        return _Input.getO(_Fun.nowElm);
    }

    /**
     * 註冊事件, 避免使用inline script for CSRF
     * 使用全域變數 window
     * param {object} box 容器
     * param {string} eventName name(不含on)
     */
    private static _setEvent2(box: HtmlElm, eventName: 'click' | 'change'): void {
        const dataName = 'on' + eventName;
        const selector = `[data-${dataName}]`;
        let listeners = _Fun.eventListeners.get(box);
        if (!listeners) {
            listeners = new Map<string, EventListener>();
            _Fun.eventListeners.set(box, listeners);
        }
        const previous = listeners.get(eventName);
        if (previous) box.removeEventListener(eventName, previous);

        const listener: EventListener = event => {
            if (eventName === 'click' && event instanceof MouseEvent && event.button !== 0) return;
            const target = event.target;
            let elm = target instanceof Element
                ? target
                : target instanceof Node ? target.parentElement : null;
            if (!elm || !box.contains(elm)) return;

            // 先記錄冒泡路徑，處理函數移除節點時仍可執行外層事件。
            const matches: HtmlElm[] = [];
            while (elm && elm !== box) {
                if (elm instanceof HTMLElement && elm.matches(selector) &&
                    !(eventName === 'click' && elm.matches(':disabled'))) matches.push(elm);
                elm = elm.parentElement;
            }

            for (const me of matches) {
                // 功能連結由事件處理，避免 href="#" 觸發整頁導覽。
                if (eventName === 'click' && me.matches('a[href]')) event.preventDefault();
                _Fun.nowElm = me;
                const fnPath = me.dataAttr(dataName) ?? '';
                const argsStr = me.dataAttr('args') ?? '';
                const args = argsStr ? argsStr.split(',') : [];
                const parts = fnPath.split('.');
                const fnName = parts.pop()!;
                let obj: any = window;
                for (const part of parts) obj = obj?.[part];
                const fn = obj?.[fnName];

                if (typeof fn === 'function') fn.apply(obj, args);
                else console.warn(`Function ${fnPath} not found`);
                if (event.cancelBubble) break;
            }
        };
        listeners.set(eventName, listener);
        box.addEventListener(eventName, listener);
    }

    //block ui
    static block(): void {
        if (_Tool.xWork) _Obj.show(_Tool.xWork);
    }

    //unblock ui
    static unBlock(): void {
        if (_Tool.xWork) _Obj.hide(_Tool.xWork);
    }
}
window._Fun = _Fun;
