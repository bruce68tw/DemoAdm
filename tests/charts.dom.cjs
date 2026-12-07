// npm run build 後以頁面自行載入的 ext 資產測試 SVG 圖表與 PJAX 清理。
const fs=require('fs');
const chartScript=fs.readFileSync('wwwroot/ext/frappe-charts-2.3.0.min.js','utf8');
const chartCss=fs.readFileSync('wwwroot/ext/frappe-charts-2.3.0.min.css','utf8');
if(fs.readFileSync('wwwroot/lib.min.css','utf8').includes('.graph-svg-tip'))throw Error('Frappe CSS must not be in shared lib.min.css');
if(fs.readFileSync('wwwroot/base.min.js','utf8').includes('Undefined chart type:'))throw Error('Frappe implementation must not be in shared base.min.js');
require('./dom-runner.cjs')({
    name:'charts',files:[],scripts:['wwwroot/lib.min.js','wwwroot/base.min.js'],
    setup:'const optionalChartScript='+JSON.stringify(chartScript)+';const optionalChartCss='+JSON.stringify(chartCss)+';',
    check:function(){
        const messages=[];
        const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
        try{
            const section=document.createElement('section');document.body.append(section);
            const makeBox=()=>{const box=document.createElement('div');box.style.width='640px';section.append(box);return box;};
            check(typeof window['frappe-charts']==='undefined','Shared scripts do not load Frappe Charts');
            const missingBox=makeBox();missingBox.textContent='original';let missing=false;
            try{_Chart.line(missingBox,{labels:['a'],values:[1]});}catch(error){missing=error.message.includes('/ext/frappe-charts-2.3.0.min.js');}
            check(missing&&missingBox.textContent==='original','Missing dependency reports its ext path without mutating the container');
            const style=document.createElement('style');style.textContent=optionalChartCss;document.head.append(style);
            const script=document.createElement('script');script.textContent=optionalChartScript;document.head.append(script);
            check(typeof window['frappe-charts']?.Chart==='function','Page loads Frappe Charts after shared bundles');
            for(const method of ['line','hbar','pie','doughnut','groupLine','groupBar']){
                const box=makeBox();const dto={title:'中文統計',labels:['甲','乙'],values:[3,1],options:{animate:false}};
                if(method.startsWith('group'))dto.datasets=[{name:'第一組',values:[3,1]},{name:'第二組',values:[2,4]}];
                const chart=_Chart[method](box,dto);
                check(!!box.querySelector('svg')&&!/NaN|Infinity/.test(box.innerHTML),method+' renders a valid SVG');
                if(method==='hbar')check(!!box.querySelector('.horizontal-bars'),'Horizontal bars use the horizontal renderer');
                if(method.startsWith('group'))check(chart.data.datasets.length===2,'Grouped charts keep both datasets');
                if(method==='pie'||method==='doughnut'){
                    const slice=box.querySelector(method==='pie'?'.pie-path':'.donut-path');
                    check(!!slice,'Slice is available');
                    slice.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:100,clientY:100}));
                    const tooltip=box.querySelector('.graph-svg-tip');
                    check(tooltip.textContent.includes('75')&&tooltip.textContent.includes('3'),method+' tooltip shows value and percentage');
                    chart.update({labels:['甲','乙'],datasets:[{name:'更新',values:[1,1]}]});
                    const updated=box.querySelector(method==='pie'?'.pie-path':'.donut-path');
                    updated.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:100,clientY:100}));
                    check(tooltip.textContent.includes('50'),method+' tooltip recalculates percentage after update');
                }
                const observer=chart.resizeObserver;
                let disconnected=false;const disconnect=observer.disconnect.bind(observer);observer.disconnect=()=>{disconnected=true;disconnect();};
                chart.destroy();chart.destroy();
                check(disconnected&&!box.querySelector('svg'),method+' destroy disconnects observer and clears SVG');
            }
            const repeat=makeBox();const first=_Chart.line(repeat,{labels:['a'],values:[1]});
            let destroyed=false;const destroy=first.destroy;first.destroy=()=>{destroyed=true;destroy();};
            _Chart.line(repeat,{labels:['b'],values:[2]});
            check(destroyed&&repeat.querySelectorAll('svg').length===1,'Redrawing a container destroys its previous chart');
            const outside=document.createElement('div');outside.style.width='640px';document.body.append(outside);
            const retained=_Chart.line(outside,{labels:['a'],values:[1]});
            _Pjax.init('section');section.dispatchEvent(new CustomEvent('mypjax:beforeReplace',{bubbles:true}));
            check(!section.querySelector('svg')&&!!outside.querySelector('svg'),'PJAX destroys only charts within the replaced section');
            _Chart.line(repeat,{labels:['returned'],values:[2]});
            check(!!repeat.querySelector('svg'),'Returning to a page can initialize its chart again');
            _Chart.destroyWithin(section);retained.destroy();MyPjax.destroy();
            const canvas=document.createElement('canvas');let rejected=false;
            try{_Chart.line(canvas,{labels:[],values:[]});}catch(error){rejected=error.message.includes('div');}
            check(rejected,'Legacy canvas receives a clear migration error');
            document.body.textContent='PASS\n'+messages.join('\n');
        }catch(error){document.body.textContent='FAIL\n'+error.stack;}
    }
});
