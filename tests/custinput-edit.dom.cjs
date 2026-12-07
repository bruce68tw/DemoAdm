const fs = require('fs');
require('./dom-runner.cjs')({
    name: 'custinput-edit', files: [],
    scripts: ['wwwroot/lib.min.js', 'wwwroot/base.min.js', 'wwwroot/ext/quill-2.0.3.min.js'],
    setup: 'const pageCss=' + JSON.stringify(['wwwroot/lib.min.css','wwwroot/base.min.css','wwwroot/cssView/_themeLight.css','wwwroot/cssView/_xgGrey.css','wwwroot/ext/quill.snow-2.0.3.css'].map(file => fs.readFileSync(file,'utf8')).join('\n')) + ';',
    check: function () {
        const messages = [];
        const check = (ok, message) => { if (!ok) throw Error(message); messages.push(message); };
        try {
            _BR.MmUiDateFmt = 'YYYY/MM/DD';
            _Fun.locale = 'zh-TW';
            const style = document.createElement('style'); style.textContent = pageCss; document.head.append(style);
            const box = document.createElement('div');
            box.innerHTML = `<form class="x-form">
                <div class="row"><div class="col-md-2">HTML</div><div class="col-md-9 x-input"><div class="xi-box"><textarea class="form-control xd-valid" data-fid="Body" data-type="html" data-edit=""></textarea></div></div></div>
                <div id="radioRow" class="row"><div class="col-md-2">Radio</div><div class="col-md-9 x-input"><input type="radio" data-edit=""></div></div>
                <div class="row"><div class="col-md-9 x-input"><textarea data-fid="CreateOnly" data-type="html" data-edit="C"></textarea></div></div>
                <div class="xi-box" data-fid="FldDt" data-type="dt"><div class="input-group date"><input class="form-control" data-edit=""></div><select class="form-control xi-dt-hour" data-edit=""></select><span>:</span><select class="form-control xi-dt-min" data-edit=""></select></div>
                <a href="#" data-onclick="_me.fnViewFileA" data-args="CustInput,FldFile">missing.pdf</a>
            </form>`;
            document.body.append(box);
            const form = box.querySelector('form'), source = form.querySelector('[data-fid="Body"]');
            _iHtml.initWithin(form);
            const crud = {getDivEdit: () => box};
            CrudE.prototype.setEditStatus.call(crud, FunEstr.Create);
            check(_iHtml.isEnabled(source), 'Create enables the HTML editor');
            check(getComputedStyle(_iHtml.getHost(source).querySelector('.ql-editor')).backgroundColor === 'rgb(255, 255, 255)', 'Editable HTML has a white background');
            CrudE.prototype.setEditStatus.call(crud, FunEstr.Update);
            check(_iHtml.isEnabled(source) && !_iHtml.isEnabled(form.querySelector('[data-fid="CreateOnly"]')), 'Update enables normal HTML fields and preserves create-only restrictions');
            CrudE.prototype.setEditStatus.call(crud, FunEstr.View);
            check(!_iHtml.isEnabled(source), 'View keeps HTML read-only');
            check(getComputedStyle(_iHtml.getHost(source).querySelector('.ql-editor')).backgroundColor === 'rgb(238, 238, 238)', 'Read-only HTML has a gray background');
            CrudE.prototype.setEditStatus.call(crud, FunEstr.Update);
            _iHtml.setO(source, '<p>Editable</p>'.repeat(30));
            const editor = Quill.find(_iHtml.getHost(source).querySelector('.ql-container'));
            editor.insertText(0, 'Changed ', 'user');
            check(_iHtml.getO(source).includes('Changed'), 'Editing changes serialized HTML');
            const host = _iHtml.getHost(source);
            check(host.querySelector('.ql-editor').getBoundingClientRect().bottom <= host.getBoundingClientRect().bottom + 1 && host.getBoundingClientRect().bottom <= form.querySelector('#radioRow').getBoundingClientRect().top + 1, 'Long HTML content and its container stay above the radio row');
            const dt = form.querySelector('[data-fid="FldDt"]'), selects = dt.querySelectorAll('select');
            dt.style.width = '600px';
            const dateBox = dt.querySelector('.date').getBoundingClientRect();
            check(Array.from(selects).every(select => Math.abs(select.getBoundingClientRect().top - dateBox.top) < 1), 'Date, hour, and minute stay on one line when space permits');
            selects.forEach((select, n) => { select.innerHTML = Array.from({length:n ? 60:24}, (_,i) => `<option value="${i}">${i}</option>`).join(''); });
            for (const value of ['2026-12-06T09:37:00','2026/12/06 09:37:00']) {
                _iDt.setO(dt, value);
                check(selects[0].value === '9' && selects[1].value === '37' && _iDt.getO(dt).endsWith('9:37'), 'Datetime preserves hours/minutes: ' + value);
            }
            let clicks = 0; _me.fnViewFileA = () => { clicks++; };
            _Fun.setEvent();
            const event = new MouseEvent('click', {bubbles:true,cancelable:true});
            form.querySelector('a[data-onclick]').dispatchEvent(event);
            check(clicks === 1 && event.defaultPrevented, 'Attachment link runs its handler without navigating away');
            _iHtml.destroyWithin(form);
            document.body.textContent = 'PASS\n' + messages.join('\n');
        } catch (error) { document.body.textContent = 'FAIL\n' + error.stack; }
    }
});
