//操作DOM元素
class _Dom {
    private static readonly _animations = new WeakMap<HtmlElm, {
        animation: Animation; show: boolean; cleanup: () => void;
    }>();

    /** 顯示元素，兼容 d-none 與舊有的 inline display:none。 */
    private static _show(elm: HtmlElm): void {
        _Obj.show(elm);
        if (getComputedStyle(elm).display === 'none') {
            elm.style.removeProperty('display');
            if (getComputedStyle(elm).display === 'none') elm.style.display = 'block';
        }
    }

    private static _stop(elm: HtmlElm): void {
        const active = this._animations.get(elm);
        if (!active) return;
        this._animations.delete(elm);
        active.animation.cancel();
        active.cleanup();
    }

    private static _animate(elm: HtmlElm, show: boolean, frames: Keyframe[], duration: number, cleanup = () => {}): void {
        const animation = elm.animate(frames, { duration });
        this._animations.set(elm, { animation, show, cleanup });
        animation.onfinish = () => {
            if (this._animations.get(elm)?.animation !== animation) return;
            this._animations.delete(elm);
            if (!show) _Obj.hide(elm);
            animation.cancel();
            cleanup();
        };
    }

    /** 淡入或淡出；重複操作會取代尚未完成的動畫。 */
    static fade(elm: HtmlElmN, show: boolean, duration = 500): void {
        if (!elm) return;
        const style = getComputedStyle(elm);
        const opacity = style.display === 'none' ? 0 : Number(style.opacity);
        this._stop(elm);
        if (show) this._show(elm);
        this._animate(elm, show, [{ opacity }, { opacity: show ? 1 : 0 }], duration);
    }

    /** 展開或收合；完成後還原高度，讓內容可隨版面變動。 */
    static slideToggle(elm: HtmlElmN, duration = 400): void {
        if (!elm) return;
        const style = getComputedStyle(elm);
        const hidden = style.display === 'none';
        const show = this._animations.has(elm) ? !this._animations.get(elm)!.show : hidden;
        const start = hidden ? 0 : elm.getBoundingClientRect().height;
        this._stop(elm);
        if (show) this._show(elm);
        const end = show ? elm.getBoundingClientRect().height : 0;
        const oldOverflow = elm.style.overflow;
        const oldBoxSizing = elm.style.boxSizing;
        const oldMinHeight = elm.style.minHeight;
        elm.style.overflow = 'hidden';
        elm.style.boxSizing = 'border-box';
        elm.style.minHeight = '0';
        this._animate(elm, show, [{ height: start + 'px' }, { height: end + 'px' }], duration, () => {
            elm.style.overflow = oldOverflow;
            elm.style.boxSizing = oldBoxSizing;
            elm.style.minHeight = oldMinHeight;
        });
    }

    //傳回字串, 不會自動轉型
    static getData(elm: HtmlElm, fid: string): string | null {
        return elm.getAttribute("data-" + fid);
    }

    static setData(elm: HtmlElm, fid: string, value: string): void {
        elm.setAttribute("data-" + fid, value);
    }
}
window._Dom = _Dom;
