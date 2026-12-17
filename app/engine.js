/* Keep inference off the main thread, so playback, the text editor and cancellation remain responsive. */
const Synth=(()=>{
 let worker=null, ready=false, task=null;
 function files(){
   const f={};
   for(const k of ['ort','enc','dec','voc']){
      const els=[...document.querySelectorAll('[data-pack="'+k+'"]')];
      if(!els.length)throw Error('模型文件还没有读完。请稍等片刻或重新打开完整的网页。');
      f[k]=els.map(el=>el.textContent).join('');
      if(f[k].length!==PACKED_LENGTHS[k])throw Error('文件没有完整保存，请重新下载后用浏览器打开。');
   }
   return f;
 }
 function disconnect(){
   if(worker)worker.terminate();
   worker=null;ready=false;
 }
 function reject(err){
   const old=task;task=null;disconnect();
   if(old)old.reject(err);
 }
 function cancel(){
   reject(new DOMException('已取消生成','AbortError'));
 }
 function start(){
   const body=document.getElementById('kernel').textContent;
   const url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
   worker=new Worker(url);URL.revokeObjectURL(url);
   worker.onerror=e=>reject(new Error(e.message||'浏览器无法启动合成模块，请在较新版本的 Safari 或 Chrome 中打开。'));
   worker.onmessageerror=()=>reject(new Error('浏览器没有读到完整的声音数据。请重新打开文件再试。'));
   worker.onmessage=({data})=>{
     if(!task)return;
     switch(data.kind){
       case 'ready':ready=true;break;
       case 'progress':task.progress?.(data.progress,data.label);break;
       case 'fail':reject(new Error(data.reason));break;
       case 'audio':{
         const done=task;task=null;done.resolve(data);break;
       }
     }
   };
 }
 function generate(chunks,profile,steps,seed,progress,reuse=false){
   if(task)throw Error('正在合成，请稍后再试。');
   return new Promise((resolve,rejectFn)=>{
     task={resolve,reject:rejectFn,progress};
     try {
       const opt=PROFILES[profile];
       if(!worker)start();
       const m=unpack64(opt.features);
       const ref=new Float32Array(m.buffer,m.byteOffset,m.byteLength/4);
       worker.postMessage({chunks,steps,seed,reuse,style:{ref,key:opt.key,ids:opt.ids,factor:opt.factor,guide:opt.guide},files:ready?null:files()},[ref.buffer]);
     }catch(e){reject(e);}
   });
 }
 return {generate,cancel,stop:disconnect};
})();
