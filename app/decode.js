function unpack64(s) {
  if (typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(s);
  const step=1048576;
  const out=new Uint8Array(Math.floor(s.length/4)*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));
  let place=0;
  for(let i=0;i<s.length;i+=step){
    const str=atob(s.slice(i,i+step));
    for(let j=0;j<str.length;j++)out[place++]=str.charCodeAt(j);
  }
  return out;
}
