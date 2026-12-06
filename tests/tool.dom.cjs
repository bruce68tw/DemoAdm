// 從專案根目錄執行：node tests/tool.dom.cjs（使用 Windows Edge 無介面模式）。
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), ts = require('typescript');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'demoadm-tool-'));
const files = ['ExtHtmlElm','_Obj','_Docu','input/_iBase','input/_iTextarea','_Btn','_Modal','_Fun','ModalVoice','_Tool'];
const code = files.map(name => ts.transpileModule(fs.readFileSync('_src/tsBase/svc/'+name+'.ts','utf8'), {compilerOptions:{target:ts.ScriptTarget.ES2019}}).outputText).join('\n');
async function checks() {
    const messages=[];
    const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
    const modal=(id,cls,body)=>`<div id="${id}" class="modal ${cls}" tabindex="-1"><div class="modal-dialog"><div class="modal-content">${body}</div></div></div>`;
    try {
        document.body.innerHTML=modal('xMsg','','<div class="xd-msg"></div>')+modal('xAnsA','','<div class="xd-msg"></div>')+modal('area','x-area','<span class="modal-title"></span><textarea></textarea><button class="xd-yes"></button>')+modal('image','x-image','<label></label><img>')+modal('voice','x-voice','<button class="x-btn-rec">開始錄音</button><span class="x-timer"></span><span class="x-status"></span>')+'<div class="x-alert d-none"><span class="xd-msg"></span></div><div class="x-work d-none"></div>';
        _Tool.init();
        check(typeof window.$==='undefined','No jQuery loaded');
        check(_Tool.xArea instanceof HTMLElement && _Tool.xWork instanceof HTMLElement,'Tool containers are native elements');
        let closeCount=0;
        _Tool.msg('<b>Hello</b>',()=>closeCount++);
        check(_Tool.xMsg.querySelector('b').textContent==='Hello' && _Tool.xMsg.classList.contains('show'),'Message HTML and Bootstrap modal display');
        _Tool.onMsgClose();check(closeCount===1 && !_Tool.xMsg.classList.contains('show'),'Message callback and modal close');
        const answer=_Tool.ansA('Confirm?');_Tool.onAnsYes();_Tool.onAnsYes();
        check(await answer===true && _Tool.fnResolve===undefined,'Confirmation resolves once and clears its resolver');
        const values=[];
        _Tool.showArea('<Title>','original',true,value=>values.push(value));
        const area=_Tool.xArea, textarea=area.querySelector('textarea'), yes=area.querySelector('button');
        check(area.querySelector('.modal-title').textContent==='<Title>' && !area.querySelector('.modal-title').children.length,'Editor title uses literal text');
        check(textarea.value==='original' && !textarea.readOnly && !yes.disabled,'Editable textarea and confirm button are enabled');
        textarea.value='updated';_Tool.onAreaYes();_Tool.onAreaYes();
        check(values.length===1 && values[0]==='updated' && !area.classList.contains('show'),'Editor returns the current value once and closes');
        _Tool.showArea('edit','stale',true,value=>values.push(value));
        _Tool.showArea('view','readonly',false);
        check(textarea.readOnly && yes.disabled,'Read-only mode disables editing and confirmation');
        _Tool.onAreaYes();check(values.length===1,'Read-only mode clears the previous edit callback');_Modal.hide(area);
        _Tool.showImage('<file>','data:image/png;base64,');
        check(_Tool.xImage.querySelector('img').getAttribute('src')==='data:image/png;base64,' && _Tool.xImage.querySelector('label').textContent==='<file>','Image source and filename are updated');
        check(_Tool.xImage.classList.contains('show'),'Image opens through Bootstrap');_Modal.hide(_Tool.xImage);
        _Fun.block();check(!_Tool.xWork.classList.contains('d-none'),'Block shows the native waiting overlay');
        _Fun.unBlock();check(_Tool.xWork.classList.contains('d-none'),'Unblock hides the native waiting overlay');
        const realSetTimeout=window.setTimeout,realClearTimeout=window.clearTimeout;
        const timers=new Map();let timerId=0;
        window.setTimeout=(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId;};
        window.clearTimeout=id=>timers.delete(id);
        const finish=()=>{const animation=_Tool._alertAnimation;animation.finish();animation.onfinish(new Event('finish'));};
        _Tool.alert('<notice>');
        check(_Tool.xAlert.querySelector('.xd-msg').textContent==='<notice>' && !_Tool.xAlert.classList.contains('d-none'),'Alert uses literal text and becomes visible');
        check(_Tool._alertAnimation instanceof Animation,'Alert uses the native Web Animations API');
        finish();const firstTimer=_Tool._alertTimer;
        check(timers.get(firstTimer).delay===5000,'Auto-close starts five seconds after fade-in finishes');
        _Tool.alert('replacement');
        check(!timers.has(firstTimer),'A replacement alert cancels the old auto-close timer');
        const obsolete=_Tool._alertAnimation;_Tool.alert('latest');
        check(obsolete.playState==='idle','A newer alert cancels the previous animation');
        finish();const timer=timers.get(_Tool._alertTimer);timer.fn();
        check(!_Tool.xAlert.classList.contains('d-none'),'Alert remains visible during fade-out');
        finish();check(_Tool.xAlert.classList.contains('d-none') && _Tool._alertTimer===undefined,'Fade-out hides the alert and clears its timer');
        _Tool.alert('manual');finish();const manual=_Tool._alertTimer;_Tool.onAlertClose();
        check(!timers.has(manual),'Manual close cancels pending auto-close');finish();
        _Tool.showWait();check(!_Tool.xAlert.classList.contains('d-none'),'Existing showWait behavior is preserved');
        _Tool.hideWait();check(_Tool.xAlert.classList.contains('d-none'),'Existing hideWait behavior is preserved');
        window.setTimeout=realSetTimeout;window.clearTimeout=realClearTimeout;
        _Tool.showVoice('/voice');check(_Tool.xVoice.actionUrl==='/voice' && _Tool.xVoice.isOpen,'Voice entry opens the real ModalVoice without jQuery');
        _Modal.hide(document.getElementById('voice'));
        _Tool.xArea=null;_Tool.xImage=null;_Tool.xAlert=null;_Tool.xWork=null;
        _Tool.showArea('missing','',true);_Tool.onAreaYes();_Tool.showImage('missing','');_Tool.alert('missing');_Tool.onAlertClose();_Fun.block();_Fun.unBlock();
        check(true,'Missing optional containers are handled safely');
        document.body.textContent='PASS\n'+messages.join('\n');
    }catch(error){document.body.textContent='FAIL\n'+error.stack;}
}
const script=fs.readFileSync('_src/jsLib/bootstrap.bundle-5.2.3.min.js','utf8')+'\n'+code+'\n('+checks.toString()+')();';
const html=path.join(temp,'test.html');
fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><style>.d-none{display:none!important}.modal{display:none}</style><body><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>');
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const result=cp.spawnSync(edge,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',require('url').pathToFileURL(html).href],{windowsHide:true,encoding:'utf8',timeout:25000,maxBuffer:1024*1024});
const output=result.stdout||'';
if(!/<body\b[^>]*>PASS/.test(output)){console.error(JSON.stringify({status:result.status,error:result.error?.message,stdout:output,stderr:result.stderr}));process.exitCode=1;}else console.log(output.replace(/<[^>]*>/g,''));
if(path.dirname(path.resolve(temp))===path.resolve(os.tmpdir()) && path.basename(temp).startsWith('demoadm-tool-')){
    try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:2});}catch{console.log('Temporary browser profile still in use:',temp);}
}
