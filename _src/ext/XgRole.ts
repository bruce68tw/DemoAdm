_Fun.ready(() => _me.init());

class XgRoleVo {
    mUserRole = new EditMany('Id', 'tbodyUserRole', 'tplUserRole', 'tr');
    mRoleProg = new EditMany('Id', 'tbodyRoleProg', 'tplRoleProg', 'tr');

    divUrBody = _Docu.getById('tbodyUserRole')!;    //tbody of user role
    modalUser = _Docu.getById('modalUser')!;        //modal for select user
    modalUserBody = this.modalUser.find<HtmlElm>('tbody')!;  // 選取用戶的明細容器
    tplUr = _Docu.getById('tplUserRole')?.html() ?? '';   //tpl of user role
    tplUser = _Docu.getById('tplUser')?.html() ?? '';     //tpl of modal user row

    /*
    constructor() {
        this.modalUserBody = _Obj.find('tbody', this.modalUser);
    }
    */

    //on open select user modal
    onOpenUser() {
        _Modal.show(this.modalUser);
    }

    //onclick find user
    async onFindUserA() {
        var data = {
            account: _iText.get('Account', this.modalUser),
            deptId: _iSelect.get('DeptId', this.modalUser),
            name: _iText.get('Name', this.modalUser),
        };
        await _Ajax.getJsonsA('GetUsers', data, (rows) => {
            this.modalUserBody?.empty();
            for (var i = 0; i < rows.length; i++) {
                //這裡不必註記"新增"
                this.modalUserBody?.appendHtml(Mustache.render(this.tplUser, rows[i]));
            }
        });
    }

    //onclick ok at Item(R/Q/E) modal
    onUserModalOk() {
        //get checked columns list
        var rows = [];
        $(this.modalUserBody).find(_iCheck.ftChecked).each(function (idx:number) {
            var obj = $(this);
            var tr = obj.closest('tr');
            //data 屬性不區分大小寫 !!
            rows[idx] = {
                UserId: tr.data('id'),
                Account: tr.data('account'),
                UserName: tr.data('username'),
                DeptName: tr.data('deptname'),
            };
        });
        var rowLen = rows.length;
        if (rowLen === 0) {
            _Tool.msg('請先選取資料。');
            return;
        }

        //append rows if not existed
        for (var i = 0; i < rowLen; i++) {
            //check existed
            var row = rows[i];
            if (this.divUrBody.findAll<HtmlElm>('input').some(obj => _iBase.getO(obj) == row.UserId))
                continue;

            var tr = $(Mustache.render(this.tplUr, row));
            _Form.loadRow(tr[0], row);
            this.mUserRole.setNewIdByBox(tr[0]);
            this.divUrBody?.append(...tr.toArray());
        }

        //remove checked for next usage, hide modal
        //this.modalUser.find(_iCheck.ftChecked).prop('checked', false);
        _iCheck.checkAll(this.modalUser, false);
        _Modal.hide(this.modalUser);
    }
}
_vo = new XgRoleVo();

_me = {
    init() {        
        //datatable config
        var config = {
            columns: [
                { data: 'Name' },
                { data: '_Crud' },
            ],
            columnDefs: [
				{ targets: [1], render(data, type, full) {
                    return _me.crudR.dtCrudFun(full.Id, full.Name, '*');
                }},
            ],
        };

        //initial
        new CrudR(config, [null, _vo.mUserRole, _vo.mRoleProg]);
    },

}; //class
