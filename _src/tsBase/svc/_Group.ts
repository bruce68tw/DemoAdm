//UI分群線
class _Group {
    static toggle(): void {
        const group = _Fun.getMe().parentElement;
        if (group?.matches('.x-group') && group.nextElementSibling instanceof HTMLElement) {
            _Dom.slideToggle(group.nextElementSibling);
        }
    }
}
window._Group = _Group;
