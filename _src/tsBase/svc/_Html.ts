class _Html {
    //load css theme
    static loadTheme(color: string): void {
        const link = document.getElementById('xgTheme') as HTMLLinkElement | null;
        if (link) {
            link.href = `/cssView/_xg${color}.css`;
        }
    }

    static loadThemeByElm(): void {
        const color = _iSelect.getO(_Fun.getMeElm()) as string;
        _Html.loadTheme(color);
    }

    //*** 必要屬性 or 函式 ***
    //get locale code
    static encodeRow<T extends Record<string, any>>(row: T, fields: string[]): T {
        for (let i = 0; i < fields.length; i++) {
            const id = fields[i];
            if (id in row) {
                row[id as keyof T] = _Html.encode(row[id]) as any;
            }
        }
        return row;
    }

    //see: https://stackoverflow.com/questions/14346414/how-do-you-do-html-encode-using-javascript
    static encode(value: unknown): string {
        const element = document.createElement('div');
        element.textContent = value == null ? '' : String(value);
        return element.html();
    }

    static decode(value: string): string {
        const template = document.createElement('template');
        template.html(value ?? '');
        return template.content.textContent ?? '';
    }

    //?? 更新html欄位內容, 讀取 text()
    static update(id: string, box?: ParentNode): void {
        const obj = _Obj.getById(id, box ?? document);
        if (obj) _iHtml.setO(obj, _iBase.input(obj)?.value ?? obj.textContent ?? '');
    }

    //??
    static updates(ids: string[], box?: ParentNode): void {
        for (let i = 0; i < ids.length; i++) {
            _Html.update(ids[i], box);
        }
    }
}
window._Html = _Html;