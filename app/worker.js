'use strict';
// All parameters are packaged with the page. This worker has no network backend.
const Engine=(()=>{
 const N=1024,HOP=256,half=N>>1,win=new Float64Array(N),rev=new Int32Array(N),co=new Float64Array(half),sn=new Float64Array(half);
 for(let i=0;i<N;i++){
   win[i]=.5-.5*Math.cos(2*Math.PI*i/N);
   let x=i,v=0;for(let j=0;j<10;j++){v=(v<<1)|(x&1);x>>=1;}rev[i]=v;
   if(i<half){co[i]=Math.cos(2*Math.PI*i/N);sn[i]=Math.sin(2*Math.PI*i/N);}
 }
 function restore(mag,xc,yc,frames){
   const length=(frames-1)*HOP+N;
   const y=new Float32Array(length),z=new Float32Array(length),r=new Float64Array(N),u=new Float64Array(N);
   for(let f=0;f<frames;f++){
     for(let k=0;k<=half;k++){
       const ix=k*frames+f,w=mag[ix],a=w*xc[ix],b=w*yc[ix];
       r[rev[k]]=a;u[rev[k]]=b;
       if(k>0&&k<half){r[rev[N-k]]=a;u[rev[N-k]]=-b;}
     }
     for(let m=1;m<N;m<<=1){
       const stride=half/m;
       for(let j=0;j<N;j+=m*2){
         for(let k=0;k<m;k++){
           const ii=j+k,h=ii+m,q=k*stride,real=co[q]*r[h]-sn[q]*u[h],im=sn[q]*r[h]+co[q]*u[h];
           r[h]=r[ii]-real;u[h]=u[ii]-im;r[ii]+=real;u[ii]+=im;
         }
       }
     }
     const dst=f*HOP;
     for(let i=0;i<N;i++){y[dst+i]+=win[i]*r[i]/N;z[dst+i]+=win[i]*win[i];}
   }
   for(let i=half;i<length-half;i++)y[i]/=Math.max(.00001,z[i]);
   return y.slice(half,length-half);
 }
 function noise(samples,seed){
   let state=(seed|0)||997983, x=new Float32Array(samples);
   function rand(){state^=state<<13;state^=state>>>17;state^=state<<5;return ((state>>>0)+.5)/4294967296;}
   for(let j=0;j<samples;j+=2){
     const m=Math.sqrt(-2*Math.log(rand())),a=Math.PI*2*rand();
     x[j]=m*Math.cos(a);x[j+1]=m*Math.sin(a);
   }
   return x;
 }
 const note=(p,t)=>postMessage({kind:'progress',progress:p,label:t});
 let enc,dec,voc,active=false;
 const previous=new Map();
 function remember(key,pcm){
  previous.delete(key);previous.set(key,pcm);
  if(previous.size>32)previous.delete(previous.keys().next().value);
 }
 async function init(data){
  const unzip=k=>{const src=unpack64(data[k]);data[k]=null;return fflate.gunzipSync(src);};
  ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.logLevel='warning';
  ort.env.wasm.wasmBinary=unzip('ort');
  const session=k=>ort.InferenceSession.create(unzip(k),{executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:true,enableMemPattern:false,logSeverityLevel:3});
  note(.025,'正在加载文字处理模块');
  enc=await session('enc');ort.env.wasm.wasmBinary=undefined;
  note(.06,'正在加载老师的音色');
  dec=await session('dec');
  note(.11,'正在准备音频');
  voc=await session('voc');
 }
 const tensor=(data,shape)=>new ort.Tensor('float32',data,shape);
 const ints=(ids,shape)=>new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),shape);
 const f=v=>tensor(new Float32Array([v]),[]);
 const pulse={'.':.31,',':.17,'?':.37,'!':.27,':':.21,';':.25};
 function seconds(piece,style){
   const n=piece.syll;
   const pauses=piece.punct.reduce((a,v)=>a+(pulse[v]||.18),0);
   const len=.20*n+Math.min(pauses,n*.054)+.43+(n<8?.18:0);
   return Math.min(7.75,Math.max(.84,len*style.factor));
 }
 async function say(piece,style,steps,seed,tick,force){
   const prompt=style.ref, size=prompt.length/100;
   const p=style.ids,t=piece.ids;
   const duration=force||seconds(piece,style);
   const speed=(size*(p.length+t.length)/p.length)/(size+duration*93.75);
   const inputs={tokens:ints(t,[1,t.length]),prompt_tokens:ints(p,[1,p.length]),prompt_features_len:ints([size],[]),speed:f(speed)};
   let y=(await enc.run(inputs)).text_condition;
   for(const x of Object.values(inputs))x.dispose();
   const frames=y.dims[1]-size;
   if(!(frames>2&&frames<1000))throw Error('分句过长，请在句中加一个句号再试。');
   const sp=new Float32Array(y.data.length);sp.set(prompt);
   const x=noise(y.data.length,seed);
   const state=tensor(x,y.dims),speech=tensor(sp,y.dims),gs=f(style.guide);
   let time=0;
   for(let i=1;i<=steps;i++){
    const nt=i/(steps*2-i),frame=f(time);tick((i-.86)/(steps+.25));
    const result=await dec.run({x:state,text_condition:y,speech_condition:speech,t:frame,guidance_scale:gs});
    const v=result.v.data;
    const dt=nt-time;
    for(let j=0;j<x.length;j++)x[j]+=dt*v[j];time=nt;
    result.v.dispose();frame.dispose();tick(i/(steps+.25));
   }
   const mel=new Float32Array(frames*100);
   for(let a=0;a<frames;a++)for(let b=0;b<100;b++)mel[b*frames+a]=10*x[prompt.length+a*100+b];
   state.dispose();speech.dispose();y.dispose();gs.dispose();
   const input=tensor(mel,[1,100,frames]);
   const out=await voc.run({mels:input});
   const wav=restore(out.mag.data,out.x.data,out.y.data,frames);
   for(const v of Object.values(out))v.dispose();
   input.dispose();
   const clean=Sound.condition(wav);tick(1);
   return clean;
 }
 async function work(msg){
   if(active)return;
   active=true;
   try{
    const {files,style,chunks,seed,steps,reuse}=msg;
    if(!enc||!dec||!voc){
      if(!files)throw Error('请重新打开文件，让模型重新加载。');
      await init(files);postMessage({kind:'ready'});
    }
    const cap=files ? .12 : 0;
    const acc=[],times=[];
    const ids=chunks.map(piece=>[style.key,steps,piece.syll,piece.ids.join('.')].join('/'));
    const existing=ids.map(key=>reuse&&chunks.length>1?previous.get(key):null);
    const costs=chunks.map((piece,i)=>existing[i]?.length ? .01 : seconds(piece,style)+style.ref.length/9375);
    const total=costs.reduce((a,b)=>a+b,0);
    let start=0,time=0;
    for(let i=0;i<chunks.length;i++){
     const part=chunks[i];
     const tick=v=>note(cap+(.99-cap)*(start+v*costs[i])/total,chunks.length>1?'正在合成第 '+(i+1)+' / '+chunks.length+' 段':'正在合成语音');
     const nonce=(seed+Math.imul(0x9e3779b9,i))>>>0;
     let pcm=existing[i]||await say(part,style,steps,nonce,tick);
     if(pcm.length/Sound.sr<part.syll*.097){
       note(cap+(.99-cap)*start/total,'正在重读这一段');
       pcm=await say(part,style,steps,nonce^0xaffec710,tick,Math.min(8,seconds(part,style)*1.08));
     }
     if(pcm.length/Sound.sr<part.syll*.08)throw Error('这一段读得太短，试试分行或补上标点。');
     remember(ids[i],pcm);
     times.push({start:time,end:time+pcm.length/24000,display:part.display});
     acc.push(pcm);time+=pcm.length/24000;
     if(i+1<chunks.length){
       const pad=part.longBreak ? .83 : part.br ? .42 : part.tail==='?' ? .23 : part.tail===',' ? .055 : .14;
       const extra=Sound.gap(pad);acc.push(extra);time+=extra.length/24000;
     }
     start+=costs[i];
    }
    const raw=Sound.join([Sound.gap(.028),...acc,Sound.gap(.055)]);
    postMessage({kind:'audio',raw,times},[raw.buffer]);
   }catch(e){postMessage({kind:'fail',reason:String(e.message||e).slice(0,380)});}
   finally{active=false;}
 }
 return {work,restore,seconds,noise};
})();
self.onmessage=e=>Engine.work(e.data);
