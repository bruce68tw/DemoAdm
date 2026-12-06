class _Tool {
    // constant
    // msg text
    static readonly FtMsgText: string = '.xd-msg';

    // variables for ansA
    static ansStatus: boolean = false;
    static fnResolve: ((value: boolean) => void) | null = null;

    //是否錄音中
    //static recording: boolean = false;

    static xMsg: HtmlElmN;
    //static xAns: JQuery;
    static xAnsA: HtmlElmN;
    static xAlert: HtmlElmN;
    static xArea: HtmlElmN;
    static xImage: HtmlElmN;
    static xWork: HtmlElmN;
    static xVoice: ModalVoice;
    //static btnVoiceRec: JQuery;

    private static _fnOnMsgClose: (() => void) | null | undefined = null;
    //private static _fnOnAnsYes: (() => void) | null | undefined = null;
    //private static _fnOnAnsNo: (() => void) | null | undefined = null;
    private static _fnOnAreaYes: ((value: string) => void) | null | undefined = null;
    private static _alertAnimation: Animation | null = null;
    private static _alertTimer: number | undefined;

    static init(): void {
        // alert
        _Tool.xMsg = _Docu.getById('xMsg');      // 使用id
        //_Tool.xAns = $('#xAns');      // 使用id
        _Tool.xAnsA = _Docu.getById('xAnsA');    // 使用id, 非同步
        _Tool.xAlert = _Docu.find('.x-alert');
        _Tool.xArea = _Docu.find('.x-area');
        _Tool.xImage = _Docu.find('.x-image');
        _Tool.xWork = _Docu.find('.x-work');
        _Tool.xVoice = new ModalVoice();
    }

    /** 共用導覽列的語音視窗入口，錄音生命週期交由 Voice 管理。 */
    static showVoice(actionUrl:string): void {
        _Tool.xVoice.showVoice(actionUrl);
    }

    /**
     * show message box
     * @param msg html or string
     * @param fnClose callback function
     */
    static msg(msg: string, fnClose?: () => void): void {
        const box = _Tool.xMsg;
        box?.findAll<HtmlElm>(_Tool.FtMsgText).forEach(obj => obj.html(msg));
        _Modal.show(box);

        // set callback
        _Tool._fnOnMsgClose = fnClose;
    }

    /**
     * show confirmation 
     * @param msg
     * @param fnYes
     * @param fnNo
     */
    /*
    static ans(msg: string, fnYes?: () => void, fnNo?: () => void): void {
        const box = _Tool.xAns;
        box.find(_Tool.FtMsgText).html(msg);
        _Modal.show(box);

        // set callback
        _Tool._fnOnAnsYes = fnYes;
        _Tool._fnOnAnsNo = (fnNo == null) ? null : fnNo;
    }
    */

    /**
     * 非同步方式, 比callback function(promise)方便
     * show confirmation 
     * @param msg
     * @return yes/no
     */
    static async ansA(msg: string): Promise<boolean> {
        const box = _Tool.xAnsA;
        box?.findAll<HtmlElm>(_Tool.FtMsgText).forEach(obj => obj.html(msg));
        _Modal.show(box);

        // set callback
        //_Tool._fnOnAnsYes = null;
        //_Tool._fnOnAnsNo = null;

        return new Promise<boolean>((resolve) => {
            // reset flag, 防止重複 resolve
            _Tool.ansStatus = false;
            _Tool.fnResolve = resolve;
        });
    }

    static onAnsYes(): void {
        if (_Tool.ansStatus) return;

        _Tool.ansStatus = true;
        _Modal.hide(_Tool.xAnsA);
        _Tool.fnResolve?.(true);
        _Tool.fnResolve = undefined;
    }

    /*
    // called by ansA yes/no onclick event
    static onAnsA(value: StrNum): void {
        if (_Tool.ansStatus) return;

        _Tool.ansStatus = true;
        _Modal.hide(_Tool.xAnsA);
        if (_Tool.fnResolve) {
            _Tool.fnResolve(value == 1);
        }
    }
    */

    /**
     * show alert(auto close), use bootstrap alert
     * @param msg
     * @param color default blue, R(red)
     */
    static alert(msg: string, color?: string): void {
        const box = _Tool.xAlert;
        window.clearTimeout(_Tool._alertTimer);
        box?.findAll<HtmlElm>(_Tool.FtMsgText).forEach(obj => obj.textContent = msg);
        _Tool._fadeAlert(true, () => {
            _Tool._alertTimer = window.setTimeout(() => _Tool.onAlertClose(), 5000);
        });
    }

    // ??show waiting
    static showWait(): void {
        if (_Tool.xAlert) _Obj.show(_Tool.xAlert);
    }

    // ??
    static hideWait(): void {
        if (_Tool.xAlert) _Obj.hide(_Tool.xAlert);
    }

    /**
     * show textarea editor
     * @param title modal title
     * @param value textarea value
     * @param isEdit true:edit, false:readonly
     * @param fnOk function of onOk
     */
    static showArea(title: string, value: string, isEdit: boolean, fnOk?: (val: string) => void): void {
        // set title
        const box = _Tool.xArea;
        if (!box) return;
        box.findAll<HtmlElm>('.modal-title').forEach(obj => obj.textContent = title);

        // get value & yes button status
        box.findAll('textarea').forEach(obj => {
            obj.value = value;
            _iTextarea.setEditO(obj, isEdit);
        });
        box.findAll<HtmlElm>('.xd-yes').forEach(obj => _Btn.setEdit(obj, isEdit));

        // set callback function
        _Tool._fnOnAreaYes = isEdit ? fnOk : null;

        // show modal
        _Modal.show(box);
    }

    static onAreaYes(): void {
        const box = _Tool.xArea;
        if (box && _Tool._fnOnAreaYes) {
            const callback = _Tool._fnOnAreaYes;
            _Tool._fnOnAreaYes = null;
            _Modal.hide(box);
            callback(box.find('textarea')?.value ?? '');
        }
    }

    /**
     * show image modal
     * @param fileName image file name without path
     * @param imageSrc image src
     */ 
    static showImage(fileName: string, imageSrc: string): void {
        const box = _Tool.xImage;
        if (!box) return;
        box.findAll('img').forEach(obj => obj.src = imageSrc);
        box.findAll('label').forEach(obj => obj.textContent = fileName);
        _Modal.show(box);
    }

    /**
     * onclick alert close button
     */
    static onAlertClose(): void {
        window.clearTimeout(_Tool._alertTimer);
        _Tool._alertTimer = undefined;
        _Tool._fadeAlert(false);
    }

    /** 新提示會取代前一次動畫，避免舊的計時器關閉新提示。 */
    private static _fadeAlert(show: boolean, onFinish?: () => void): void {
        const box = _Tool.xAlert;
        if (!box) return;
        const hidden = getComputedStyle(box).display === 'none';
        const opacity = hidden ? 0 : Number(getComputedStyle(box).opacity);
        _Tool._alertAnimation?.cancel();
        if (show) {
            _Obj.show(box);
            box.style.removeProperty('display');
            if (getComputedStyle(box).display === 'none') box.style.display = 'block';
        }
        const animation = box.animate([{ opacity }, { opacity: show ? 1 : 0 }], { duration: 500 });
        _Tool._alertAnimation = animation;
        animation.onfinish = () => {
            if (_Tool._alertAnimation !== animation) return;
            _Tool._alertAnimation = null;
            if (!show) _Obj.hide(box);
            animation.cancel();
            onFinish?.();
        };
    }

    /**
     * triggered when user click confirmation yes button
     * called by XgAnsHelper
     */
    /*
    static onAnsNo(): void {
        if (_Tool._fnOnAnsNo) {
            _Tool._fnOnAnsNo();
        }
        _Modal.hide(_Tool.xAns);
    }
    */

    static onMsgClose(): void {
        if (_Tool._fnOnMsgClose) {
            _Tool._fnOnMsgClose();
        }
        _Modal.hide(_Tool.xMsg);
    }
}
window._Tool = _Tool;
