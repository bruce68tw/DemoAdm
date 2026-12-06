// 從專案根目錄執行：node tests/edit-many.dom.cjs（使用 Windows Edge 無介面模式）。
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), ts = require('typescript');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'demoadm-edit-many-'));
const sources = ['enum/EditModeEstr.ts','enum/InputTypeEstr.ts','svc/ExtHtmlElm.ts','svc/_Str.ts','svc/_Var.ts','svc/_Json.ts','svc/_Obj.ts','svc/_Docu.ts','svc/input/_Input.ts','svc/input/_iBase.ts','svc/input/_iText.ts','svc/input/_iCheck.ts','svc/input/_iRadio.ts','svc/input/_iFile.ts','svc/_Form.ts','svc/_Edit.ts','svc/EditMany.ts'];
const code = sources.map(file => ts.transpileModule(fs.readFileSync('_src/tsBase/' + file, 'utf8'), {compilerOptions:{target:ts.ScriptTarget.ES2019}}).outputText).join('\n');
function checks() {
    const messages = [];
    const check = (value, message) => { if (!value) throw Error(message); messages.push(message); };
    const equal = (a,b,message) => check(JSON.stringify(a) === JSON.stringify(b),message);
    try {
        check(typeof window.$ === 'undefined','No jQuery loaded');
        const form = document.createElement('form');
        form.innerHTML = '<table><tbody id="rows"></tbody><tbody id="custom"></tbody></table><div id="roles"><input type="checkbox" data-fid="A" data-value="A"><input type="checkbox" data-fid="B" data-value="B"></div>';
        document.body.append(form);
        const template = document.createElement('script'); template.id='tpl'; template.type='text/template';
        template.textContent = '<tr><td><input data-fid="Id" data-type="hide"><input data-fid="Name" data-type="text"><input data-fid="Sort" data-type="text"><input type="radio" name="Choice" data-fid="Choice" data-type="radio" data-value="A"><input type="radio" name="Choice" data-fid="Choice" data-type="radio" data-value="B"><div class="xi-box"><input data-fid="Attachment" data-type="file"><input type="file"></div><button type="button">delete</button></td></tr>';
        document.body.append(template);
        const edit = new EditMany('Id','rows','tpl','tr','Sort');
        const data = [{Id:10,Name:'alpha',Sort:'0',Choice:'A',Attachment:''},{Id:20,Name:'beta',Sort:'1',Choice:'B',Attachment:''}];
        edit.loadRowsBySys(data);
        const rows = document.getElementById('rows');
        check(rows.children.length===2 && rows.firstElementChild instanceof HTMLTableRowElement,'Parse and load tr templates');
        check(edit.idToRowBox(10) instanceof HTMLElement,'idToRowBox returns a native element');
        check(edit.idToRowBox('missing')===null,'Missing key returns null');
        equal(edit.getUpdRows(99),null,'Unchanged rows are omitted from save payload');
        _Input.set('Name','changed',edit.idToRowBox(10));
        equal(edit.getUpdRows(99),[{Name:'changed',Id:'10'}],'Changed row sends only changed fields and key');
        check(data[0].Name==='alpha' && edit.oldRows[0].Name==='alpha','Original data and snapshots remain unchanged');
        const newRow=edit.addRow({Name:'new',Choice:'A',Attachment:''});
        check(newRow.Id===-1 && edit.idToRowBox(-1)!==null,'New row receives a negative key');
        const newer=edit.addRow({Name:'next',Choice:'B',Attachment:''});
        check(newer.Id===-2,'Subsequent new row receives a distinct key');
        check(_Input.get('Choice',edit.idToRowBox(-1))==='A' && _Input.get('Choice',edit.idToRowBox(-2))==='B','Added rows have independent radio groups');
        check(_Input.get('Choice',edit.idToRowBox(10))==='A','Adding radios preserves existing row selection');
        const update=edit.getUpdRows(99);
        check(update.some(row=>row.Id==='-1' && row._fkeyfid===99),'New row save includes parent key');
        check(_Input.get('Sort',edit.idToRowBox(-2))==='3','Sort follows DOM order');
        const fileInput=edit.idToRowBox(10).querySelector('input[type=file]');
        const transfer=new DataTransfer(); transfer.items.add(new File(['example'],'a.txt')); fileInput.files=transfer.files;
        const fd=new FormData(), files=edit.dataAddFiles('0',fd);
        check(Array.from(fd.values()).some(value=>value instanceof File && value.name==='a.txt'),'Attachment files are added to FormData');
        check(Object.values(files).includes('10'),'Attachment metadata identifies its row');
        const removed=edit.idToRowBox(20); edit.deleteRow('20',removed);
        check(!removed.isConnected && edit.getDeletes()==='20','Delete removes the element and records its key');
        check(lifecycle.some(item=>item.name==='date-destroy' && item.elm===removed) && lifecycle.some(item=>item.name==='html-destroy' && item.elm===removed),'Deleting a row cleans up date and rich text controls');
        let errorTarget; edit.validator={showError(elm){errorTarget=elm;},validA:async()=>true};
        edit.showErrors([{id:10,fid:'Name',msg:'invalid'}]);
        check(errorTarget===_Obj.get('Name',edit.idToRowBox(10)),'Validation errors target the correct native field');
        const custom=document.getElementById('custom');
        edit.loadRowsByRsb([{Id:77,Name:'custom',Sort:'0',Choice:'A',Attachment:''}],true,custom);
        check(custom.children.length===1 && rows.children.length===3,'Custom container load does not empty the default container');
        check(edit.getKey(custom.firstElementChild)==='77','getKey accepts a native row');
        edit.rowsToNew();
        equal(Array.from(rows.children).map(row=>edit.getKey(row)),['-1','-2','-3'],'Copy-to-new resets all row keys');
        check(edit.oldRows.length===0 && edit.getDeletes()===null,'Copy-to-new clears snapshots and deleted keys');
        check(edit.idToRowBox(-1)===rows.firstElementChild,'Lookup uses the current input value after copying');
        edit.deleteAll(); check(rows.children.length===0,'Delete-all processes all native rows');
        edit.reset(); check(edit.getDeletes()===null && edit.oldRows.length===0,'Reset clears rows and tracking state');
        edit.loadRowsByRsb([{Id:"quoted'key",Name:'quoted',Sort:'0',Choice:'A',Attachment:''}]);
        check(edit.idToRowBox("quoted'key")!==null,'Key lookup handles quotes without CSS interpolation');
        const urm = new EditMany('Id','roles'); urm.initUrm(['Id','RoleId']);
        urm.loadRowsBySys([{Id:'001',RoleId:'A'}]);
        const a=document.querySelector('[data-fid=A]'), b=document.querySelector('[data-fid=B]');
        check(a.checked && a.dataAttr('key')==='001','Role mode preserves string keys and loads checked state');
        a.checked=false; b.checked=true;
        const change=urm.getUpdJsonBySys(42);
        equal(change._rows,[{Id:-1,RoleId:'B'}],'Role mode produces new assignments');
        check(change._deletes==='001','Role mode records removed assignments without losing leading zeros');
        urm.reset();check(!a.checked && !b.checked && a.dataAttr('key')==='','Role reset clears checkboxes and stored keys');
        document.body.textContent='PASS\n'+messages.join('\n');
    } catch(error) { document.body.textContent='FAIL\n'+error.stack; }
}
const stubs = `const lifecycle=[]; const _Fun={pkeyFid:'Id'}; class EditOne{}; const _Log={error:console.error}; const _Valid={elementA(){},reset(){}}; const _iDate={init(elm){lifecycle.push({name:'date-init',elm});},destroyWithin(elm){lifecycle.push({name:'date-destroy',elm});}}; const _iHtml={initWithin(elm){lifecycle.push({name:'html-init',elm});},destroyWithin(elm){lifecycle.push({name:'html-destroy',elm});}}; window.alert=message=>{throw Error(message)};`;
const script = fs.readFileSync('_src/jsLib/mustache-3.1.0.min.js','utf8')+'\n'+stubs+'\n'+code+'\n('+checks.toString()+')();';
const html = path.join(temp,'test.html');
fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><body><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>');
const chrome='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const result=cp.spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',require('url').pathToFileURL(html).href],{windowsHide:true,encoding:'utf8',timeout:25000,maxBuffer:1024*1024});
const output=result.stdout || '';
if(!output.includes('<body>PASS')){console.error(JSON.stringify({status:result.status,signal:result.signal,error:result.error?.message,stdout:output,stderr:result.stderr})); process.exitCode=1;}else console.log(output.replace(/<[^>]*>/g,''));
// 僅清理由本次測試建立且位於系統暫存目錄下的獨立目錄。
if(path.dirname(path.resolve(temp))===path.resolve(os.tmpdir()) && path.basename(temp).startsWith('demoadm-edit-many-')) {
    try { fs.rmSync(temp,{recursive:true,force:true,maxRetries:2}); } catch(error) { console.log('Temporary browser profile still in use:',temp); }
}
