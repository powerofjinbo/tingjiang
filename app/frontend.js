/* 文字校读与断句。只生成用户输入的内容，不添加口头禅。 */
const Reader = (() => {
  'use strict';
  const CN = '零一二三四五六七八九';
  const digits = x => Array.from(x,c=>CN[+c]).join('');
  function small(n) {
    let out='', gap=false;
    for(let place=3;place>=0;place--){
      const v=Math.floor(n/(10**place))%10;
      if(v){ if(gap&&out)out+='零'; gap=false; out+=CN[v]+' 十百千'[place].trim(); }
      else if(out)gap=true;
    }
    return out;
  }
  function cardinal(src) {
    let s=String(src);
    if(s.length>12 || /^0\d/.test(s))return digits(s);
    let n=Number(s),out='',gap=false;
    if(!n)return '零';
    for(let i=2;i>=0;i--){
      const b=Math.floor(n/10**(4*i))%10000;
      if(b){
        if(out&&(b<1000||gap))out+='零';
        out+=small(b)+['','万','亿'][i];gap=false;
      }else if(out)gap=true;
    }
    return out.replace(/^一十/,'十');
  }
  function num(src){
    const a=src.split('.');
    return cardinal(a[0])+(a[1]?'点'+digits(a[1]):'');
  }
  const sub = {'，':',','。':'.','？':'?','！':'!','；':';','：':':','、':',','—':',','…':'.','～':',','－':',','·':',','\n':'\n'};
  const specials = {'℃':'摄氏度','°C':'摄氏度','°':'度','kg':'千克','km':'公里','cm':'厘米','mm':'毫米','m²':'平方米','m2':'平方米','kWh':'千瓦时','kHz':'千赫兹','Hz':'赫兹','mL':'毫升','MHz':'兆赫兹'};
  const han=/[\u3400-\u9fff\uf900-\ufaff]/;
  function normalize(raw){
    let s=raw.normalize('NFKC').replace(/\r\n?/g,'\n').replace(/[\u200B-\u200D\uFEFF]/g,'').trim();
    s=s.replace(/π/g,'派').replace(/∞/g,'无穷大').replace(/√\s*(?=\d)/g,'根号')
       .replace(/(\d+(?:\.\d+)?)\s*[-−]\s*(\d+(?:\.\d+)?)\s*=/g,'$1减$2等于')
       .replace(/(\d)\s*([≥≤≈≠<>])\s*(?=\d)/g,(_,a,b)=>a+({'≥':'大于等于','≤':'小于等于','≈':'约等于','≠':'不等于','<':'小于','>':'大于'}[b]));
    s=s.replace(/(^|\D)(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})(?!\d)[日号]?/g,(_,p,y,m,d)=>p+digits(y)+'年'+cardinal(+m)+'月'+cardinal(+d)+'日')
       .replace(/(\d{1,2}):(\d{2})(?::(\d{2}))?(?!\d)/g,(_,h,m,u)=>cardinal(+h)+'点'+(+m||u?(+m<10&&+m>0?'零':'')+cardinal(+m)+'分':'整')+(u?cardinal(+u)+'秒':''))
       .replace(/(公元前?|西元前?)(\d{1,4})年/g,(_,p,v)=>p+digits(v)+'年')
       .replace(/(\d{4})年/g,(m,v,i,s)=>{
          if(i&&/\d/.test(s[i-1]))return m;
          const before=s.slice(Math.max(0,i-6),i),after=s.slice(i+m.length);
          const span=/(?:过了|过去|整整|距今|持续|延续|将近|超过|经过|经历|长达|已有|相隔|再过|用了|历时|大约有)$/.test(before)||/^(?:的历史|之久)/.test(after)||(/^[1-9]000$/.test(v)&&/^(?:前|后|来)/.test(after));
          return (span?cardinal(v):digits(v))+'年';
       })
       .replace(/(\d{1,3}(?:,\d{3})+)(?!\d)/g,v=>v.replace(/,/g,''))
       .replace(/(\d+(?:\.\d+)?)[~到至-](?=\d)/g,'$1到')
       .replace(/(^|[\s,。:;(是为于到等降升])[-−](?=\d)/g,'$1负')
       .replace(/(\d+(?:\.\d+)?)%/g,(_,v)=>'百分之'+num(v))
       .replace(/(\d+)\/(\d+)/g,(_,a,b)=>cardinal(b)+'分之'+cardinal(a))
       .replace(/(\d)\s*(°C|°|MHz|kWh|kHz|Hz|mL|kg|km|cm|mm|m2)(?![a-zA-Z0-9])/g,(_,a,b)=>a+specials[b])
       .replace(/(\d)\s*([+×*=÷])\s*(?=\d)/g,(_,a,b)=>a+({'+':'加','×':'乘以','*':'乘以','=':'等于','÷':'除以'}[b]))
       .replace(/\d+(?:\.\d+)?/g,v=>v.length>=7&&!v.includes('.')?digits(v):num(v));
    return s.replace(/[，“”‘’。！？；：、—…～－·「」『』《》【】()()〈〉"]/g,c=>sub[c]||'')
      .replace(/\.\.\.+/g,'.').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  }
  // Pinyin-Pro marks a neutral syllable with 0. The acoustic model uses 5.
  const dict={
    '博望坡':'bo2 wang4 po1','博望侯':'bo2 wang4 hou2','张骞':'zhang1 qian1','汉武帝':'han4 wu3 di4',
    '诸葛亮':'zhu1 ge3 liang4','卧龙岗':'wo4 long2 gang3','曹操':'cao2 cao1','夏侯惇':'xia4 hou2 dun1','于禁':'yu2 jin4','李典':'li3 dian3','徐晃':'xu2 huang4','新野':'xin1 ye3','柘树':'zhe4 shu4',
    '汉朝':'han4 chao2','曹魏':'cao2 wei4','长安':'chang2 an1','长江':'chang2 jiang1','长城':'chang2 cheng2',
    '三国演义':'san1 guo2 yan3 yi4','得先':'dei3 xian1','得看':'dei3 kan4','得想':'dei3 xiang3','得从':'dei3 cong2','得把':'dei3 ba3','得弄':'dei3 nong4','还没':'hai2 mei2','还真':'hai2 zhen1','行军':'xing2 jun1','将领':'jiang4 ling3','大将':'da4 jiang4','将军':'jiang1 jun1',
    '为什么':'wei4 shen2 me5','怎么':'zen3 me5','什么':'shen2 me5','那么':'na4 me5','咱们':'zan2 men5','他们':'ta1 men5','大家':'da4 jia1','故事':'gu4 shi5','关系':'guan1 xi5','历史':'li4 shi3','因为':'yin1 wei4','这里':'zhe4 li3','这个':'zhe4 ge5','那个':'na4 ge5','那个时候':'na4 ge5 shi2 hou5',
    '哪儿':'na3 er5','这儿':'zhe4 er5','事儿':'shi4 er5','一点儿':'yi4 dian3 er5','讲过':'jiang3 guo5','答案':'da2 an4','一会儿':'yi2 hui4 er5',
    '谁':'shei2','银行':'yin2 hang2','行长':'hang2 zhang3','音乐':'yin1 yue4','重要':'zhong4 yao4','重复':'chong2 fu4','重庆':'chong2 qing4','重新':'chong2 xin1','重读':'zhong4 du2','重点':'zhong4 dian3',
    '好好':'hao3 hao3','长大':'zhang3 da4','觉得':'jue2 de5','等于':'deng3 yu2','读得':'du2 de5','讲得':'jiang3 de5','说得':'shuo1 de5','问得':'wen4 de5','读书':'du2 shu1','作为':'zuo4 wei2','认为':'ren4 wei2','说一下':'shuo1 yi2 xia4'
  };
  const byLen=Object.keys(dict).sort((a,b)=>b.length-a.length);
  function chinese(text,fixes={}) {
    const list=pinyinPro.pinyin(text,{type:'array',toneType:'num',v:true,nonZh:'consecutive'}).map(y=>y.toLowerCase().replace(/0$/,'5'));
    for(let i=0;i<text.length;){
      const k=byLen.find(k=>text.startsWith(k,i));
      if(k){list.splice(i,k.length,...dict[k].split(' '));i+=k.length;} else i++;
    }
    for(let i=0;i<text.length;i++){
      const c=text[i],after=text[i+1]||'',next=list[i+1]||'';
      if('吗呢吧嘛呀'.includes(c))list[i]=({'吗':'ma5','呢':'ne5','吧':'ba5','嘛':'ma5','呀':'ya5'})[c];
      if(c==='啊')list[i]='a5';
      if(c==='了'&&(!after||'吗吧呢啊呀'.includes(after))&&text[i-1]!=='不')list[i]='le5';
      if(c==='的'&&i>0&&text[i-1]!=='目')list[i]='de5';
      if(c==='不'&&next.endsWith('4'))list[i]='bu2';
      if(c==='一'&&((after==='点'&&text[i+2]!=='儿'&&text[i+2]!=='点'&&text[i+2]!=='都'&&text[i+2]!=='也')||'年月日号分秒加减乘除等元'.includes(after)||'第百千万亿十'.includes(text[i-1]||'_')||CN.includes(after)||CN.includes(text[i-1]||'_'))){
        list[i]='yi1';
      }else if(c==='一'&&next){
        if(text[i-1]===after)list[i]='yi5';
        else if(next.endsWith('4'))list[i]='yi2'; else if(/[123]$/.test(next))list[i]='yi4';
      }
      if(list[i]==='ng4'||list[i]==='ng2'||c==='嗯')list[i]='en4';
    }
    for(let i=0;i<list.length-1;i++) if(list[i].endsWith('3')&&list[i+1].endsWith('3')) list[i]=list[i].slice(0,-1)+'2';
    return list.map((y,i)=>fixes[i]||y);
  }
  function tokens(py){
    const s=py.toLowerCase().replace(/ü/g,'v').replace(/0$/,'5');
    const m=/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?([aeiouv]+n?g?r?|ng|n|m)([1-5])$/.exec(s);
    if(!m)return null;
    let final=m[2]+m[3];
    if(!Object.hasOwn(PH,final)&&m[2].startsWith('v')) final='u'+final.slice(1);
    if(!Object.hasOwn(PH,final))return null;
    return m[1]?[PH[m[1]+'0'],PH[final]]:[PH[final]];
  }
  let enMap;
  function english(word) {
    if(!enMap)enMap=JSON.parse(new TextDecoder().decode(fflate.gunzipSync(unpack64(EN_WORDS))));
    const key=word.toLowerCase(), own=k=>Object.hasOwn(enMap,k)?enMap[k]:null;
    const pick=(!/^[A-Z]{2,5}$/.test(word)&&own(key))||null;
    if(pick)return [pick];
    return [...key].map(k=>own(k)).filter(Boolean);
  }
  const STOP=new Set(['.', '!', '?', ';']);
  function read(input) {
    let hints=[];
    const raw=input.replace(/([\u3400-\u9fff])\[([A-Za-züÜ]+[0-5])\]/g,(_,c,ph)=>{
      if(!tokens(ph))throw Error('请检查“'+c+'”后面的拼音，声调用 1 到 5 表示。');
      hints.push([c,ph]);return String.fromCharCode(0xe100+hints.length-1);
    });
    if(/[\u3400-\u9fff]\[[a-zA-ZüÜ]+\d*(?:\]|$)/.test(raw))throw Error('注音请带 1 到 5 的声调数字，例如“重[chong2]新”。');
    if(/[\ue100-\ue2ff]/.test(input))throw Error('请去掉特殊字符后再试。');
    let s=normalize(raw),units=[],invalid=[];
    function punct(mark) {
      if(!units.length)return;
      const last=units[units.length-1];
      if(mark==='\n'){
        if(!last.mark)punct('.');
        const prev=units.at(-1);if(prev.br)prev.longBreak=true;
        prev.br=true;return;
      }
      if(last.mark){if(!STOP.has(last.mark)&&STOP.has(mark)){last.mark=mark;last.ids=[PH[mark]];last.text=mark;}return;}
      units.push({text:mark,mark,ids:[PH[mark]],weight:0});
    }
    const parts=s.match(/[\u3400-\u9fff\uf900-\ufaff\ue100-\ue2ff]+|[a-zA-Z]+(?:'[a-zA-Z]+)*|\n|./gu)||[];
    for(const part of parts){
      if(han.test(part)||/[\ue100-\ue2ff]/.test(part)){
        const fixes={};
        let txt=part.replace(/[\ue100-\ue2ff]/g,(c,i)=>{const q=hints[c.charCodeAt(0)-0xe100];if(!q)return ' ';fixes[i]=q[1];return q[0];});
        const py=chinese(txt,fixes);
        [...txt].forEach((ch,i)=>{
          const ids=py[i]&&tokens(py[i]);
          if(!ids){invalid.push(ch);return;}
          units.push({text:ch,py:py[i],ids,weight:py[i]==='er5'?.4:1});
        });
      }else if(/[a-zA-Z]/.test(part)){
        if(part.length>30)throw Error('英文单词太长，建议用空格分开。');
        let arr=english(part);
        if(!arr.length)invalid.push(part);
        const ids=[PH[' ']];let weight=0;
        for(const [syll,sounds] of arr){weight+=syll;for(const c of sounds)if(Object.hasOwn(PH,c))ids.push(PH[c]);ids.push(PH[' ']);}
        if(weight>22 || ids.length>72)throw Error('这组英文字母太长，建议用空格分开。');
        units.push({text:part,ids,weight:Math.max(weight*1.14, (ids.length-2)*.36),en:true});
      }else if(',.!?:;\n'.includes(part))punct(part);
      else if('-—~、/…'.includes(part))punct(',');
      else if(part===' ' && units.length && !units.at(-1).mark && !units.at(-1).en)punct(',');
      else if(/[\p{L}\p{N}]/u.test(part))invalid.push(part);
    }
    if(invalid.length)throw Error('暂时读不了“'+[...new Set(invalid)].slice(0,6).join('、')+'”，可以换成同音字或加拼音，例如“重[chong2]”。');
    if(!units.some(u=>u.weight))throw Error('请先写一句想听的话。');
    if(!units.at(-1).mark)punct('.');
    if(!STOP.has(units.at(-1).mark))punct('.');
    let chunks=[];
    // Split at sentence boundaries first. An explicit new line always separates two takes.
    while(units.length){
      let w=0,last=null,best=-1,j=0,forced=false;
      for(;j<units.length;j++){
        const u=units[j];
        if(w+u.weight>29 && j>0)break;
        w+=u.weight;
        if(!u.mark)continue;
        if(u.br || j===units.length-1){last=j+1;forced=true;break;}
        const rank=(STOP.has(u.mark)?14:0)+Math.min(w,22)-Math.max(0,8-w)*2;
        if(w>=6&&rank>best){last=j+1;best=rank;}
        if(w>=19&&STOP.has(u.mark)){last=j+1;forced=true;break;}
      }
      if(!last)last=j;
      if(!forced && last===j && j<units.length && !units[j-1].mark){
        const left=units.slice(j).reduce((a,u)=>a+u.weight,0);
        if(left<7)last=Math.max(7,j-Math.ceil((7-left)*.8));
        for(let k=last;k>=Math.max(last-6,9);k--){
          if('的了嘛呢啊吧，。'.includes(units[k-1].text)||'在当和与从到如果但是后来所以因为'.includes(units[k].text)){last=k;break;}
        }
      }
      const group=units.splice(0,Math.max(last,1));
      if(!group.some(u=>u.weight))continue;
      if(!group.at(-1).mark)group.push({text:',',mark:',',ids:[PH[',']],weight:0});
      const weight=group.reduce((n,u)=>n+u.weight,0);
      const beats=group.slice(0,-1).filter(u=>u.mark).map(u=>u.mark);
      const tok=group.flatMap(u=>u.ids);
      const full=group.map(u=>u.text).join('').replace(/,/g,'，').replace(/\./g,'。').replace(/\?/g,'？').replace(/!/g,'！').replace(/;/g,'；').replace(/:/g,'：');
      const formatMark={',':'，','.':'。','!':'！','?':'？',':':'：',';':'；'};
      const readings=group.map(u=>[formatMark[u.mark]||u.text,u.py||'',!!u.mark]);
      chunks.push({ids:tok,syll:weight,punct:beats,tail:group.at(-1).mark,br:!!group.at(-1).br,longBreak:!!group.at(-1).longBreak,display:full,readings});
    }
    if(!chunks.length)throw Error('在输入框里写一句中文，再点生成。');
    if(chunks.reduce((n,c)=>n+c.syll,0)>350 || chunks.length>26)throw Error('展开数字或分行后篇幅较长，请分成两次生成。');
    return chunks;
  }
  return { read,normalize,chinese,tokens };
})();
