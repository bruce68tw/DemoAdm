// 先建置 gulp jsLib tsBase，再驗證實際 bundle 在未載入 jQuery 時可初始化。
require('./dom-runner.cjs')({
    name:'bundles',files:[],scripts:['wwwroot/lib.min.js','wwwroot/base.min.js'],
    check:function(){
        const messages=[];
        const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
        try{
            check(typeof window.$==='undefined'&&typeof window.jQuery==='undefined','Production bundles do not load jQuery');
            const input=document.createElement('input');input.value='20261206';document.body.append(input);input.mask('####/##/##');
            check(input.value==='2026/12/06','Production base bundle exposes the native mask');
            const button=document.createElement('button');button.dataset.onclick='_vo.onBundleClick';let clicks=0;
            _vo.onBundleClick=()=>clicks++;document.body.append(button);_Fun.setEvent();button.click();check(clicks===1&&_Fun.getMe()===button,'Production event delegation works without jQuery');
            const table=document.createElement('table');table.innerHTML='<thead><tr><th>Name</th></tr></thead>';document.body.append(table);
            const dt=new DataTable(table,{data:[{Name:'test'}],columns:[{data:'Name'}],paging:false,searching:false,info:false});
            check(table.querySelector('tbody').textContent.includes('test'),'DataTables 3 renders without jQuery');dt.destroy();
            const editor=document.createElement('div');document.body.append(editor);const quill=new Quill(editor,{theme:'snow'});quill.setText('test');
            check(quill.getText().trim()==='test','Quill initializes and edits text without jQuery');
            const date=document.createElement('input');document.body.append(date);const picker=new Datepicker(date);picker.setDate(new Date(2026,11,6));
            check(picker.getDate().getFullYear()===2026,'Datepicker initializes without jQuery');picker.destroy();
            const form=document.createElement('form');const field=document.createElement('input');field.id='bundleField';form.append(field);document.body.append(form);
            const validator=new JustValidate(form);validator.addField('#bundleField',[{rule:'required'}]);check(!!validator,'JustValidate initializes without jQuery');validator.destroy();
            const canvas=document.createElement('canvas');document.body.append(canvas);const chart=new Chart(canvas,{type:'bar',data:{labels:['one'],datasets:[{data:[1]}]},options:{responsive:false,animation:false}});
            check(chart.data.datasets[0].data[0]===1,'Chart initializes without jQuery');chart.destroy();
            check(Mustache.render('{{value}}',{value:'ok'})==='ok'&&dayjs('2026-12-06').format('YYYY/MM/DD')==='2026/12/06','Template and date utilities remain available');
            document.body.textContent='PASS\n'+messages.join('\n');
        }catch(error){document.body.textContent='FAIL\n'+error.stack;}
    }
});
