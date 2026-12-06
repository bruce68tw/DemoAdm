// 載入一次即可使用；保留原生 append()（回傳 void）。
interface HTMLElement {
    /** 讀取 data-* 字串；名稱使用 camelCase，例如 userId。 */
    dataAttr(name: string): string | undefined;
    /** 設定 data-* 字串；傳入 null 時刪除屬性。 */
    dataAttr(name: string, value: string | null): void;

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

interface HTMLInputElement {
    /** # 代表一位數字，其餘為固定文字；空字串移除遮罩。value 包含分隔符號。 */
    mask(pattern: string): void;
}

Object.defineProperties(HTMLElement.prototype, {
    dataAttr: {
        value: function (this: HTMLElement, name: string, value?: string | null): string | undefined | void {
            if (arguments.length === 1) return this.dataset[name];
            if (value === null) delete this.dataset[name];
            else this.dataset[name] = value!;
        },
        writable: true,
        configurable: true,
    },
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

// 遮罩只擴充文字輸入框；狀態隨元素回收，不建立全域 DOM 清單。
(() => {
    type MaskState = { pattern: string; composing: boolean; paste: string | null; controller: AbortController };
    const states = new WeakMap<HTMLInputElement, MaskState>();

    // 編輯既有值時，只操作 # 位置的資料，避免把固定數字誤當成輸入。
    const writeSlots = (input: HTMLInputElement, state: MaskState, digits: string[], caret: number): void => {
        let value = '';
        let used = 0;
        const positions = [state.pattern.indexOf('#')];
        for (let i = 0; i < state.pattern.length; i++) {
            const token = state.pattern[i];
            if (used >= digits.length && (token === '#' || !used || state.pattern.slice(i).includes('#'))) break;
            if (token === '#') {
                value += digits[used++];
                positions[used] = value.length;
            } else value += token;
        }
        input.value = value;
        const position = Math.min(value.length, positions[Math.min(caret, positions.length - 1)]);
        input.setSelectionRange(position, position);
    };

    const format = (input: HTMLInputElement, state: MaskState, deleting = false): void => {
        const source = input.value;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const direction = input.selectionDirection;
        const digits = source.replace(/[^0-9]/g, '');
        const positions = [0];
        let consumed = 0;
        let value = '';
        let filled = false;

        for (let i = 0; i < state.pattern.length; i++) {
            const token = state.pattern[i];
            if (consumed >= digits.length && (token === '#' || !filled || state.pattern.slice(i).includes('#'))) break;
            if (token === '#') {
                value += digits[consumed++];
                positions[consumed] = value.length;
                filled = true;
            } else {
                value += token;
                // 已含固定數字的完整值不重複加入前綴，例如 09##-###-###。
                if (/[0-9]/.test(token) && digits[consumed] === token) {
                    consumed++;
                    positions[consumed] = value.length;
                }
            }
        }

        // 刪除最後一位可編輯數字時，也清掉自動加入的固定前綴。
        if (deleting && !filled) value = '';
        input.value = value;
        if (document.activeElement === input && start !== null && end !== null) {
            const map = (position: number) => {
                const count = source.slice(0, position).replace(/[^0-9]/g, '').length;
                return Math.min(value.length, positions[Math.min(count, positions.length - 1)]);
            };
            input.setSelectionRange(map(start), map(end), direction ?? undefined);
        }
    };

    Object.defineProperty(HTMLInputElement.prototype, 'mask', {
        value: function (this: HTMLInputElement, pattern: string): void {
            if (typeof pattern !== 'string') throw new TypeError('Mask pattern must be a string.');
            if (pattern && !['text', 'tel', 'search', 'url', 'password'].includes(this.type)) {
                throw new TypeError('Mask requires a text, tel, search, url or password input.');
            }
            if (pattern && !pattern.includes('#')) throw new TypeError('Mask pattern must contain #.');
            this.dataAttr('mask', pattern);
            const previous = states.get(this);
            if (!pattern) {
                previous?.controller.abort();
                states.delete(this);
                return;
            }
            if (previous) {
                previous.pattern = pattern;
                if (!previous.composing) format(this, previous);
                return;
            }

            const state: MaskState = { pattern, composing: false, paste: null, controller: new AbortController() };
            states.set(this, state);
            const options = { signal: state.controller.signal };
            this.addEventListener('paste', event => {
                state.paste = event.clipboardData?.getData('text/plain') ?? null;
            }, options);
            this.addEventListener('compositionstart', () => state.composing = true, options);
            this.addEventListener('compositionend', () => {
                state.composing = false;
                format(this, state);
            }, options);
            this.addEventListener('input', event => {
                const inputEvent = event as InputEvent;
                if (!state.composing && !inputEvent.isComposing) {
                    format(this, state, inputEvent.inputType?.startsWith('delete') ?? false);
                }
            }, options);
            this.addEventListener('blur', () => {
                if (!state.composing) format(this, state);
            }, options);
            this.addEventListener('beforeinput', event => {
                const inputEvent = event as InputEvent;
                if (state.composing || inputEvent.isComposing) return;
                const backward = inputEvent.inputType === 'deleteContentBackward';
                const forward = inputEvent.inputType === 'deleteContentForward';
                const start = this.selectionStart;
                const end = this.selectionEnd;
                if (start === null || end === null) return;
                const insertedText = inputEvent.data ?? (inputEvent.inputType === 'insertFromPaste' ? state.paste : null);
                state.paste = null;
                const slots = Array.from(this.value, (digit, index) => ({ digit, index }))
                    .filter(item => state.pattern[item.index] === '#' && /[0-9]/.test(item.digit));
                let from = slots.filter(item => item.index < start).length;
                let to = slots.filter(item => item.index < end).length;
                if (backward || forward) {
                    if (start === end) {
                        if (backward) from = Math.max(0, from - 1);
                        else to = Math.min(slots.length, to + 1);
                    }
                } else if (inputEvent.inputType?.startsWith('insert') && insertedText !== null && slots.length &&
                    !(start === 0 && end === this.value.length)) {
                    // 貼上整個值時由 input formatter 解析完整前綴；局部插入則保留固定位置。
                    const inserted = insertedText.replace(/[^0-9]/g, '').split('');
                    event.preventDefault();
                    const digits = slots.map(item => item.digit);
                    digits.splice(from, to - from, ...inserted);
                    writeSlots(this, state, digits, from + inserted.length);
                    this.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: inputEvent.inputType }));
                    return;
                } else return;
                event.preventDefault();
                if (from === to && slots.length) {
                    this.setSelectionRange(start, start);
                    return;
                }
                const digits = slots.map(item => item.digit);
                digits.splice(from, to - from);
                writeSlots(this, state, digits, from);
                this.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: inputEvent.inputType }));
            }, options);
            format(this, state);
        },
        writable: true,
        configurable: true,
    });
})();
