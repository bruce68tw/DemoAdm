// 從專案根目錄執行：node tests/modal-voice.dom.cjs；錄音與網路均使用替身，不啟用麥克風。
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),ts=require('typescript');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'demoadm-modal-voice-'));
const files=['ExtHtmlElm','_Obj','_Docu','_Btn','_Modal','ModalVoice'];
const code=files.map(name=>ts.transpileModule(fs.readFileSync('_src/tsBase/svc/'+name+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2019}}).outputText).join('\n');
async function checks(){
    const messages=[],fetches=[],streams=[],recorders=[],errors=[],programs=[],ai=[];
    const check=(value,message)=>{if(!value)throw Error(message);messages.push(message);};
    const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
    const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
    const stream=()=>{const track={stops:0,stop(){this.stops++;}};const value={track,getTracks:()=>[track]};streams.push(value);return value;};
    let permission=async()=>stream(), response={IsQuery:'1',ProgName:'Test'},fetchImpl=async()=>({json:async()=>response});
    let clock=100000;const intervals=new Map();let intervalId=0;
    const realNow=Date.now;Date.now=()=>clock;
    window.setInterval=fn=>{intervals.set(++intervalId,fn);return intervalId;};window.clearInterval=id=>intervals.delete(id);
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:options=>permission(options)}});
    window.MediaRecorder=class {
        constructor(stream){this.stream=stream;this.state='inactive';this.mimeType='audio/webm';recorders.push(this);}
        start(period){this.period=period;this.state='recording';}
        stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob(['last'],{type:this.mimeType})});this.onstop?.();});}
        chunk(value){this.ondataavailable?.({data:new Blob([value],{type:this.mimeType})});}
    };
    window.fetch=async(url,options)=>{fetches.push({url,options});return fetchImpl(url,options);};
    window._Ajax={resultToErrMsg:value=>value.ErrorMsg??''};window._Str={notEmpty:value=>value!==''};
    window._Tool={msg:value=>errors.push(value)};window._Leftmenu={clickByName:value=>programs.push(value)};window._Fun={setAiData:value=>ai.push(value)};
    try{
        document.body.innerHTML='<div class="modal x-voice" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button class="x-btn-rec btn-primary">開始錄音</button><span class="x-timer"></span><span class="x-status"></span></div></div></div>';
        const voice=new ModalVoice(),modal=document.querySelector('.x-voice'),btn=modal.querySelector('button'),status=modal.querySelector('.x-status'),timer=modal.querySelector('.x-timer');
        const converted=[];voice.toWavA=async blob=>{converted.push(blob);return new Blob(['wav'],{type:'audio/wav'});};
        check(typeof window.$==='undefined','No jQuery loaded');
        check(status.getAttribute('role')==='status' && status.getAttribute('aria-live')==='polite','Status accessibility attributes use native DOM');
        voice.showVoice('/voice/cmd');
        check(voice.isOpen && modal.classList.contains('show') && timer.textContent==='00:00','Native Bootstrap show event opens and initializes recording UI');
        check(streams.length===0,'Opening the modal does not request microphone access');
        btn.click();await flush();
        check(voice.recording && !btn.disabled && btn.classList.contains('btn-danger') && btn.textContent==='結束錄音','Native button click starts recording and updates controls');
        clock+=65000;for(const tick of intervals.values())tick();check(timer.textContent==='01:05','Native timer updates elapsed minutes and seconds');
        recorders.at(-1).chunk('first');btn.click();await flush();
        check(converted.length===1 && converted[0].size===9,'Stopping combines all chunks including the final dataavailable event');
        check(fetches.length===1 && fetches[0].url==='/voice/cmd' && fetches[0].options.credentials==='same-origin','Recording uploads once to the supplied URL');
        const body=fetches[0].options.body,audio=body.get('audio');
        check(audio.name==='voice.wav' && audio.type==='audio/wav' && body.get('__RequestVerificationToken')==='token-001','Upload uses WAV multipart data and native CSRF lookup');
        check(programs[0]==='Test' && ai.length===1 && !voice.isOpen,'Success preserves AI context, navigation and modal close');
        check(streams.every(value=>value.track.stops>0) && intervals.size===0 && !btn.disabled && btn.textContent==='開始錄音','Success releases tracks and timers and restores the button');
        voice.showVoice('/voice/cmd');await voice.startRecA();recorders.at(-1).chunk('discard');const count=fetches.length;
        _Modal.hide(modal);await flush();
        check(!voice.recording && streams.at(-1).track.stops>0 && fetches.length===count,'Closing during recording stops tracks and discards the audio');
        const waiting=deferred();permission=()=>waiting.promise;voice.showVoice('/voice/cmd');const pending=voice.startRecA();
        check(btn.disabled && voice.pending,'Pending microphone permission disables the button');
        _Modal.hide(modal);const late=stream();waiting.resolve(late);await pending;
        check(late.track.stops>0 && !voice.recording && !btn.disabled,'Permission granted after close is discarded and released');
        permission=async()=>{throw new DOMException('denied','NotAllowedError');};voice.showVoice('/voice/cmd');await voice.startRecA();
        check(status.classList.contains('text-danger') && status.textContent.includes('權限') && !btn.disabled,'Permission failure shows text and restores controls');_Modal.hide(modal);
        permission=async()=>stream();voice.showVoice('/voice/cmd');await voice.startRecA();window.dispatchEvent(new Event('pagehide'));await flush();
        check(!voice.isOpen && streams.at(-1).track.stops>0 && fetches.length===count,'Leaving the page stops recording without uploading');_Modal.hide(modal);
        voice.showVoice('/voice/cmd');await voice.startRecA();recorders.at(-1).onerror();await flush();
        check(!voice.recording && !btn.disabled && streams.at(-1).track.stops>0 && status.classList.contains('text-danger'),'Recorder errors release tracks and restore controls');_Modal.hide(modal);
        voice.showVoice('/voice/cmd');await voice.startRecA();recorders.at(-1).ondataavailable({data:new Blob([new Uint8Array(10*1024*1024+1)])});await flush();
        check(!voice.recording && status.textContent.includes('10 MB') && !btn.disabled,'Oversized recordings are discarded safely');_Modal.hide(modal);
        fetchImpl=async()=>{throw Error('network failure');};voice.showVoice('/voice/cmd');await voice.startRecA();await voice.onStartRecA();await flush();
        check(!voice.uploading && !btn.disabled && status.classList.contains('text-danger'),'Upload failure restores the button for retry');_Modal.hide(modal);
        fetchImpl=async()=>({json:async()=>({ErrorMsg:'server error'})});voice.showVoice('/voice/cmd');await voice.startRecA();await voice.onStartRecA();await flush();
        check(errors.at(-1)==='server error' && !voice.uploading && !btn.disabled,'Server errors preserve the existing message flow');_Modal.hide(modal);
        let signal;fetchImpl=async(url,options)=>{signal=options.signal;return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError'))));};
        voice.showVoice('/voice/cmd');await voice.startRecA();await voice.onStartRecA();await flush();check(voice.uploading && btn.disabled,'Upload in progress prevents a second recording');
        _Modal.hide(modal);await flush();check(signal.aborted && !voice.uploading && !btn.disabled,'Closing during upload aborts the request and restores controls');
        voice.toWavA=async()=>{throw new RangeError('too large');};voice.showVoice('/voice/cmd');await voice.startRecA();await voice.onStartRecA();await flush();
        check(status.textContent.includes('WAV') && !voice.uploading && !btn.disabled,'WAV conversion failure restores controls');_Modal.hide(modal);
        voice.stopRec();voice.stopRec();check(intervals.size===0,'Repeated stop is safe and leaves no timers');
        modal.remove();const missing=new ModalVoice();missing.showVoice('/missing');await missing.startRecA();missing.stopRec();check(!missing.recording,'Missing optional modal is handled safely');
        Date.now=realNow;document.body.textContent='PASS\n'+messages.join('\n');
    }catch(error){Date.now=realNow;document.body.textContent='FAIL\n'+error.stack;}
}
const script=fs.readFileSync('_src/jsLib/bootstrap.bundle-5.2.3.min.js','utf8')+'\n'+code+'\n('+checks.toString()+')();';
const html=path.join(temp,'test.html');
fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><meta name="csrf-token" content="token-001"><style>.modal{display:none}</style><body><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>');
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const result=cp.spawnSync(edge,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--virtual-time-budget=5000','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',require('url').pathToFileURL(html).href],{windowsHide:true,encoding:'utf8',timeout:25000,maxBuffer:1024*1024});
const output=result.stdout||'';
if(!/<body\b[^>]*>PASS/.test(output)){console.error(JSON.stringify({status:result.status,error:result.error?.message,stdout:output,stderr:result.stderr}));process.exitCode=1;}else console.log(output.replace(/<style[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]*>/g,''));
if(path.dirname(path.resolve(temp))===path.resolve(os.tmpdir())&&path.basename(temp).startsWith('demoadm-modal-voice-')){try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:2});}catch{console.log('Temporary browser profile still in use:',temp);}}
