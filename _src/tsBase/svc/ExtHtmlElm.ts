// 載入一次即可使用；保留原生 append()（回傳 void）。
interface HTMLElement {
    /** 清空內容。 */
    empty(): void;

    /** 搜尋第一個符合的後代元素，找不到時回傳 null。 */
    find<K extends keyof HTMLElementTagNameMap>(selector: K): HTMLElementTagNameMap[K] | null;
    find<E extends Element = Element>(selector: string): E | null;

    /** 搜尋所有符合的後代元素，找不到時回傳空陣列。 */
    findAll<K extends keyof HTMLElementTagNameMap>(selector: K): HTMLElementTagNameMap[K][];
    findAll<E extends Element = Element>(selector: string): E[];

    /** 取得目前的 HTML。 */
    html(): string;
    /** 設定可信任或已清理的 HTML，並回傳設定後的 HTML 字串。 */
    html(content: string): string;

    /** 追加可信任或已清理的 HTML。 */
    appendHtml(content: string): void;
}

Object.defineProperties(HTMLElement.prototype, {
    empty: {
        value: function (this: HTMLElement): void {
            this.replaceChildren();
        },
        writable: true,
        configurable: true,
    },
    find: {
        value: function (this: HTMLElement, selector: string): Element | null {
            return this.querySelector(selector);
        },
        writable: true,
        configurable: true,
    },
    findAll: {
        value: function (this: HTMLElement, selector: string): Element[] {
            return Array.from(this.querySelectorAll(selector));
        },
        writable: true,
        configurable: true,
    },
    //get/set html
    html: {
        value: function (this: HTMLElement, content?: string): string {
            if (arguments.length === 0) return this.innerHTML;
            this.innerHTML = content!;
            return this.innerHTML;
        },
        writable: true,
        configurable: true,
    },
    appendHtml: {
        value: function (this: HTMLElement, content: string): void {
            this.insertAdjacentHTML('beforeend', content);
        },
        writable: true,
        configurable: true,
    },
});
