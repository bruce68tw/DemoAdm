const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),ts=require('typescript');

/** 在未載入 jQuery 的獨立 Edge 頁面測試原生 DOM；所有檔案由專案根目錄解析。 */
module.exports=function runDOM({name,files,setup='',scripts=[],classesOnly=[],check}){
    const temp=fs.mkdtempSync(path.join(os.tmpdir(),'demoadm-'+name+'-'));
    const read=file=>{
        const bytes=fs.readFileSync(file);
        try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return new TextDecoder('big5',{fatal:true}).decode(bytes);}
    };
    const compile=(source)=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2019}}).outputText;
    const code=files.map(file=>compile(read(file))).join('\n');
    const classes=classesOnly.map(file=>{
        const source=read(file),sf=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
        return compile(sf.statements.filter(ts.isClassDeclaration).map(node=>node.getText(sf)).join('\n'));
    }).join('\n');
    const script=scripts.map(read).join('\n')+'\n'+setup+'\n'+code+'\n'+classes+'\n('+check.toString()+')();';
    const html=path.join(temp,'test.html');
    fs.writeFileSync(html,'<!doctype html><meta charset="utf-8"><style>.d-none{display:none!important}.modal{display:none}</style><body><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>');
    const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
    const result=cp.spawnSync(edge,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--virtual-time-budget=5000','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',require('url').pathToFileURL(html).href],{windowsHide:true,encoding:'utf8',timeout:25000,maxBuffer:1024*1024});
    const output=result.stdout||'';
    if(!/<body\b[^>]*>PASS/.test(output)){
        console.error(JSON.stringify({status:result.status,error:result.error?.message,stdout:output,stderr:result.stderr}));process.exitCode=1;
    }else console.log(output.replace(/<style[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]*>/g,''));
    if(path.dirname(path.resolve(temp))===path.resolve(os.tmpdir())&&path.basename(temp).startsWith('demoadm-'+name+'-')){
        try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:2});}catch{console.log('Temporary browser profile still in use:',temp);}
    }
};
