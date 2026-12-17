/* Self-contained QuickTime export. Never capture a microphone or the display.
   Where an AVC encoder isn't available, create independent JPEG frames.
   The sound track is uncompressed 16-bit big-endian mono PCM. */
const Movie=(()=>{
 'use strict';
 const bytes=n=>new Uint8Array(n);
 function u16(...v){let b=bytes(2*v.length),a=new DataView(b.buffer);v.forEach((x,i)=>a.setUint16(2*i,x));return b;}
 function u32(...v){let b=bytes(4*v.length),a=new DataView(b.buffer);v.forEach((x,i)=>a.setUint32(4*i,x));return b;}
 const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
 const size=arr=>arr.reduce((n,b)=>n+(b.byteLength??b.size),0);
 function join(...v){let b=bytes(size(v)),off=0;for(const p of v){b.set(p,off);off+=p.byteLength;}return b;}
 const atom=(id,...v)=>join(u32(8+size(v)),ascii(id),...v);
 const full=(id,flags,...v)=>atom(id,u32(flags),...v);
 function pascal(s,len){const b=bytes(len||s.length+1);b[0]=Math.min(s.length,b.length-1);b.set(ascii(s.slice(0,b[0])),1);return b;}
 function mux(images,audio,w,h,rate,info,sync){
  const fps=rate,frames=images.length,units=Sound.sr,step=units/fps,len=audio.length;
  const pcm=bytes(len*2),v=new DataView(pcm.buffer);
  for(let i=0;i<len;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,audio[i]))*32767));
  const ftyp=atom('ftyp',ascii('qt  '),u32(0),ascii('qt  '));
  const matrix=u32(65536,0,0,0,65536,0,0,0,0x40000000);
  const mvhd=full('mvhd',0,u32(0,0,units,len,65536),u16(256),bytes(10),matrix,bytes(24),u32(3));
  const imgLen=size(images),hsize=imgLen+pcm.byteLength+8;
  if(hsize>=0xffffffff)throw Error('片段过长，请分段试试。');
  function track(video,index,offset){
   const tkhd=full('tkhd',15,u32(0,0,index,0,len),bytes(8),u16(0,0,video?0:256,0),matrix,u32(video?w*65536:0,video?h*65536:0));
   const media=full('mdhd',0,u32(0,0,units,len),u16(0,0));
   const handler=full('hdlr',0,ascii('mhlr'+(video?'vide':'soun')+'appl'),bytes(8),pascal(video?'AI Illustration':'AI Voice'));
   const hdr=video?full('vmhd',1,u16(64,32768,32768,32768)):full('smhd',0,u16(0,0));
   const dhlr=full('hdlr',0,ascii('dhlralisappl'),bytes(8),pascal('Data handler'));
   const dinf=atom('dinf',full('dref',0,u32(1),full('alis',1)));
   const desc=video?
    atom(info?'avc1':'jpeg',bytes(6),u16(1,0,0),ascii('appl'),u32(0,1023),u16(w,h),u32(72*65536,72*65536,0),u16(1),pascal(info?'H.264':'Photo - JPEG',32),u16(24,65535),info?atom('avcC',info):bytes(0)):
    atom('twos',bytes(6),u16(1,0,0),u32(0),u16(1,16,0,0),u32(65536*units));
   const stsd=full('stsd',0,u32(1),desc);
   const stts=full('stts',0,video?(frames>1&&len!==step*frames?u32(2,frames-1,step,1,len-(frames-1)*step):u32(1,frames,frames===1?len:step)):u32(1,len,1));
   const stss=video&&info?full('stss',0,u32(sync.length,...sync)):bytes(0);
   const stsc=full('stsc',0,u32(1,1,video?frames:len,1));
   const stsz=full('stsz',0,video?u32(0,frames,...images.map(f=>f.size??f.byteLength)):u32(2,len));
   const stco=full('stco',0,u32(1,offset));
   const stbl=atom('stbl',stsd,stts,stss,stsc,stsz,stco);
   const minf=atom('minf',hdr,dhlr,dinf,stbl);
   return atom('trak',tkhd,atom('mdia',media,handler,minf));
  }
  const comment='AI-generated narration and illustrated gestures. Tingjiang / ZipVoice.';
  const udta=atom('udta',atom('\xa9cmt',u16(comment.length,0),ascii(comment)));
  const head=start=>atom('moov',mvhd,track(true,1,start),track(false,2,start+imgLen),udta);
  const offset=ftyp.length+head(0).length+8;
  return new Blob([ftyp,head(offset),u32(hsize),ascii('mdat'),...images,pcm],{type:'video/quicktime'});
 }
 async function render(t,choice,signal,progress){
  const src=Sound.pace(t.raw,t.speed),plan=Lecture.makePlan(t,choice);
  const check=()=>{if(signal.aborted)throw new DOMException('已取消','AbortError');};
  const c=document.createElement('canvas'),studio=Lecture.mount(c);
  let images=[],sync=[],info=null,fail=null,lastTime=0;
  function paint(t){
   const f=plan.frame(t);studio(f.q,f.vol,f.t,f.energy);Lecture.titleCard(c,f,t,plan.duration);
  }
  const stepProgress=async(a,b)=>{
   check();
   if(performance.now()-lastTime>90||!a){
    lastTime=performance.now();progress(a,b);
    await new Promise(r=>setTimeout(r,0));
   }
  };
  const opts={codec:'avc1.42E01F',width:1280,height:720,bitrate:3250000,framerate:24,latencyMode:'realtime',avc:{format:'avc'}};
  let encoder;
  if(typeof VideoEncoder==='function'&&typeof VideoFrame==='function'){
   try{
    const ok=await VideoEncoder.isConfigSupported(opts);check();
    if(ok.supported){
     c.width=1280;c.height=720;
     encoder=new VideoEncoder({output(chunk,metadata){
       const cfg=metadata?.decoderConfig?.description;
       if(cfg)info=new Uint8Array(cfg).slice();
       const data=bytes(chunk.byteLength);chunk.copyTo(data);
       images.push(data);
       if(chunk.type==='key')sync.push(images.length);
      },error(e){fail=e;}});
     encoder.configure(opts);
     const n=Math.ceil(src.length*24/Sound.sr);
     for(let i=0;i<n;i++){
      await stepProgress(i,n);if(fail)throw fail;
      paint(i/24);const frame=new VideoFrame(c,{timestamp:Math.round(i*1e6/24),duration:Math.round(1e6/24)});
      try{encoder.encode(frame,{keyFrame:i%48===0});}finally{frame.close();}
      if(encoder.encodeQueueSize>7)await encoder.flush();
     }
     await encoder.flush();check();
     if(info&&images.length===n&&sync[0]===1)return mux(images,src,c.width,c.height,24,info,sync);
    }
   }catch(e){check();}
   finally{if(encoder&&encoder.state!=='closed')encoder.close();}
  }
  // A JPEG track is larger but needs no optional video codec in the browser.
  check();images=[];sync=[];info=null;
  const rate=20,n=Math.ceil(src.length*rate/Sound.sr);
  c.width=960;c.height=540;
  for(let i=0;i<n;i++){
   await stepProgress(i,n);paint(i/rate);
   const img=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.89));
   if(!img||img.type!=='image/jpeg')throw Error('当前浏览器无法生成视频，请换用较新的 Safari 或 Chrome。');
   images.push(img);
  }
  check();return mux(images,src,c.width,c.height,rate,null,sync);
 }
 return {render};
})();
