_Fun.ready(() => _me.init());

_me = {
    init() {
        var config = {
            columns: [
                { data: 'Id' },
                { data: 'FldText' },
                { data: 'FldInt' },
                { data: 'FldDec' },
                { data: 'FldDate' },
                { data: 'FldDt' },
                { data: '_Fun' },
            ],
            columnDefs: [
                { targets: [4], render(data) {
                    return _Date.dtsToUiDate(data);
                }},
                { targets: [5], render(data) {
                    return _Date.dtsToUiDt2(data);
                }},
                { targets: [6], render(data, type, full) {
                    return _me.crudR.dtCrudFun(full.Id, full.FldText, '*');
                }},
            ],
        };
        new CrudR(config);
        _iHtml.init(_me.edit0, 'CustInput');
    },
    async fnViewFileA(table: string, fid: string) {
        await _me.edit0.onViewFile(table, fid);
    },
};

