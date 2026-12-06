/** 左側選單使用原生元素與 Bootstrap Collapse。 */
class _Leftmenu {
    static menu: HtmlElm[] = [];

    static init(): void {
        this.menu = _Obj.findAll('.x-leftmenu');
        for (const obj of _Obj.findAll('.x-toggle')) {
            obj.removeEventListener('click', this.onToggle);
            obj.addEventListener('click', this.onToggle);
        }
    }

    private static onToggle(event: MouseEvent): void {
        event.preventDefault();
        const me = event.currentTarget as HtmlElm;
        const next = me.nextElementSibling;
        if (next instanceof HTMLElement) bootstrap.Collapse.getOrCreateInstance(next, { toggle: false }).toggle();
        me.find('.x-arrow')?.classList.toggle('x-open');
    }

    static clickByName(name: string): void {
        for (const menu of this.menu)
            for (const link of menu.findAll<HtmlElm>('a'))
                if (link.textContent.trim() === name) link.click();
    }

    static onToggleMenu(): void {
        for (const menu of this.menu) menu.classList.toggle('x-close');
    }

    static getMenuPath(me: HtmlElm): string {
        if (!me) return '';
        const parents: string[] = [];
        for (let parent = me.parentElement; parent; parent = parent.parentElement) {
            if (!parent.matches('li')) continue;
            const links = Array.from(parent.children).filter(obj => obj.matches('.x-toggle'));
            if (links.length) parents.unshift(links.map(obj => obj.textContent).join('').trim());
        }
        return parents.concat(me.textContent.trim()).join(' > ');
    }
}
window._Leftmenu = _Leftmenu;
