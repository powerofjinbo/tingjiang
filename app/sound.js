/* Local 24 kHz signal processing. */
const Sound=(()=>{
  'use strict';
  const sr=24000;
  function join(pieces) {
    let raw=new Float32Array(pieces.reduce((n,v)=>n+v.length,0)),a=0;
    for(const v of pieces){raw.set(v,a);a+=v.length;}
    return raw;
  }
  function envelope(samples,stride=240) {
    const result=new Float32Array(Math.ceil(samples.length/stride));
    for(let i=0;i<result.length;i++){
      let v=0,stop=Math.min(samples.length,(i+1)*stride);
      for(let k=i*stride;k<stop;k++)v+=samples[k]*samples[k];
      result[i]=Math.sqrt(v/stride);
    }
    return result;
  }
  function condition(raw) {
    // Remove DC and subsonic motion. Keep short inhalations, trim silence outside the utterance.
    let x=new Float32Array(raw.length),last=0,lastY=0;
    for(let i=0;i<raw.length;i++){
      if(!Number.isFinite(raw[i]))throw Error('这次生成没有成功，请换个说法或选择另一种语气再试。');
      lastY=raw[i]-last+0.988*lastY;last=raw[i];x[i]=lastY;
    }
    const energy=envelope(x),sorted=energy.slice().sort();
    const anchor=sorted[Math.floor(.90*sorted.length)];
    if(anchor<.0004)throw Error('没有检测到完整人声。试试把短词放进一句话里。');
    const gate=Math.max(.00085,anchor*.055);
    let start=0,stop=energy.length-1;
    while(start<stop&&energy[start]<gate)start++;
    while(stop>start&&energy[stop]<gate)stop--;
    const first=Math.max(0,start-14),end=Math.min(energy.length,stop+20);
    // Reduce long empty gaps within one sentence. Never edit the spoken portions.
    const sections=[];let prev=first;
    for(let i=start;i<=stop;i++){
      if(energy[i]>=anchor*.03)continue;
      let j=i+1;
      while(j<stop&&energy[j]<anchor*.03)j++;
      if(j-i>80){sections.push(x.slice(prev*240,(i+31)*240)); prev=j-31;}
      i=j-1;
      if(j>=stop)break;
    }
    sections.push(x.slice(prev*240,end*240));
    let longest=0,active=0,count=0;
    for(const v of sections){
      const n=Math.min(Math.round(.012*sr),v.length>>1);
      for(let i=0;i<n;i++){
        const weight=.5-.5*Math.cos(Math.PI*i/n);
        v[i]*=weight;v[v.length-1-i]*=weight;
      }
      for(const a of v)longest=Math.max(longest,Math.abs(a));
      for(const a of envelope(v)){if(a>anchor*.14){active+=a*a;count++;}}
    }
    const gain=Math.min(.134/Math.sqrt(active/Math.max(1,count)),1.36/Math.max(longest,.0001),14);
    const out=join(sections);
    for(let j=0;j<out.length;j++){
      const v=out[j]*gain,b=Math.abs(v);
      out[j]=b<.73?v:Math.sign(v)*(.73+.215*Math.tanh((b-.73)/.215));
    }
    return out;
  }
  // Waveform-similarity overlap-add. Adjust speaking rate without transposing the voice.
  function pace(input,rate) {
    if(!rate||Math.abs(rate-1)<.004||input.length<2200)return input;
    const hop=540,span=2*hop,search=270;
    const end=Math.round(input.length/rate);
    const out=new Float32Array(end+span);
    const fade=new Float32Array(hop);
    for(let i=0;i<hop;i++)fade[i]=.5-.5*Math.cos(i*Math.PI/hop);
    out.set(input.subarray(0,span));
    let sourcePrev=0;
    for(let dst=hop;dst+hop<end;dst+=hop){
      const want=Math.round(dst*rate);
      const lo=Math.max(sourcePrev+60,want-search,0);
      const hi=Math.min(input.length-hop-1,want+search);
      if(hi<=lo){
        const from=Math.min(input.length-1,sourcePrev+hop);
        for(let i=0;i<end-dst&&from+i<input.length;i++)out[dst+i]=input[from+i];
        break;
      }
      let best=Math.min(Math.max(want,lo),hi),mx=-Infinity,aa=1e-9;
      for(let i=0;i<hop;i+=4)aa+=out[dst+i]*out[dst+i];
      const check=q=>{
        let ab=0,bb=1e-9;
        for(let i=0;i<hop;i+=4){
          const r=input[q+i];ab+=r*out[dst+i];bb+=r*r;
        }
        const v=ab/Math.sqrt(aa*bb)-.052*Math.abs(q-want)/search;
        if(v>mx){best=q;mx=v;}
      };
      for(let q=lo;q<=hi;q+=4)check(q);
      const trial=best;
      for(let q=Math.max(lo,trial-3);q<=Math.min(hi,trial+3);q++)check(q);
      for(let i=0;i<hop;i++)out[dst+i]+=fade[i]*(input[best+i]-out[dst+i]);
      out.set(input.subarray(best+hop,best+span),dst+hop);sourcePrev=best;
    }
    const result=out.slice(0,end);
    for(let i=0;i<Math.min(216,end);i++)result[end-1-i]*=i/216;
    return result;
  }
  function wave(samples,isRef=false){
    const enc=new TextEncoder();
    const fields=isRef?[['INAM','课堂录屏原声节选'],['ICMT','Original lecture excerpt.']]:[['INAM','听讲 · AI 合成语音'],['ISFT','Tingjiang / ZipVoice'],['ICMT','AI-generated voice simulation. Not a recording of the speaker. 本音频为人工智能合成。']];
    const meta=fields.map(([k,v])=>[k,enc.encode(v+'\0')]);
    const infoSize=4+meta.reduce((n,[k,v])=>n+8+v.length+(v.length%2),0);
    const size=samples.length*2;
    const ab=new ArrayBuffer(44+size+8+infoSize),b=new Uint8Array(ab),d=new DataView(ab);
    function tag(i,t){b.set(enc.encode(t),i);}
    const u16=(i,n)=>d.setUint16(i,n,true),u32=(i,n)=>d.setUint32(i,n,true);
    tag(0,'RIFF');u32(4,ab.byteLength-8);tag(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);u32(24,sr);u32(28,sr*2);u16(32,2);u16(34,16);
    tag(36,'data');u32(40,size);
    for(let i=0;i<samples.length;i++)d.setInt16(44+2*i,Math.max(-32767,Math.min(32767,Math.round(samples[i]*32767))),true);
    let off=44+size;tag(off,'LIST');u32(off+4,infoSize);tag(off+8,'INFO');off+=12;
    for(const [key,v] of meta){tag(off,key);u32(off+4,v.length);b.set(v,off+8);off+=8+v.length+(v.length%2);}
    return new Blob([ab],{type:'audio/wav'});
  }
  function fromPCM(a){
    const p=new DataView(a.buffer,a.byteOffset,a.byteLength),x=new Float32Array(a.length/2);
    for(let i=0;i<x.length;i++)x[i]=p.getInt16(i*2,true)/32768;
    return x;
  }
  function gap(a){return new Float32Array(Math.round(a*sr));}
  return {sr,join,envelope,condition,pace,wave,fromPCM,gap};
})();
