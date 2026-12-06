// 執行：node tests/remaining-dom.cjs；以原生 DOM 測試流程 UI、角色選取、分頁與動畫。
require('./dom-runner.cjs')({
    name:'remaining-dom',
    scripts:['_src/jsLib/bootstrap.bundle-5.2.3.min.js','_src/jsLib/mustache-3.1.0.min.js'],
    files:['enum/EditModeEstr.ts','enum/InputTypeEstr.ts','enum/NodeTypeEstr.ts','enum/MouseEstr.ts','svc/ExtHtmlElm.ts','svc/_Obj.ts','svc/_Docu.ts','svc/_Str.ts','svc/_Var.ts','svc/_Json.ts','svc/_Html.ts','svc/_Dom.ts','svc/_Fun.ts','svc/_Group.ts','svc/_Modal.ts','svc/_Btn.ts','svc/input/_iBase.ts','svc/input/_iText.ts','svc/input/_iCheck.ts','svc/input/_iRadio.ts','svc/input/_iRead.ts','svc/input/_iSelect.ts','svc/input/_Input.ts','svc/_Form.ts','svc/_Edit.ts','svc/EditMany.ts','svc/CrudR.ts','svc/Page.ts','svc/flow/FlowMany.ts','svc/flow/_Flow.ts'].map(file=>'_src/tsBase/'+file),
    classesOnly:['_src/ext/XgRole.ts'],
    setup:`
        class EditOne{}; const _aa={}; const _me={}; const _Log={error:console.error};const _Array={isEmpty:value=>!value?.length};
        const _BR={FindNone:'No rows',Page:'Rows _Menu@@_Start-_End / _Total'};
        const _Valid={elementA(){},reset(){}};const _iDate={init(){},destroyWithin(){}};
        const _iHtml={initWithin(){},destroyWithin(){}};
        const _Tool={messages:[],msg(value){this.messages.push(value);},ansA:async()=>true};
        const _Ajax={async getJsonsA(url,data,callback){this.last={url,data};callback?.([]);}};
        class FlowView{constructor(){this.nodes=[];}setEdit(value){this.isEdit=value;}loadNodes(rows){this.loadedNodes=rows;}loadLines(rows){this.loadedLines=rows;}reset(){this.resetCalled=true;}hasStartNode(){return false;}}
    `,
    check:async function(){
        const messages=[];
        const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
        const field=(fid,type='text')=>`<input data-fid="${fid}" data-type="${type}">`;
        const select=(fid,values)=>`<select data-fid="${fid}" data-type="select">${values.map(v=>`<option value="${v}">${v}</option>`).join('')}</select>`;
        const template=(id,html)=>{const element=document.createElement('script');element.id=id;element.type='text/template';element.textContent=html;document.body.append(element);};
        try{
            check(typeof window.$==='undefined','No jQuery loaded');
            document.body.innerHTML='<form><div id="eformNodes"></div><div id="eformLines"></div></form><div id="divLinesBox"></div><div class="xf-menu d-none"><span class="xd-edit"><i></i></span><span class="xd-delete"></span></div><div id="work"></div>'+
                '<div id="modalNodeProp" class="modal"><div class="modal-dialog"><div class="modal-content"><form>'+field('Name')+'</form></div></div></div>'+
                '<div id="modalLineProp" class="modal"><div class="modal-dialog"><div class="modal-content"><form><span data-fid="FromNodeName" data-type="read"></span><span data-fid="ToNodeName" data-type="read"></span>'+select('FromType',['A','V','H'])+field('Sort')+'<table><tbody></tbody></table></form></div></div></div>';
            template('tplNode','<div class="xd-tr">'+field('Id')+field('Name')+field('NodeType')+field('PosX')+field('PosY')+'</div>');
            template('tplLine','<div class="xd-tr">'+field('Id')+field('CondStr')+field('FromType')+field('Sort')+'</div>');
            template('tplLineCond','<tr><td>'+select('AndOr',['{A}','{O}'])+field('Fid')+select('Op',['EQ','NEQ','eq'])+field('Value')+'<button type="button">delete</button></td></tr>');
            const nodes=new EditMany('Id','eformNodes','tplNode','.xd-tr'),lines=new EditMany('Id','eformLines','tplLine','.xd-tr');
            nodes.loadRowsBySys([{Id:1,Name:'first',NodeType:'N',PosX:10,PosY:20}]);
            lines.loadRowsBySys([{Id:2,CondStr:'A,EQ,1{A}B,NEQ,2',FromType:'A',Sort:'0'}]);
            const flow=new FlowMany('work',nodes,lines),menu=document.querySelector('.xf-menu'),edit=menu.querySelector('.xd-edit');
            const node={getId:()=>1,getNodeType:()=>NodeTypeEstr.Node,getName:()=>_Input.get('Name',nodes.idToRowBox(1)),setName(value){this.name=value;}};
            const line={getId:()=>2,fromNode:node,toNode:{getName:()=> 'second'},getFromType:()=> 'A',setLabel(value){this.label=value;},setFromType(value){this.fromType=value;}};
            flow.setEdit(true);flow.fnShowMenu(new MouseEvent('contextmenu',{clientX:120,clientY:90}),true,node);
            check(!menu.classList.contains('d-none')&&!edit.classList.contains('off')&&menu.style.left==='120px'&&menu.style.top==='90px','Editable node menu shows at pointer coordinates');
            edit.querySelector('i').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));check(!menu.classList.contains('d-none'),'Clicking a nested menu icon keeps the menu open');
            document.body.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));check(menu.classList.contains('d-none'),'Clicking outside closes the menu');
            flow.setEdit(false);flow.fnShowMenu(new MouseEvent('contextmenu'),false,line);check(edit.classList.contains('off'),'Read-only mode disables edit and delete');
            flow.setEdit(true);flow.fnShowMenu(new MouseEvent('contextmenu'),true,{getNodeType:()=>NodeTypeEstr.Start});check(edit.classList.contains('off'),'Start/end nodes cannot be edited via the menu');
            flow.showNodeProp(node);_Input.set('Name','renamed',document.getElementById('modalNodeProp'));flow.nowFlowItem=node;flow.onModalNodeOk();
            check(node.name==='renamed'&&_Input.get('Name',nodes.idToRowBox(1))==='renamed','Node property changes update the model and native row');
            flow.showLineProp(line);const tbody=document.querySelector('#modalLineProp tbody');
            check(tbody.children.length===2&&flow._getCondStr()==='A,EQ,1{A}B,NEQ,2','Line conditions parse as tr elements and round-trip');
            flow.onAddLineCond();check(tbody.children.length===3,'Adding a condition appends a native row');
            flow.onDeleteLineCond(tbody.lastElementChild.querySelector('button'));check(tbody.children.length===2,'Deleting a condition removes its nearest row');
            _Input.set('Value','changed',tbody.firstElementChild);flow.nowFlowItem=line;flow.onModalLineOk();
            check(_Input.get('CondStr',lines.idToRowBox(2))==='A,EQ,changed{A}B,NEQ,2'&&line.label==='A=changed && B!=2','Line property save updates hidden data and display label');
            let hides=0;const originalHide=_Obj.hide;_Obj.hide=elm=>{if(elm===menu)hides++;originalHide(elm);};
            new FlowMany('work',nodes,lines);document.body.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));_Obj.hide=originalHide;
            check(hides===1,'Recreating the flow editor does not duplicate document listeners');
            const sign=document.createElement('tbody');_Flow.showSignRows(sign,[{NodeName:'node',SignerName:'user',GetTime:'now',SignStatusName:'ok',Note:'note'}]);
            check(sign.rows.length===1&&sign.rows[0].cells.length===5,'Signature rows use native HTML insertion');
            _Flow.showSignRows(sign,[]);check(sign.children.length===0,'Signature rows clear on reload');

            document.body.insertAdjacentHTML('beforeend','<form id="roleForm"><table><tbody id="tbodyUserRole"></tbody><tbody id="tbodyRoleProg"></tbody></table></form><div id="modalUser" class="modal"><div class="modal-dialog"><div class="modal-content"><table><tbody><tr data-id="001" data-account="a" data-username="user" data-deptname="dept"><td><input type="checkbox" data-fid="_check0" checked></td></tr></tbody></table></div></div></div>');
            template('tplUserRole','<tr><td>'+field('Id')+field('UserId')+field('Account')+field('UserName')+field('DeptName')+'</td></tr>');
            template('tplRoleProg','<tr><td>'+field('Id')+'</td></tr>');template('tplUser','<tr><td>user</td></tr>');
            const role=new XgRoleVo();role.onUserModalOk();
            const roleRow=document.querySelector('#tbodyUserRole tr');check(_Input.get('UserId',roleRow)==='001'&&_Input.get('Id',roleRow)==='-1','Role selection preserves string data and initializes a native row');
            document.querySelector('#modalUser input').checked=true;role.onUserModalOk();check(document.querySelectorAll('#tbodyUserRole tr').length===1,'Role selection skips duplicate users');
            const crud=Object.create(CrudR.prototype),box=document.createElement('div');box.innerHTML='<input type="checkbox" data-fid="_check0" checked><input type="checkbox" data-fid="_check0" checked disabled>';
            const toggle=document.createElement('input');toggle.type='checkbox';crud.onCheckAll(toggle,box);
            check(!box.children[0].checked&&box.children[1].checked,'Bulk check updates enabled fields and preserves disabled ones');
            const query=document.createElement('div');query.innerHTML='<div class="x-input"><label class="x-label">Choice</label>'+select('Choice',['one','two'])+'</div><div class="x-input"><label class="x-label">Text</label>'+field('Text')+'</div>';
            _me.divRead=query;_aa[_Fun.FidAiData]={VoiceText:'voice'};await crud.callAi2();
            const payload=JSON.parse(_Ajax.last.data.data);check(JSON.stringify(payload.OptNames)==='[["one","two"],[]]','AI query option names remain aligned with fields');

            const pager=document.createElement('div'),link=document.createElement('a');document.body.append(pager,link);let clicked=0;
            link.addEventListener('click',event=>{event.preventDefault();clicked++;});const pageCalls=[];
            const page=new Page({pager,linker:link,action:'/items',pageStr:JSON.stringify({pageNo:1,pageRows:10,filterRows:200}),pageRowList:[10,20],onFind:(...args)=>pageCalls.push(args)});
            check(pager.querySelector('button').disabled&&pager.querySelector('[aria-current=page]').textContent==='1','Native pagination marks the current page and disables previous');
            Array.from(pager.querySelectorAll('button')).find(btn=>btn.textContent==='2').click();check(pageCalls[0][0]===2&&pager.querySelector('[aria-current=page]').textContent==='2','Page click updates selection and invokes callback');
            page.find({name:'test'},2);check(clicked===1&&link.getAttribute('href').includes('page=2&rows=10&filter=200'),'Page navigation uses a native anchor click');
            pager.querySelector('select').value='20';pager.querySelector('select').dispatchEvent(new Event('change'));page.find({});check(pageCalls.length===2&&link.getAttribute('href').includes('page=1&rows=20'),'Page-size change resets queries to the first page');
            const empty=document.createElement('div');new Page({pager:empty,action:'/items',pageStr:'{"filterRows":0}'});check(empty.classList.contains('d-none'),'No-result pagination hides its native container');

            const panel=document.createElement('div');panel.style.height='80px';panel.style.overflow='auto';document.body.append(panel);
            const finish=elm=>{const animation=_Dom._animations.get(elm).animation;animation.finish();animation.onfinish(new Event('finish'));};
            _Form.hideShow([panel],[]);check(_Dom._animations.get(panel).animation instanceof Animation,'Form transitions use native animations');finish(panel);check(panel.classList.contains('d-none'),'Fade-out hides the panel');
            _Form.hideShow([],[panel]);finish(panel);check(!panel.classList.contains('d-none'),'Fade-in shows the panel');
            _Dom.slideToggle(panel);finish(panel);check(panel.classList.contains('d-none')&&panel.style.height==='80px'&&panel.style.overflow==='auto','Slide collapse hides and restores inline styles');
            _Dom.slideToggle(panel);const old=_Dom._animations.get(panel).animation;_Dom.slideToggle(panel);check(old.playState==='idle','Repeated slide replaces the prior animation');finish(panel);
            check(panel.classList.contains('d-none')&&panel.style.overflow==='auto','Repeated slide ends in the requested state without leaking styles');
            const group=document.createElement('div');group.className='x-group';const groupButton=document.createElement('button');group.append(groupButton);panel.before(group);_Fun.nowElm=groupButton;_Group.toggle();finish(panel);check(!panel.classList.contains('d-none'),'Group toggle uses the current native event element');
            _Dom.fade(null,true);_Dom.slideToggle(null);check(true,'Animation helpers tolerate absent optional elements');
            document.body.textContent='PASS\n'+messages.join('\n');
        }catch(error){document.body.textContent='FAIL\n'+error.stack;}
    }
});
