(()=>{
'use strict';
const $=id=>document.getElementById(id);
const all=sel=>Array.from(document.querySelectorAll(sel));
const btnIcon=key=>'<svg class="ic" aria-hidden="true"><use href="#i-'+key+'"/></svg>';
const useIcon=(el,key)=>el.querySelector('use').setAttribute('href','#i-'+key);
const sec=t=>String(Math.floor(Math.max(0,t)/60)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,t)%60)).padStart(2,'0');
const fmt=t=>t.toFixed(2)+'×';
function element(tag,cls='',txt=''){
  const d=document.createElement(tag);if(cls)d.className=cls;if(txt)d.textContent=txt;return d;
}
const demoTexts=[
 '同学们好，今天咱们讲一个特别有意思的故事。',
 '这个故事，跟谁有关系呢？跟刘备有关系。',
 '大家注意啊，最关键的，就是这两个字。'
];
const seeded=[
 [demoTexts[0],27513893],[demoTexts[1],15979821],[demoTexts[2],8951741],
 ['大家好！',1236547],['你好，我是你的老师。',154443],['好。',12573369],
 ['咱们今天先看一看地图。为什么要先看地图呢？\n这个地方有一条河，大家注意，河的两岸地势有什么不同？',48551298],
 ['请翻到第38页，咱们再重[chong2]复一遍。',532412],['提起诸葛亮，你最先想到的是哪件事呢？',12771373]
];
const text=$('text'),speaker=$('audio'),reference=$('reference'),modal=$('modal'),body=$('dBody'),play=$('play'),seek=$('seek'),canvas=$('wave');
const motionOff=window.matchMedia('(prefers-reduced-motion: reduce)');
let profile=0,rate=1,steps=4,busy=false,loaded=false,attempt=0,showing=null;
let roster=[],history=[],timer,raflock,mediaLinks=[],activeRef=-1,previewUrl,selectedNote=0;
const msg=txt=>{clearTimeout(timer);$('toast').textContent=txt;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2800);};
const fail=txt=>{$('error').hidden=!txt;$('error').textContent=txt||'';};
const profEls=[];
function showProfile(index,leaveAudio=false){
 if(!leaveAudio)stopRef();
 profile=index;
 profEls.forEach((row,i)=>{row.classList.toggle('on',i===index);row.querySelector('.pick').setAttribute('aria-pressed',String(i===index));});
 renderButton();
}
function buildProfiles(){
 PROFILES.forEach((p,i)=>{
  const row=element('div','prof'),select=element('button','pick');
  select.innerHTML='<span class="dot"></span><span><b>'+p.label+'</b><small>'+p.sub+'</small></span>';
  select.setAttribute('aria-label','选择'+p.label);select.onclick=()=>showProfile(i);
  const listen=element('button','refplay');
  listen.title='听原声 · '+p.time+'\n'+p.quote;listen.setAttribute('aria-label','试听'+p.label+'原声，录屏 '+p.time);
  listen.innerHTML=btnIcon('play');listen.onclick=()=>listenTo(i);
  row.append(select,listen);$('profiles').append(row);profEls.push(row);
 });
}
function stopRef(){
 reference.pause();activeRef=-1;refreshRef();
}
function refreshRef(){
 profEls.forEach((el,i)=>{
  const b=el.querySelector('.refplay'),on=i===activeRef&&!reference.paused;
  b.classList.toggle('playing',on);useIcon(b,on?'stop':'play');
  b.setAttribute('aria-label',on?'停止原声':'试听'+PROFILES[i].label+'原声，录屏 '+PROFILES[i].time);
 });
}
async function listenTo(index){
 if(activeRef===index&&!reference.paused){stopRef();return;}
 speaker.pause();stopRef();activeRef=index;
 const p=PROFILES[index];
 if(!roster[index]){
  const wav=Sound.wave(Sound.fromPCM(unpack64(p.audio)),true);
  roster[index]=URL.createObjectURL(wav);
 }
 reference.src=roster[index];
 try{await reference.play();refreshRef();}catch(e){if(e.name!=='AbortError')msg('无法播放原声，请在浏览器中打开完整文件。');}
}
reference.onended=stopRef;reference.onplaying=refreshRef;reference.onpause=refreshRef;
function setQuality(n){
 steps=n;
 all('[data-steps]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.steps===steps)));
 $('qualityTip').textContent=steps===4?'':'用时更长';renderButton();
}
function renderButton(){
 $('generate').disabled=!loaded||busy||!text.value.trim();
 $('genText').textContent=!loaded?'正在打开模型文件…':showing&&!showing.demo&&showing.text===text.value.trim()&&showing.pid===profile&&showing.steps===steps?'换个读法':'生成语音';
}
function onEdit(){
 const val=text.value;
 $('count').textContent=[...val].length;
 $('count').parentElement.classList.toggle('over',val.length>219);
 $('clear').disabled=!val;$('reading').disabled=!val.trim();
 $('reuse').hidden=!showing||showing.text===val.trim();
 fail('');renderButton();
}
function fill(v,id,scroll=false){
 text.value=v;text.scrollTop=0;if(id!==undefined)showProfile(id);
 onEdit();text.focus({preventScroll:true});text.setSelectionRange(v.length,v.length);
 if(scroll)text.scrollIntoView({behavior:motionOff.matches?'instant':'smooth',block:'center'});
}
function chooseRate(val,update=true) {
 rate=val;$('speedVal').textContent=fmt(rate);$('rate').value=Math.round(rate*100);
 $('rate').style.setProperty('--value',((rate-.8)/.4*100).toFixed(1)+'%');
 $('rate').setAttribute('aria-valuetext',fmt(rate));
 if(showing&&update){
  cancelAnimationFrame(raflock);
  raflock=requestAnimationFrame(()=>{
   if(!showing||showing.speed===rate)return;
   const wasPlaying=!speaker.paused;
   const at=speaker.currentTime||0,ratio=at/showing.duration;
   bake(showing,rate);mount(showing,ratio);
   if(wasPlaying)togglePlay();
  });
 }
}
function bake(t,k){
 const a=Sound.pace(t.raw,k);
 t.speed=k;t.duration=a.length/Sound.sr;t.bins=Sound.envelope(a,288);
 const prev=t.url;t.url=URL.createObjectURL(Sound.wave(a));
 if(prev)setTimeout(()=>URL.revokeObjectURL(prev),3500);
}
function item(raw,script,id,mode,quality,demo=false,parts=[]){
 const it={raw,text:script,pid:id,name:mode,steps:quality,demo,parts,number:demo?0:++attempt};
 bake(it,rate);return it;
}
function duration(t){
 const num=t.duration;
 return num<1?num.toFixed(2)+' 秒':sec(Math.round(num));
}
function fileTitle(t){
 const s=t.text.replace(/\[[A-Za-züÜ]+[0-5]\]/g,'').replace(/[^\u3400-\u9fffa-zA-Z0-9]/g,'').slice(0,14);
 return 'AI合成-'+(s||'听讲')+'-'+PROFILES[t.pid].label+(t.demo?'-示例':'-'+t.number)+'.wav';
}
function mount(t,ratio=0){
 stopRef();speaker.pause();showing=t;
 speaker.src=t.url;
 if(ratio>0&&ratio<.996){try{speaker.currentTime=t.duration*ratio;}catch{}}
 $('takeName').textContent=t.name;
 $('takeInfo').textContent=PROFILES[t.pid].label+' · '+fmt(t.speed);
 $('dur').textContent=duration(t);
 $('save').href=t.url;$('save').download=fileTitle(t);
 $('spoken').textContent=t.text.replace(/\[[A-Za-züÜ]+[0-5]\]/g,'');$('spoken').title=t.text;
 $('reuse').hidden=text.value.trim()===t.text;
 $('amount').textContent=history.length;$('amount').hidden=!history.length;
 seek.value=Math.round(ratio*1000);
 readWave();reflect();renderButton();
}
function recall(t){
 cancelAnimationFrame(raflock);chooseRate(t.speed,false);setQuality(t.steps);showProfile(t.pid);mount(t);
}
function reflect(){
 const now=!speaker.paused&&!speaker.ended;
 useIcon(play,now?'pause':'play');play.setAttribute('aria-label',now?'暂停播放':'播放合成语音');
 play.title=play.getAttribute('aria-label');
 if(!now){$('gestureFan').style.transform='';}
}
async function togglePlay(){
 stopRef();
 if(!speaker.paused){speaker.pause();return;}
 try {
   if(speaker.ended||speaker.currentTime>=showing.duration-.016)speaker.currentTime=0;
   await speaker.play();
 }catch(e){if(e.name==='NotAllowedError')msg('请点播放器左侧的播放键试听。');else if(e.name!=='AbortError')msg('浏览器没能播放。可以点“保存 WAV”后试听。');}
}
let peakBars=[],cssW=0,cssH=0,anim,flick=0;
function readWave(){
 if(!showing)return;
 const dims=canvas.getBoundingClientRect(),dpr=Math.min(3,window.devicePixelRatio||1);
 cssW=Math.max(1,dims.width);cssH=Math.max(1,dims.height);
 canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr);
 canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
 const n=Math.max(15,Math.round(cssW/4.6)),bins=showing.bins,br=bins.length/n;peakBars=[];
 let max=.0001;
 for(let i=0;i<n;i++){
   let top=0;
   for(let j=Math.floor(i*br);j<Math.min(Math.ceil((i+1)*br),bins.length);j++)top=Math.max(top,bins[j]);
   max=Math.max(max,top);peakBars.push(top);
 }
 peakBars=peakBars.map(v=>Math.max(2.9,(cssH-6)*Math.pow(v/max,.68)));draw();
}
function draw(){
 if(!showing)return;
 const ctx=canvas.getContext('2d'),w=cssW,h=cssH,t=speaker.currentTime||0;
 const pr=Math.max(0,Math.min(1,t/showing.duration)),cursor=w*pr,n=peakBars.length,tw=w/n;
 ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineWidth=Math.min(2.55,tw*.60);
 for(let i=0;i<n;i++){
  const x=(i+.5)*tw,v=(peakBars[i]-ctx.lineWidth)*.5;
  ctx.strokeStyle=x<=cursor?'#ffc28d':'#abcab9';
  ctx.beginPath();ctx.moveTo(x,h*.5-v);ctx.lineTo(x,h*.5+v);ctx.stroke();
 }
 if(cursor>0&&pr<.997){ctx.lineWidth=1.5;ctx.strokeStyle='#ffce99';ctx.beginPath();ctx.moveTo(cursor,1);ctx.lineTo(cursor,h-1);ctx.stroke();}
 const stamp=sec(t);
 $('pos').textContent=speaker.ended?duration(showing):stamp;
 seek.value=Math.round(pr*1000);seek.setAttribute('aria-valuetext',stamp+' / '+duration(showing));
}
function animate(){
 draw();
 if(speaker.paused||speaker.ended)return;
 if(!motionOff.matches){
  const t=speaker.currentTime,env=showing.bins;
  const v=env[Math.floor(t*Sound.sr/288)]||0;
  const f=Math.min(1,v*4.2);
  flick+=(f-flick)*(f>flick?.23:.068);
  const m=showing.pid;
  const a=(m===0?-2.6:m===1?4.4:-5.5)*flick+Math.sin(t*4.9)*flick;
  $('gestureFan').style.transform='translateY('+(-flick*5).toFixed(1)+'px) rotate('+a.toFixed(2)+'deg)';
 }
 anim=requestAnimationFrame(animate);
}
speaker.onplay=()=>{stopRef();reflect();cancelAnimationFrame(anim);animate();};
speaker.onpause=()=>{reflect();cancelAnimationFrame(anim);draw();};
speaker.onseeked=draw;
speaker.onended=()=>{reflect();draw();};
speaker.onloadedmetadata=draw;
play.onclick=togglePlay;
seek.oninput=()=>{if(showing){speaker.currentTime=Number(seek.value)/1000*showing.duration;draw();}};
if('ResizeObserver' in window)new ResizeObserver(readWave).observe(canvas.parentElement);else addEventListener('resize',readWave);
function setBusy(state){
 busy=state;$('generate').hidden=state;$('workBar').hidden=!state;
 $('workBar').setAttribute('aria-busy',String(state));renderButton();
}
function progress(p,msg){
 const percent=Math.min(99,Math.max(1,Math.round(p*100)));
 $('progress').value=percent;$('percent').textContent=percent+'%';$('step').textContent=msg;
}
let run=0;
const variations=new Map();
function newSeed(script,id){
 const key=id+'|'+script,seen=variations.get(key)||0;
 variations.set(key,seen+1);
 if(!seen){
   const alt=seeded.find(x=>x[0]===script);
   if(alt)return alt[1];
   return [27513893,15979821,8951741][id];
 }
 const value=new Uint32Array(1);crypto.getRandomValues(value);
 return value[0]||48291376;
}
async function synthesize(){
 if(busy||!loaded||!text.value.trim())return;
 fail('');let chunks;
 const script=text.value.trim(),id=profile,n=steps;
 try{chunks=Reader.read(script);}catch(e){fail(e.message);return;}
 const ticket=++run;
 speaker.pause();stopRef();setBusy(true);progress(.01,'准备合成');
 await new Promise(r=>setTimeout(r,20));
 if(ticket!==run)return;
 try{
   const reuse=chunks.length>1&&!variations.has(id+'|'+script);
   const ret=await Synth.generate(chunks,id,n,newSeed(script,id),progress,reuse);
   if(ticket!==run)return;
   const fresh=item(ret.raw,script,id,'生成结果',n,false,ret.times);
   history.unshift(fresh);
   if(history.length>10){const old=history.pop();setTimeout(()=>URL.revokeObjectURL(old.url),3500);}
   mount(fresh);setBusy(false);msg('生成完成，可试听或保存 WAV');
   if(modal.open&&$('dTitle').textContent==='本次记录')recent();
   if(!modal.open){
    if(innerWidth<640)$('play').scrollIntoView({block:'center',behavior:motionOff.matches?'instant':'smooth'});
    await togglePlay();
   }
 }catch(e){
  if(e.name==='AbortError'||ticket!==run)return;
  const value=String(e.message||'');
  const hint=/[\u4e00-\u9fff]/.test(value)?value:'合成中断，请关闭占用较多内存的页面，重新打开此文件后再试。建议使用较新的 Safari 或 Chrome。';
  fail(hint);console.warn('合成遇到问题',value.slice(0,320));
 }finally{if(ticket===run)setBusy(false);}
}
$('generate').onclick=synthesize;
$('cancel').onclick=()=>{run++;Synth.cancel();setBusy(false);msg('已取消，原来的试听仍可播放');};
$('rate').oninput=e=>chooseRate(+e.target.value/100);
$('speedReset').onclick=()=>chooseRate(1);
$('clear').onclick=()=>{fill('');};
text.oninput=onEdit;
$('reuse').onclick=()=>{if(showing)fill(showing.text,showing.pid,true);};
all('[data-steps]').forEach(el=>el.onclick=()=>setQuality(+el.dataset.steps));
all('[data-example]').forEach(el=>el.onclick=()=>{const i=+el.dataset.example;fill(demoTexts[i],i);});
document.addEventListener('keydown',e=>{
 if(modal.open||e.isComposing)return;
 if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();synthesize();}
 if(e.key===' '&&document.activeElement===document.body){e.preventDefault();togglePlay();}
});
let cleanFrame=0,cleanupStage=null;
function clearClips(){
 if(cleanupStage){cleanupStage();cleanupStage=null;}
 cancelAnimationFrame(cleanFrame);
 for(const m of body.querySelectorAll('video,audio')){m.onerror=null;m.pause();m.removeAttribute('src');m.load();}
 for(const s of mediaLinks)URL.revokeObjectURL(s);
 mediaLinks=[];
}
function openDialog(title,wide=false){
 stopRef();speaker.pause();clearClips();body.replaceChildren();
 modal.classList.toggle('wide',wide);$('dTitle').textContent=title;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
modal.onclose=()=>{if(!modal.open){clearClips();body.replaceChildren();}};
$('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close();
});
function heading(label,txt){body.append(element('h3','',label),element('p','',txt));}
function notice(txt){body.append(element('div','notice',txt));}
function plain(label,fn,icon){
 const btn=element('button','plain',label);btn.onclick=fn;
 if(icon)btn.insertAdjacentHTML('beforeend',btnIcon(icon));
 return btn;
}
function writtenChars(value,allUnits){
 const matches=[...value.matchAll(/[\u3400-\u9fff](?:\[[A-Za-züÜ]+[0-5]\])?/g)];
 const left=[],right=[];
 let pos=0;for(const m of matches){
  while(pos<allUnits.length&&allUnits[pos][0]!==m[0][0])pos++;
  if(pos<allUnits.length)left[pos++]=m;
 }
 pos=allUnits.length-1;
 for(const m of matches.slice().reverse()){
  while(pos>=0&&allUnits[pos][0]!==m[0][0])pos--;
  if(pos>=0)right[pos--]=m;
 }
 return allUnits.map((u,i)=>left[i]===right[i]?left[i]:null);
}
$('reading').onclick=()=>{
 let pieces;fail('');
 try{pieces=Reader.read(text.value.trim());}catch(e){fail(e.message);return;}
 const orig=text.value;
 openDialog('检查读音');
 body.append(element('p','','点汉字可以改读音。数字会先展开，拼音包含常见变调。每个灰框单独合成。'));
 const list=element('div','readList'),panel=element('div','editSound');
 const matches=writtenChars(orig,pieces.flatMap(part=>part.readings));
 let index=0;panel.hidden=true;
 function edit(btn,match,py){
  list.querySelectorAll('.chosen').forEach(el=>el.classList.remove('chosen'));btn.classList.add('chosen');
  panel.hidden=false;panel.replaceChildren();
  const cap=element('label','','“'+match[0][0]+'”读作'),field=element('input','pinField');
  field.type='text';field.setAttribute('aria-label','新的读音');field.setAttribute('autocomplete','off');field.setAttribute('spellcheck','false');field.maxLength=9;
  field.value=py;field.id='pinIn';cap.htmlFor=field.id;
  const set=element('button','setPin','应用'),auto=element('button','resetPin','恢复自动');
  auto.disabled=match[0].length===1;
  const status=element('small','','输入拼音和 1 到 5 的声调数字。5 是轻声，ü 也可写 v。');
  const save=ph=>{
   const glyph=match[0][0];
   if(ph!==null&&(!/^[a-zü]+[1-5]$/i.test(ph)||!Reader.tokens(ph))){
    field.setAttribute('aria-invalid','true');status.textContent='请输入带声调数字的拼音，例如 chong2。';field.focus();return;
   }
   const val=orig.slice(0,match.index)+glyph+(ph?'['+ph+']':'')+orig.slice(match.index+match[0].length);
   if(val.length>240){status.textContent='加上注音后超过 240 字，请先把句子缩短一些。';return;}
   const dist=modal.scrollTop;
   text.value=val;onEdit();$('reading').click();modal.scrollTop=dist;
  };
  set.onclick=()=>save(field.value.trim().toLowerCase());
  auto.onclick=()=>save(null);
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();set.click();}};
  panel.append(cap,field,set,auto,status);
  field.focus({preventScroll:true});field.select();
  panel.scrollIntoView({block:'nearest'});
 }
 pieces.forEach(part=>{
   const row=element('div','readChunk');
   for(const [glyph,unfixed,mark] of part.readings){
    const py=unfixed.toLowerCase().replace(/v/g,'ü').replace(/0$/,'5');
    const match=matches[index++],ok=py&&match;
    const z=element(ok?'button':'span',mark?'zi punc':'zi');
    z.append(element('small','',py),document.createTextNode(glyph));
    if(ok){
     z.classList.toggle('isFixed',match[0].length>1);
     z.setAttribute('aria-label','修改“'+glyph+'”的读音，当前 '+py);z.title='点此修改读音';
     z.onclick=()=>edit(z,match,py);
    }
    row.append(z);
   }
   list.append(row);
   if(part.longBreak)list.append(element('small','longPause','空行 · 较长停顿'));
 });
 body.append(list,panel,plain('返回编辑框',()=>{modal.close();text.focus();},'next'));
 notice('也可以直接注音，例如“重[chong2]新”和“体重[zhong4]”。1 到 4 表示四声，5 表示轻声。数字展开的字不能直接改音，建议改写成中文。');
};
$('help').onclick=()=>{
 openDialog('使用说明');
 heading('输入想听的话','把编辑框里的例句换成你的文字，选一种讲课语气，再点“生成语音”或按 ⌘ + 回车。首次需要加载模型，请保持页面打开。合成过程中可以取消。');
 heading('先听原声，再选语气','每行右侧的播放键可以听作为音色参考的录屏原声。点语气名称进行选择。“同句对比”能单独播放老师说过的一句话和这句话的 AI 版本。下方深绿色播放器只播放 AI 合成的内容，初次打开时有一条例句可试听。');
 heading('让停顿更像老师','试着先提问，换行再回答。逗号提示短停，问号提示语调，换行后会分段合成，空一行停得更久。只修改其中一行时，工具会尽量沿用其他段落的读法。用“检查读音”可以查看断句和拼音。');
 heading('调整语速和读法','语速会立即作用于下方试听和保存的声音。点击倍数恢复原速。“精细”增加模型的计算步数，所需时间更长。想再听一次不同的读法，可点“换个读法”。');
 heading('让动作跟着声音走','点“动作跟读”，可以看插画人物配合当前的合成语音做手势。自动模式参考分句、标点和关键词，也可以自己选动作。先点“生成视频”，完成后再点“保存 MOV”即可保留带字幕的动画。点上方“讲课习惯”能对照录屏原片。');
 heading('保存到 Mac','点击“保存 WAV”可下载 24 kHz、16 位的单声道音频。点“本次记录”可对比最近 10 次生成结果。关掉或刷新网页会清空这些记录，请提前保存喜欢的版本。');
 heading('如果没有听到声音','先看下方显示的是哪条语音，必要时点播放键。尽量用较新版本的 Safari 或 Chrome 直接打开下载完整的 HTML。若内存不足，请关闭其他占用较多内存的页面，再用短句生成。');
 notice('模型和原片都在这个文件里。合成在本机完成。请保管好文件，只在老师授权范围内进行非商业使用。');
};
function recent(){
 openDialog('本次记录');
 body.append(element('small','',history.length?'保留最近 10 条。关闭或刷新页面前，请保存喜欢的版本。':'你还没有生成新的语音。可以先听听示例。'));
 for(const t of [...history,sample]){
   const row=element('div','historyItem'),info=element('div','historyText'),opts=element('div','historyBtns');
   const listen=element('button','historyBtn');listen.innerHTML=btnIcon('play');
   listen.setAttribute('aria-label',t.demo?'播放合成示例':'播放第 '+t.number+' 条结果');
   listen.onclick=()=>{modal.close();recall(t);togglePlay();};
   info.append(element('small','',(t.demo?'示例试听':'第 '+t.number+' 条')+' · '+PROFILES[t.pid].label+' · '+(t.steps===4?'标准':'精细')+' · '+fmt(t.speed)+' · '+duration(t)),element('p','',t.text));
   const download=element('a');download.innerHTML=btnIcon('save')+'保存';download.href=t.url;download.download=fileTitle(t);
   opts.append(plain('填回文字',()=>{modal.close();fill(t.text,t.pid,true);}),download);
   row.append(listen,info,opts);body.append(row);
 }
}
$('recent').onclick=recent;
$('credits').onclick=()=>{
 openDialog('模型与许可');
 heading('听讲 · 本机离线版','从这段约四分钟的录屏中，选取了三段人声作为语气和音色参考。经过轻度降噪的原声、五段课堂视频、示例语音和推理模型均嵌在网页中。文件可以离线运行，输入的文字和生成的音频不会发送到服务器。');
 heading('授权与标注','请在老师本人同意的范围内保管、使用这些素材和生成结果。分享音频时请明确标注 AI 合成，避免让人误认为是老师本人说过的话。导出的 WAV 文件名和说明均带有合成标识。');
 heading('非商业使用','语音模型为 Han Zhu 等人的 ZipVoice-Distill。预训练模型采用 CC BY-NC 许可，仅供非商业使用。配套工具包括 Vocos、ONNX Runtime Web、pinyin-pro、CMUdict 和 fflate。');
 const details=element('details');details.style.marginTop='16px';
 details.append(element('summary','','查看模型来源和第三方许可全文'));
 details.ontoggle=()=>{
   if(details.open&&!details.querySelector('pre'))details.append(element('pre','',new TextDecoder().decode(fflate.gunzipSync(unpack64(NOTICES)))));
 };
 body.append(details);
 notice('合成结果近似原声。环境底噪、咬字、重音和停顿会随句子变化。请在使用前试听核对。');
};
const notes=[
 {key:'place',start:'01:19',end:'01:21',label:'指方位',title:'说到“这个地方”，双臂展开',quote:'所以才有了这个博望这个地方。',detail:'讲到地名的由来，他把双臂向两侧打开，手里的扇子也随之向外移。说完这一句，手臂就收回来。这个动作把听众的注意力从地名带到身边的环境。',line:'所以，咱们现在看到的，就是当年的那条路。',pid:0},
 {key:'ask',start:'01:44',end:'01:48',label:'设问',title:'问完，自己接一个短答案',quote:'真正的历史上，有没有火烧博望呢？有，还真有。',detail:'他用“有没有……呢”开头，问话时音调抬高。先用一个“有”给出答案，又加上“还真有”，把同一个判断分两次说出来。',line:'那么，这条河有没有改过道呢？\n有，还真有。',pid:1},
 {key:'point',start:'01:59',end:'02:02',label:'点题',title:'答案前留一点空，再用扇子点出',quote:'火烧博望的人是，刘备本人。',detail:'“是”后面留了一个停顿。说到“刘备本人”时，他的上身略向前倾，右手把合起的扇子往前点。关键词和动作落在一起。',line:'这件事，最先注意到的是谁呢？\n是他本人。',pid:2},
 {key:'tree',start:'02:59',end:'03:02',label:'指实物',title:'转身指树，把话题带到眼前',quote:'那么这里却留下了这么一个，啊，柘刺树。',detail:'他把视线转向身边的树，抬起左手，用食指指向实物。说到树名之前，先用“这么一个”和“啊”给转身和指示留出时间。',line:'那么，咱们现在看到的这棵树，究竟有多少年了呢？',pid:1},
 {key:'recap',start:'03:39',end:'03:45',label:'列举',title:'收起动作，用三个“和”做总结',quote:'和张骞，和诸葛亮，和刘备，都有关系。',detail:'双手把折扇收在身前。每说一个名字，就重新起一个“和”。列完三个人名，最后才用“都有关系”把这段讲解收住。',line:'这条路啊，和这座城，和这条河，和咱们今天的故事，都有关系。',pid:0}
];
function keepUrl(blob){const u=URL.createObjectURL(blob);mediaLinks.push(u);return u;}
function clipView(d){
 const box=element('div','clip');
 const poster='data:image/jpeg;base64,'+MOTIONS[d.key+'.jpg'];
 const v=element('video');v.setAttribute('aria-label',d.title+'，录屏节选');v.controls=true;v.playsInline=true;
 v.preload='metadata';v.poster=poster;v.disablePictureInPicture=true;
 function fallback(){
  v.onerror=null;
  const data=MOTIONS.fallback[d.key],still=element('img'),a=element('audio');
  still.src=poster;still.alt=d.title;
  a.controls=true;a.preload='metadata';a.setAttribute('aria-label','播放录屏原声和连续画面');
  a.src=keepUrl(Sound.wave(Sound.fromPCM(unpack64(data.audio)),true));
  let shown=-1;
  function step(){
   const n=Math.min(data.frames.length-1,Math.max(0,Math.floor(a.currentTime*5)));
   if(shown!==n){shown=n;still.src='data:image/webp;base64,'+data.frames[n];}
   if(!a.paused&&!a.ended)cleanFrame=requestAnimationFrame(step);
  }
  a.onplay=()=>{cancelAnimationFrame(cleanFrame);step();};a.onseeked=()=>{cancelAnimationFrame(cleanFrame);step();};
  a.onpause=()=>cancelAnimationFrame(cleanFrame);
  box.replaceChildren(still,a);
 }
 if(v.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')){
  v.onerror=()=>{if(box.isConnected)fallback();};
  v.src=keepUrl(new Blob([unpack64(MOTIONS[d.key+'.mp4'])],{type:'video/mp4'}));
  box.append(v);
 }else fallback();
 return box;
}
function habits(index=selectedNote){
 openDialog('讲课习惯',true);
 const nav=element('div','notesNav'),panel=element('div','observation');
 nav.setAttribute('role','group');nav.setAttribute('aria-label','按录屏时间选择片段');
 const render=i=>{
  selectedNote=i;clearClips();
  Array.from(nav.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  const d=notes[i],side=element('div','noteText'),example=element('div','mock');
  example.append(element('b','','仿照这段节奏写的例句'),document.createTextNode(d.line));
  side.append(element('span','source','录屏原片 · '+d.start+' – '+d.end),element('h3','',d.title),element('blockquote','','“'+d.quote+'”'),element('p','',d.detail),example,plain('用这句试一试',()=>{modal.close();fill(d.line,d.pid,true);},'next'));
  panel.replaceChildren(clipView(d),side);
 };
 notes.forEach((d,i)=>{
  const btn=element('button','',d.label);btn.prepend(element('span','',d.start));btn.onclick=()=>render(i);nav.append(btn);
 });
 body.append(nav,panel);
 const more=element('div','habitFooter');
 more.append(element('p','','在这段录屏里，老师常用“那么”过渡，用“为什么……呢”引出解释。00:36 至 00:41 说到“最先想到的”，他停了约 0.9 秒才给出人名。可以把答案另起一行来模仿这种节奏。'),element('p','','所选三段原声平均每秒约 4 到 5 个汉字。整段录屏中，可测到音高的语音帧基频中位数约为 173 Hz，中间八成约在 140 至 234 Hz。这些观察只描述这段录屏。首页的扇子随合成音量摆动，作为节奏提示。'));
 body.append(more);render(index);
}
$('habits').onclick=()=>habits();
$('look').onclick=()=>habits([0,1,2][profile]);
$('compare').onclick=()=>{
 openDialog('同句对比');
 body.append(element('p','','这三句话都来自录屏。合成时用的是另外三段参考录音，可以对照着听音色、重音和停顿。'));
 const a=element('audio');a.hidden=true;body.append(a);
 let active=null;
 const idle=()=>{
  if(active){active.classList.remove('listening');useIcon(active,'play');active.setAttribute('aria-pressed','false');}
  active=null;
 };
 a.onended=idle;
 for(const q of TEST_PAIRS){
   const row=element('section','abRow'),buttons=element('div','abCtrl');
   row.append(element('small','',PROFILES[q.pid].label+' · 录屏 '+q.time),element('p','abLine',q.quote),buttons);
   for(const [key,caption] of [['a','录屏原声'],['b','AI 合成']]){
    const btn=element('button','abListen',caption);
    btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label',PROFILES[q.pid].label+'，'+caption);
    btn.insertAdjacentHTML('afterbegin',btnIcon('play'));
    let url;
    btn.onclick=()=>{
     const old=active;a.pause();idle();
     if(btn===old)return;
     if(!url)url=keepUrl(Sound.wave(Sound.fromPCM(unpack64(q[key])),key==='a'));
     a.src=url;active=btn;useIcon(btn,'stop');btn.classList.add('listening');btn.setAttribute('aria-pressed','true');
     a.play().catch(e=>{if(e.name!=='AbortError'&&active===btn)idle();});
    };
    buttons.append(btn);
   }
   buttons.append(plain('填入这句',()=>{modal.close();fill(q.quote,q.pid,true);},'next'));
   body.append(row);
 }
 body.append(element('small','','原声做过轻度降噪和音量平衡。AI 版本由本网页按标准质量、原速生成。'));
};
$('motion').onclick=()=>{
 const t=showing;if(!t)return;
 const pos=speaker.paused?0:speaker.currentTime;
 openDialog('动作跟读',true);
 const shell=element('div','animShell'),stage=element('canvas','stage'),a=element('audio'),opts=element('div','moveChoices');
 stage.width=1440;stage.height=810;stage.setAttribute('aria-label','插画讲师按合成语音的节奏演示手势');
 const ctrl=element('div','motionControls'),toggle=element('button','historyBtn'),slider=element('input','motionSlider'),progress=element('span','motionTime'),waveLink=element('a');
 toggle.innerHTML=btnIcon('play');slider.type='range';slider.min=0;slider.max=1000;slider.step=1;slider.value=0;
 slider.setAttribute('aria-label','调整动画进度');
 waveLink.href=t.url;waveLink.download=fileTitle(t);waveLink.innerHTML=btnIcon('save')+'保存 WAV';
 const videoBtn=element('button','makeMovie','生成视频'),movieLink=element('a','getMovie','保存 MOV');
 movieLink.hidden=true;movieLink.insertAdjacentHTML('afterbegin',btnIcon('save'));
 ctrl.append(toggle,slider,progress,waveLink,videoBtn,movieLink);
 const notes=element('div','actionHint'),noteLabel=element('span'),origin=element('span');
 notes.append(noteLabel,origin);
 shell.append(stage,ctrl,opts,notes,a);body.append(shell);
 a.preload='auto';a.src=t.url;a.hidden=true;
 const render=Lecture.mount(stage);
 let plan,raf=-1,stop=false,last=-1,actionChoice='auto',movieJob=null,movieURL=null;
 function resetMovie(){
  if(movieJob)movieJob.abort();movieJob=null;
  if(movieURL){URL.revokeObjectURL(movieURL);movieURL=null;}
  movieLink.hidden=true;movieLink.removeAttribute('href');videoBtn.hidden=false;
  videoBtn.textContent='生成视频';videoBtn.title='导出插画和合成声音';
 }
 videoBtn.onclick=async()=>{
   if(movieJob){resetMovie();return;}
   a.pause();const job=movieJob=new AbortController();
   videoBtn.textContent='生成中 · 取消';videoBtn.title='点此取消视频生成';
   try{
     const film=await Movie.render(t,actionChoice,job.signal,(i,n)=>{
      if(movieJob===job)videoBtn.textContent=Math.floor(100*i/n)+'% · 取消';
     });
     if(stop||movieJob!==job)return;
     movieURL=URL.createObjectURL(film);
     movieLink.href=movieURL;movieLink.download=fileTitle(t).replace(/\.wav$/,'-动作跟读.mov');
     movieLink.hidden=false;videoBtn.hidden=true;movieJob=null;
     movieLink.title='本机生成 · '+(film.size/1048576).toFixed(1)+' MB';
     noteLabel.textContent='视频已生成，点“保存 MOV”下载。';
   }catch(e){
     if(stop||job.signal.aborted||movieJob!==job)return;
     resetMovie();noteLabel.textContent='视频未能生成。请试试较短的句子，仍可保存声音。';
   }
 };
 function redraw(force=false){
  if(stop)return;
  const stamp=a.currentTime||0;
  if(!force&&Math.abs(stamp-last)<1/31)return;
  last=stamp;
  const f=plan.frame(stamp);
  render(f.q,f.vol,f.t,f.energy);Lecture.titleCard(stage,f,stamp,t.duration);
  slider.value=Math.round(stamp/t.duration*1000);
  const s=(a.ended?duration(t):sec(Math.floor(stamp+.02)))+' / '+duration(t);
  progress.textContent=s;slider.setAttribute('aria-valuetext',s);
  noteLabel.textContent='手势参考原片 '+f.origin+'，动作与字幕按语音节奏估算。';
  origin.textContent=PROFILES[t.pid].label+' · '+fmt(t.speed);
  stage.setAttribute('aria-label',f.title+'。'+f.text);
 }
 function update(){
  const on=!a.paused&&!a.ended;
  useIcon(toggle,on?'pause':'play');toggle.setAttribute('aria-label',on?'暂停跟读':'播放跟读');
  toggle.title=toggle.getAttribute('aria-label');
  cancelAnimationFrame(raf);redraw(true);
  if(on)raf=requestAnimationFrame(tick);
 }
 function tick(){
   if(stop||a.paused||a.ended)return;
   redraw();raf=requestAnimationFrame(tick);
 }
 function choose(choice){
   if(choice!==actionChoice){resetMovie();actionChoice=choice;}
   plan=Lecture.makePlan(t,choice);
   Array.from(opts.children).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===choice)));
   redraw(true);
 }
 opts.setAttribute('role','group');opts.setAttribute('aria-label','跟读动作');
 for(const [k,title] of Object.entries(Lecture.labels)){
   const b=element('button','',title);b.dataset.choice=k;b.onclick=()=>choose(k);opts.append(b);
 }
 function toggleMedia(){
   if(!a.paused){a.pause();return;}
   if(a.ended||a.currentTime>t.duration-.01)a.currentTime=0;
   a.play().catch(()=>{if(!stop)noteLabel.textContent='请点击播放键开始跟读。';});
 }
 toggle.onclick=toggleMedia;stage.onclick=toggleMedia;
 slider.oninput=()=>{a.currentTime=+slider.value*t.duration/1000;redraw(true);};
 a.onplay=update;a.onpause=update;a.onended=update;a.onseeked=()=>redraw(true);
 cleanupStage=()=>{stop=true;resetMovie();cancelAnimationFrame(raf);a.onplay=a.onpause=a.onended=a.onseeked=null;};
 choose('auto');update();if(pos>0&&pos<t.duration-.3)a.currentTime=pos;
 if(!motionOff.matches)toggleMedia();
};
buildProfiles();showProfile(0);setQuality(4);chooseRate(1,false);
const sample=item(Sound.fromPCM(unpack64(SAMPLE_AUDIO)),demoTexts[0],0,'示例试听',4,true);
mount(sample);onEdit();
function finishLoading(){loaded=true;renderButton();readWave();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',finishLoading,{once:true});else finishLoading();
})();
