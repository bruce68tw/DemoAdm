/*
interface PageConfig {
    pager: any;
    linker: any;
    action: string;
    showMenu?: boolean;
    pageRowList?: number[];
    onFind?: () => void;
    pageStr: string;
}

interface PageArg {
    pageNo: number;
    pageRows: number;
    filterRows: number;
}
*/

/**
 * 簡易分頁元件
 * pagin component, config has properties:
 * pageStr {string} json string from backend(pageNo,pageRows,filterRows)
 * pager {HTMLElement} page container
 * linker {object} (optional) link object, if empty
 * action {string} action url
 * showMenu {bool} (default false) show page menu or not(select page rows)
 * pageRowList {array} (default [10,25,50,100]) page menu item list
 * onFind {function} (optional) callback for get input json
 * return {Page}
 */
class Page {
    private pager: HtmlElm;
    private linker: HTMLAnchorElement | null;
    private action: string;
    private showMenu: boolean;
    private pageRowList: number[];
    private pageArg!: Json;

    constructor(config: Json) {
        this.pager = config.pager;
        this.linker = config.linker ?? null;
        this.action = config.action;
        this.showMenu = config.showMenu || _Var.notEmpty(config.pageRowList);
        this.pageRowList = config.pageRowList || [10, 25, 50, 100];

        /*
        this._init(config.pageStr, config.onFind);
    }

    private _init(pageStr: string, onFind?: () => void): void {
        */

        const pageStr = config.pageStr;
        const onFind = config.onFind;

        this.pageArg = this._getPageArg(pageStr);
        const arg = this.pageArg;
        const pager = this.pager;

        if (arg.filterRows <= 0) {
            if (pager) _Obj.hide(pager);
            _Tool.msg(_BR.FindNone);
            return;
        }

        let menu = '';
        if (this.showMenu) {
            const cols = _BR.Page.split('@@');
            menu = cols[0].replace('_Menu', this._getMenuHtml());

            const start = (arg.pageNo - 1) * arg.pageRows + 1;
            const end = start + arg.pageRows - 1;
            const info = cols[1]
                .replace('_Start', start.toString())
                .replace('_End', (end <= arg.filterRows ? end : arg.filterRows).toString())
                .replace('_Total', arg.filterRows.toString());
            
            menu = _Str.format(
                "<div class='x-page-menu'><label>{0}<span>{1}</span></label></div>", 
                menu, 
                info
            );
        }

        pager.html(menu + "<div class='x-page-btns'></div>");

        pager.find('select')?.addEventListener('change', () => {
            if (onFind) onFind();
        });
        this._renderButtons(onFind);
    }

    /** 原生分頁按鈕；保留 page callback 與原本的 Bootstrap class。 */
    private _renderButtons(onFind?: (page: number, event: Event) => void): void {
        const box = this.pager.find<HtmlElm>('.x-page-btns');
        if (!box) return;
        const arg = this.pageArg;
        const pages = Math.max(1, Math.ceil(arg.filterRows / Math.max(1, arg.pageRows)));
        const current = Math.max(1, Math.min(pages, arg.pageNo));
        arg.pageNo = current;
        const list = document.createElement('ul');
        list.className = 'pagination ' + (this.showMenu ? 'x-has-menu' : 'x-no-menu');
        const add = (page: number, text: string, disabled = false, active = false) => {
            const item = document.createElement('li');
            item.className = 'page-item';
            item.classList.toggle('disabled', disabled);
            item.classList.toggle('active', active);
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'page-link';
            button.textContent = text;
            button.disabled = disabled;
            if (active) button.setAttribute('aria-current', 'page');
            button.addEventListener('click', event => {
                if (page === arg.pageNo) return;
                arg.pageNo = page;
                this._renderButtons(onFind);
                onFind?.(page, event);
            });
            item.append(button);
            list.append(item);
        };
        add(current - 1, '<', current === 1);
        const start = Math.max(1, Math.min(current - 2, pages - 4));
        const end = Math.min(pages, start + 4);
        const visible = [...new Set([1, 2, ...Array.from({ length: end - start + 1 }, (_, i) => start + i), pages - 1, pages])]
            .filter(page => page >= 1 && page <= pages).sort((a, b) => a - b);
        let previous = 0;
        for (const page of visible) {
            if (previous && page - previous > 1) {
                const gap = document.createElement('li');
                gap.className = 'page-item disabled';
                const text = document.createElement('span');
                text.className = 'page-link';
                text.textContent = '…';
                gap.append(text);
                list.append(gap);
            }
            add(page, String(page), false, page === current);
            previous = page;
        }
        add(current + 1, '>', current === pages);
        box.replaceChildren(list);
    }

    private _getMenuHtml(): string {
        let menu = "<select class='form-select x-inline x-w100'>";
        for (let i = 0; i < this.pageRowList.length; i++) {
            menu += _Str.format(
                "<option value='{0}'{1}>{0}</option>", 
                this.pageRowList[i],
                this.pageArg.pageRows == this.pageRowList[i] ? ' selected' : ''
            );
        }
        menu += "</select>";
        return menu;
    }

    private _getPageArg(pageStr: string): Json {
        const json = JSON.parse(_Html.decode(pageStr));
        return {
            pageNo: json['pageNo'] || 1,
            pageRows: json['pageRows'] || 0,
            filterRows: json['filterRows'] ?? -1
        };
    }

    find(json: Json, page?: number): void {
        const arg = this.pageArg;
        if (_Var.isEmpty(page)) {
            arg.pageNo = 1;
            arg.filterRows = -1;
            const value = this.pager.find('select')?.value;
            if (value) arg.pageRows = Number(value);
        } else {
            arg.pageNo = page!;
        }

        let url = this.action +
            '?page=' + arg.pageNo +
            '&rows=' + arg.pageRows +
            '&filter=' + arg.filterRows;
        
        for (const key in json) {
            if (_Str.notEmpty(json[key])) {
                url += '&' + key + '=' + json[key];
            }
        }

        if (!this.linker) {
            window.location.href = url;
        } else {
            this.linker.href = url;
            this.linker.click();
        }
    }
}
window.Page = Page;
