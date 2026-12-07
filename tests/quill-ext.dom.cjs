// 執行 npm run build 後，以頁面自行載入的方式驗證 Quill。
const fs=require('fs');
const quill=fs.readFileSync('wwwroot/ext/quill-2.0.3.min.js','utf8');
const css=fs.readFileSync('wwwroot/ext/quill.snow-2.0.3.css','utf8');
if(fs.readFileSync('wwwroot/lib.min.css','utf8').includes('.ql-toolbar'))throw Error('Quill CSS must not be in lib.min.css.');
require('./dom-runner.cjs')({
    name:'quill-ext',files:[],scripts:['wwwroot/lib.min.js','wwwroot/base.min.js'],
    setup:'const optionalQuillScript='+JSON.stringify(quill)+';const optionalQuillCss='+JSON.stringify(css)+';',
    check:function(){
        const messages=[];
        const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
        try{
            check(typeof window.Quill==='undefined','Shared scripts do not load Quill');
            const form=document.createElement('form'),source=document.createElement('textarea');
            source.dataset.type='html';source.dataset.fid='Body';source.value='<p>Original <strong>bold</strong></p>';form.append(source);document.body.append(form);
            let missing=false;try{_iHtml.initWithin(form);}catch(error){missing=error.message.includes('ext/quill-2.0.3.min.js');}
            check(missing&&!form.querySelector('.xd-quill')&&!source.hidden,'Missing page dependency reports its path without mutating the field');
            const style=document.createElement('style');style.textContent=optionalQuillCss;document.head.append(style);
            const script=document.createElement('script');script.textContent=optionalQuillScript;document.head.append(script);
            check(typeof window.Quill==='function','Page can load the optional Quill script after the shared bundles');
            _iHtml.initWithin(form);
            check(source.hidden&&form.querySelectorAll('.xd-quill').length===1&&form.querySelector('.ql-toolbar'),'Page-loaded Quill initializes the HTML field and toolbar');
            check(_iHtml.getO(source)==='<p>Original <strong>bold</strong></p>','Unedited HTML retains its original representation');
            _iHtml.initWithin(form);check(form.querySelectorAll('.xd-quill').length===1,'Repeated initialization does not duplicate the editor');
            _iHtml.setO(source,'<p>Loaded</p>');check(_Form.toRow(form).Body==='<p>Loaded</p>','Form loading and serialization work with page-loaded Quill');
            _iHtml.setEditO(source,false);check(!_iHtml.isEnabled(source)&&Array.from(form.querySelectorAll('.ql-toolbar button')).every(button=>button.disabled),'Read-only mode disables the editor and toolbar');
            _iHtml.setEditO(source,true);check(_iHtml.isEnabled(source),'Edit mode enables the page-loaded editor');
            const editor=Quill.find(form.querySelector('.ql-container'));editor.insertText(0,'Changed ','user');
            check(_iHtml.getO(source).includes('Changed')&&source.value.includes('Changed'),'Editor changes synchronize back to the source field');
            _iHtml.destroyWithin(form);check(!source.hidden&&!form.querySelector('.xd-quill')&&!_iHtml.isEditor(source),'PJAX-style cleanup removes the editor and restores the source');
            _iHtml.initWithin(form);check(form.querySelectorAll('.xd-quill').length===1,'Returning to the screen can initialize another editor');
            _iHtml.destroyWithin(form);
            check(typeof window.$==='undefined'&&typeof window.jQuery==='undefined','Optional Quill does not introduce jQuery');
            document.body.textContent='PASS\n'+messages.join('\n');
        }catch(error){document.body.textContent='FAIL\n'+error.stack;}
    }
});
