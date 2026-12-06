// 執行：node tests/mask.dom.cjs；以原生 InputEvent 驗證遮罩，不載入 jQuery。
require('./dom-runner.cjs')({
    name:'mask',
    files:['_src/tsBase/svc/ExtHtmlElm.ts','_src/tsBase/svc/_Obj.ts','_src/tsBase/svc/input/_iBase.ts','_src/tsBase/svc/input/_iText.ts'],
    check:function(){
        const messages=[];
        const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
        const input=(value='',type='text')=>{const elm=document.createElement('input');elm.type=type;elm.value=value;document.body.append(elm);return elm;};
        const edit=(elm,inputType,data=null)=>{
            const event=new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType,data});
            if(!elm.dispatchEvent(event))return;
            let start=elm.selectionStart,end=elm.selectionEnd;
            if(inputType==='deleteContentBackward'&&start===end)start=Math.max(0,start-1);
            if(inputType==='deleteContentForward'&&start===end)end=Math.min(elm.value.length,end+1);
            elm.setRangeText(data??'',start,end,'end');
            elm.dispatchEvent(new InputEvent('input',{bubbles:true,inputType,data}));
        };
        try{
            check(typeof window.$==='undefined' && typeof document.createElement('div').mask==='undefined','Mask only extends HTMLInputElement and does not require jQuery');
            const phone=input('0912345678','tel');
            check(phone.mask('09##-###-###')===undefined && phone.value==='0912-345-678','Phone mask returns void and formats a complete numeric prefix');
            phone.mask('09##-###-###');check(phone.value==='0912-345-678','Applying the same mask again does not duplicate the prefix');
            const raw=input('12345678');raw.mask('09##-###-###');check(raw.value==='0912-345-678','Phone mask supplies a missing fixed prefix');
            const date=input('20261206');date.mask('####/##/##');check(date.value==='2026/12/06','Date mask inserts fixed separators');
            const empty=input();empty.mask('09##-###-###');check(empty.value==='','Empty inputs do not acquire a prefix on setup');
            empty.focus();edit(empty,'insertText','0');edit(empty,'insertText','9');edit(empty,'insertText','1');edit(empty,'insertText','2');
            check(empty.value==='0912' && empty.selectionStart===4,'Typing a fixed phone prefix preserves the caret');
            edit(empty,'insertText','3');check(empty.value==='0912-3'&&empty.selectionStart===6,'Typing adds a separator only when the next digit arrives');
            const plain=input();plain.mask('####-####');plain.focus();edit(plain,'insertFromPaste','ab12-34 xy567890');
            check(plain.value==='1234-5678'&&plain.selectionStart===9,'Paste filters non-digits, preserves separators and limits capacity');
            plain.setSelectionRange(5,5);edit(plain,'deleteContentBackward');check(plain.value==='1235-678'&&plain.selectionStart===3,'Backspace after a separator removes the preceding editable digit');
            plain.value='1234-5678';plain.setSelectionRange(4,4);edit(plain,'deleteContentForward');check(plain.value==='1234-678'&&plain.selectionStart===4,'Delete before a separator removes the following editable digit');
            plain.value='1234-5678';plain.setSelectionRange(3,6);edit(plain,'insertText','9');check(plain.value==='1239-678'&&plain.selectionStart===4,'Replacing a selection edits slot data instead of fixed text');
            phone.focus();phone.setSelectionRange(2,3);edit(phone,'deleteContentBackward');check(phone.value==='0923-456-78'&&phone.selectionStart===2,'Deleting near a fixed numeric prefix preserves that prefix');
            empty.value='091';empty.setSelectionRange(3,3);edit(empty,'deleteContentBackward');check(empty.value===''&&empty.selectionStart===0,'Deleting the last editable digit clears the automatic prefix');
            const middle=input('12034');middle.mask('##0##');middle.focus();middle.setSelectionRange(1,1);edit(middle,'insertText','9');
            check(middle.value==='19023','Inserting before an internal fixed digit does not turn the literal into data');
            middle.setSelectionRange(2,2);edit(middle,'deleteContentForward');check(middle.value==='1903','Deleting across an internal fixed digit keeps its position');
            middle.value='12034';middle.setSelectionRange(1,2);const clipboard=new DataTransfer();clipboard.setData('text/plain','9');
            middle.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:clipboard}));edit(middle,'insertFromPaste');
            check(middle.value==='19034','Clipboard paste works when beforeinput.data is null');
            const suffix=input('123');suffix.mask('### kg');check(suffix.value==='123 kg','Completed masks include trailing fixed text');
            const composition=input('12');composition.mask('####/##');composition.focus();composition.setSelectionRange(2,2);
            composition.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));composition.value='12中34';composition.setSelectionRange(5,5);
            composition.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:'中34'}));
            check(composition.value==='12中34','IME composition is left untouched while composing');
            composition.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'中34'}));check(composition.value==='1234','Mask normalizes the committed composition');
            let registrations=0;const add=plain.addEventListener;plain.addEventListener=function(...args){registrations++;return add.apply(this,args);};
            plain.mask('##/##/####');plain.mask('##/##/####');check(registrations===0,'Reapplying or changing a mask reuses the existing listeners');
            let events=0;plain.addEventListener('input',()=>events++);plain.value='12/34/5678';plain.focus();plain.setSelectionRange(3,3);edit(plain,'deleteContentBackward');
            check(events===1,'A handled edit emits one input event for validators');
            plain.mask('');plain.value='letters';plain.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
            check(plain.value==='letters'&&plain.dataAttr('mask')==='','Empty pattern removes the mask and listeners');
            plain.mask('##-##');plain.value='1234';plain.dispatchEvent(new Event('blur'));check(plain.value==='12-34','A removed mask can be applied again and formats on blur');
            const container=document.createElement('div');container.innerHTML='<input data-mask="##/##" value="1234"><div data-mask="##"></div>';document.body.append(container);
            _iText.mask(container);check(container.querySelector('input').value==='12/34','Automatic setup applies data-mask only to input elements');
            const root=input('1234');root.dataset.mask='##-##';_iText.mask(root);check(root.value==='12-34','Automatic setup also supports the input itself as its root');
            let rejected=false;try{input('12','number').mask('##');}catch(error){rejected=error instanceof TypeError;}check(rejected,'Unsupported number inputs are rejected explicitly');
            rejected=false;try{input().mask('literal');}catch(error){rejected=error instanceof TypeError;}check(rejected,'Nonempty patterns require at least one editable slot');
            document.body.textContent='PASS\n'+messages.join('\n');
        }catch(error){document.body.textContent='FAIL\n'+error.stack;}
    }
});
