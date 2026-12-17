/* Segments of the original body motion, retargeted onto an illustrated lecturer.
   Fan directions and finger positions are keyed by hand where the fan hides the wrist. */
const Lecture=(()=>{
'use strict';
const TAU=Math.PI*2,pi=Math.PI,rad=pi/180,cos=Math.cos,sin=Math.sin;
const clip=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const mix=(x,y,t)=>x+(y-x)*t;
const ease=x=>{const a=clip(x);return a*a*(3-2*a);};
const labels={auto:'自动',explain:'讲解',ask:'设问',point:'点题',place:'指方位',tree:'指实物',recap:'列举'};
const captions={explain:'转腕带动折扇',ask:'举起扇面，再合扇',point:'合扇向前点',place:'双臂向外展开',tree:'转头，抬手指向一侧',recap:'双手收扇，逐项列举'};
const origins={explain:'02:07',ask:'01:44',point:'01:59',place:'01:19',tree:'02:59',recap:'03:39'};
function pose(k,t){
 const a=TRACKS[k],n=clip(t)*(a.length-1),i=Math.floor(n),v=n-i;
 if(!v)return a[i].slice();
 const p=a[Math.max(0,i-1)],q=a[i],r=a[i+1],s=a[Math.min(a.length-1,i+2)];
 return q.map((x,j)=>x+.5*v*((r[j]-p[j])+v*(2*p[j]-5*x+4*r[j]-s[j]+v*(3*(x-r[j])+s[j]-p[j]))));
}
function pen(g){
 const shape=(b,f,s,d=.55)=>{
  if(f){g.fillStyle=f;g.fill(b);}
  if(s){g.strokeStyle=s;g.lineWidth=d;g.stroke(b);}
 };
 const path=(d,f,s,w)=>shape(new Path2D(d),f,s,w);
 const line=(x,y,u,v,s,w)=>{const p=new Path2D();p.moveTo(x,y);p.lineTo(u,v);shape(p,null,s,w);};
 const oval=(x,y,w,h,f,s,d,tilt=0)=>{const p=new Path2D();p.ellipse(x,y,Math.max(0,w),Math.max(0,h),tilt,0,TAU);shape(p,f,s,d);};
 const grad=(x,y,x2,y2,...c)=>{const p=g.createLinearGradient(x,y,x2,y2);c.forEach((v,i)=>p.addColorStop(i/(c.length-1),v));return p;};
 const at=(x,y,angle,fn,sx=1,sy=1)=>{g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);fn();g.restore();};
 g.lineJoin=g.lineCap='round';
 return {shape,path,line,oval,grad,at};
}
function paper(c){
 const g=c.getContext('2d');
 g.setTransform(c.width/960,0,0,c.height/540,0,0);
 const {shape,path,line,oval,grad,at}=pen(g);
 let a=77132;
 const rnd=()=>{a=(a*16807)%2147483647;return a/2147483647;};
 g.fillStyle=grad(0,0,0,488,'#d6e1d5','#edead5','#f5ebd1','#aec1aa');g.fillRect(0,0,960,540);
 oval(715,129,54,54,grad(715,77,715,183,'#ce6447','#e29b68'));
 for(let i=0;i<43;i++){
  const x=1000*rnd()-60,y=70+rnd()*190;
  line(x,y,x+39+rnd()*112,y,'#fffff037',rnd()*3+.5);
 }
 const ridge=(pts,sh,amt=4)=>{
  const p=new Path2D();let arr=[];
  function step(a,b,scale){
   if(b[0]-a[0]<2.4){arr.push(a);return;}
   const m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5+(rnd()-.5)*scale];
   step(a,m,scale*.68);step(m,b,scale*.68);
  }
  for(let i=1;i<pts.length;i++)step(pts[i-1],pts[i],Math.sqrt(pts[i][0]-pts[i-1][0])*amt);
  p.moveTo(-4,550);for(const pair of arr)p.lineTo(...pair);p.lineTo(964,550);p.closePath();shape(p,sh);
 };
 ridge([[-4,224],[40,221],[114,158],[131,174],[161,158],[194,213],[244,247],[302,186],[360,163],[424,231],[538,205],[619,154],[690,206],[750,177],[793,150],[827,137],[890,194],[970,219]],grad(0,134,0,311,'#98aca2','#bcc7b3','#e7e4cf'),3.1);
 ridge([[-4,231],[61,235],[124,213],[213,277],[312,249],[401,291],[504,244],[644,254],[727,231],[795,218],[844,193],[884,209],[933,170],[973,154]],grad(0,178,0,347,'#819c90','#b4c4ad','#e8e1c9'),2.15);
 for(let i=0;i<35;i++){
  const x=rnd()*975,y=245+rnd()*68;
  line(x,y,x+rnd()*93+42,y,'#fff5db53',1+rnd()*1.2);
 }
 ridge([[-3,252],[85,247],[177,305],[272,319],[352,354],[438,370],[537,339],[691,320],[805,282],[902,277],[965,241]],grad(0,238,0,381,'#597d71','#92a991','#ebe5cc'),2.9);
 g.fillStyle=grad(0,350,0,540,'#d8dfca','#9bb3a1','#5d8478');g.fillRect(0,353,960,188);
 for(let i=0;i<225;i++){
  const x=rnd()*1000-40,y=353+rnd()*186;
  line(x,y,x+rnd()*68+8,y,rnd()>.3?'#fffae967':'#6285774a',.5+rnd()*1.6);
 }
 function tower(x,y,n,scale){
  at(x,y,0,()=>{
   const fill='#3f6157';
   path('M-24 1L-21 -4H21L24 1Z',fill);
   for(let i=0;i<n;i++){
    const b=i*17+2,h=11.5-i*.8;
    g.fillStyle=fill;g.fillRect(-h,-b-15,2*h,15);
    for(let j=-1;j<=1;j++)line(j*h*.53,-b-3,j*h*.53,-b-10,'#b5baa0',2.6);
    at(0,-b-14,0,()=>{path('M-20 -3Q-14 1 -6 -7H6Q14 1 20 -3L15 1H-15Z',fill);},1-i*.045,1);
   }
   at(0,-n*17,0,()=>{path('M-18 -4Q-8 -5 0 -16Q8 -5 18 -4L12 -2H-12Z',fill);line(0,-25,0,-14,fill,1.6);oval(0,-21,1.9,1.9,fill);});
  },scale,scale);
 }
 tower(172,308,4,.79);
 function pine(x,y,size,ink){
  line(x,y,x,y-size,ink,size*.036);
  for(let i=0;i<13;i++){
   const k=i/12,w=size*(.03+k*.25)*(.85+.4*rnd()),z=y-size*(.97-k*.78);
   path('M'+(x-w)+' '+z+' Q'+(x-w*.52)+' '+(z-.06*size)+' '+x+' '+(z-.2*size)+' Q'+(x+w*.49)+' '+(z-.05*size)+' '+(x+w)+' '+z+' Q'+x+' '+(z+.027*size)+' '+(x-w)+' '+z,ink);
  }
 }
 for(let i=0;i<66;i++){const x=rnd()*286;pine(x,327-(260-x)*.18+17*rnd(),rnd()*19+8,'#41665b');}
 ridge([[-4,271],[74,312],[160,304],[225,321],[306,352],[326,366],[410,395],[683,470],[936,532],[965,545]],grad(0,269,0,404,'#43685e','#7f9b83','#a4b29a'),2);
 for(let i=0;i<22;i++){const x=766+rnd()*204;pine(x,373-(x-780)*.42+13*rnd(),20+57*rnd(),'#31574f');}
 ridge([[-4,555],[445,537],[555,479],[691,417],[737,379],[795,366],[858,318],[898,327],[942,286],[970,253]],grad(0,263,0,524,'#30594e','#50785f','#284c40'),2.7);
 const bird=(x,y,scale,angle)=>at(x,y,angle,()=>path('M-10 -3Q-4 -3 0 1 Q4 -4 12 -5Q4 -2 0 4Q-3 0 -10 -3','#3e5d55'),scale,scale);
 bird(257,129,.91,.18);bird(231,109,.68,-.05);bird(283,117,.53,-.14);bird(214,122,.48,.03);
 // Near leaves frame a distant landscape.
 function leaf(x,y,h,rot,col){
  at(x,y,rot,()=>path('M0 0Q-6 12 2 36Q5 12 0 0',col),h,h);
 }
 for(const [x,y,s] of [[85,-22,1],[980,25,-1],[965,240,-1],[12,405,1]]){
  at(x,y,0,()=>{
   const ink=y>200?'#133f38cb':'#285443bd';
   path('M-115 -28Q-7 15 60 87 M-28 16Q12 21 84 32 M15 42L4 108',null,ink,2);
   for(let i=0;i<18;i++){
    const q=rnd(),p=i%3;
    const a=p===0?(-55+115*q):p===1?(-30+113*q):14-9*q;
    const b=p===0?(2+83*q):p===1?16+16*q:41+65*q;
    const tilt=p===2?(i%2?-.58:.42):-1.23+(i%2?-.59:.76);
    leaf(a,b,.46+rnd()*.93,tilt,ink);leaf(a,b,.34+rnd()*.64,tilt+.47,ink);
   }
  },s*.78,.79);
 }
 g.fillStyle=grad(0,415,0,540,'#13332b00','#13332b25','#173a31b7');g.fillRect(0,415,960,125);
}
function lecturer(g,q,vol,t,energy){
 const {shape,path,line,oval,grad,at}=pen(g);
 const [sx,tilt,width,cx,cy,roll,yaw,pitch,rx,ry,fx0,fy0,lx,ly]=q;
 const theta=q[16]*rad,fanOpen=clip(q[17]),fl=q[18],palm=clip(q[19]),finger=clip(q[20]),grip=clip(q[21]);
 // Allow for the larger head and raised fan of this illustration.
 const tipX=fx0+fl*cos(theta),tipY=fy0+fl*sin(theta);
 const near=clip((cy+30-tipY)/19)*clip((.46-fanOpen)/.23)*clip((-theta-.16)/.36);
 const fx=fx0-near*clip(tipX-cx+23,0,21);
 const fy=fy0+clip(-tipY-49,0,22)*ease((-tipX-61)/22);
 const hx=mix(q[14],fx+fl*.76*cos(theta),grip),hy=mix(q[15],fy+fl*.76*sin(theta)+4.4,grip);
 const sr=[sx-width,-tilt],sl=[sx+width,tilt];
 const skin='#f2b47e',skinHi='#ffd5a2',skinLo='#b76e4b',edge='#794333';
 const shirt='#272f36',crease='#18232b',ink='#17262a';
 // Arms are separate articulated segments. The sleeve stays attached to the shoulder.
 function limb(x,y,u,v,r1,r2,f0,f1,f2,stroke){
  const l=Math.hypot(u-x,v-y),a=Math.atan2(v-y,u-x);
  at(x,y,a,()=>{
   const p=new Path2D();
   p.moveTo(0,-r1);p.bezierCurveTo(l*.28,-r1*1.12,l*.52,-(r1+r2)*.52,l,-r2);
   p.arc(l,0,r2,-pi/2,pi/2);p.bezierCurveTo(l*.64,r2*1.03,l*.3,r1*1.04,0,r1);p.arc(0,0,r1,pi/2,pi*1.5);p.closePath();
   const sign=cos(a)-sin(a)*.64>0?1:-1;
   shape(p,grad(0,-r1*sign,0,r1*sign,f0,f1,f1,f2),stroke,.48);
  });
 }
 function upper([x,y],u,v,side){
  const a=Math.atan2(v-y,u-x),l=Math.hypot(u-x,v-y);
  limb(mix(x,u,.50),mix(y,v,.50),u,v,10.2,8.5,skinHi,skin,skinLo,edge);
  at(x,y,a,()=>{
   const len=l*.70;
   const p=new Path2D();
   p.moveTo(-4,-11);p.quadraticCurveTo(len*.43,-14,len,-13.3);p.quadraticCurveTo(len+2.1,0,len+.5,13.7);
   p.lineTo(-2,11);p.bezierCurveTo(-15,9,-15,-9,-4,-11);
   shape(p,grad(0,-12*side,0,12*side,'#465054','#303a3f','#202b2e',crease),ink,.6);
   at(len-2,0,0,()=>{path('M0 -13 Q2 0 .3 13.5',null,'#131e25',.65);path('M-1 -12Q.8 2 -.6 12',null,'#77808266',.4);});
   line(len*.3,-6.2*side,len*.8,-9*side,'#78868350',.7);
  });
 }
 function fore(u,v,x,y,watch=false){
  const a=Math.atan2(y-v,x-u),l=Math.max(.01,Math.hypot(x-u,y-v));
  const z=Math.max(0,l-5.9);
  limb(u,v,u+z*cos(a),v+z*sin(a),8.45,5.73,skinHi,skin,'#c47a55','#8e523b');
  if(watch)at(u,v,a,()=>{
   at(Math.max(1,l-14.8),0,0,()=>{
    path('M-3.3 -6.8 Q-4.2 0 -3.4 6.96H3Q2 0 3.2 -6.7Z','#1d3233','#182729',.49);
    path('M-3.7 -4Q.2 -5.4 3.8 -4L4 2.8Q0 4 -3.8 2.9Z','#233a3b','#899796',.52);
    line(-2.4,-3.2,2.2,-3.25,'#cbddd4',.56);
   });
  });
 }
 function torso(){
  const [a,b]=sr,[d,e]=sl;
  const top=new Path2D();
  top.moveTo(sx-13,-11);top.bezierCurveTo(a+5,b-11,a-4,b-8,a-5,b);
  top.bezierCurveTo(a-2,b+40,-42,67,-42,113);top.quadraticCurveTo(0,118,42,113);
  top.bezierCurveTo(43,91,d+2,e+47,d+5,e);top.bezierCurveTo(d+4,e-9,d-7,e-10,sx+13,-11);
  top.quadraticCurveTo(sx,-12,sx-13,-11);
  shape(top,grad(a-4,-8,d+18,86,'#434e54','#303940','#273139','#252f35','#1d2930'),ink,.62);
  g.save();g.clip(top);
  path('M'+(a+3)+' '+b+'Q'+(a+11)+' 39 -43 92L-60 -10Z',grad(a,0,-18,0,'#101c24aa','#1c283011'));
  path('M'+(d-2)+' '+(e+7)+'Q'+(d-8)+' 38 42 100L55 0Z','#111d2645');
  path('M'+(a+6)+' '+(b-5)+'Q'+(a+31)+' 11 '+(d-3)+' 6 Q'+(sx-8)+' 22 '+(a+6)+' '+(b-5),'#6e79831c');
  path('M-37 56Q-22 76 13 84Q-23 78 -37 56M41 48Q35 64 -7 76Q39 60 41 48M-40 93Q-13 101 12 99L-40 97Z','#0b1e2544');
  path('M-35 70Q-14 83 -3 84M18 39L33 32M-41 90Q-24 94 -12 93',null,'#72808727',.79);
  path('M-30 18Q-24 20 -8 19 M-28 31Q-2 33 10 30',null,'#84939018',.6);
  g.restore();
  // A subtle stitched motif, collar and clip microphone.
  at(sx+20+4*yaw,15+tilt,.06,()=>{
   path('M-5 2L-1 -2L1 .1L2 -1.1L5 2Z',null,'#7a898988',.65);line(-3.1,3.4,3,3.4,'#85908e66',.45);
  });
  at(sx,-9,.025*tilt,()=>{
   path('M-16 -2Q-7 10 0 9Q10 9 16 -2 L11 -6 L-10 -5Z','#15242a');
   path('M-16 -1 Q-3 15 16 -.5 M-16.5 .4 Q-3 16 16.5 .4',null,'#687b7f66',.45);
  });
  const neck=new Path2D();
  neck.moveTo(cx-11,cy+7);neck.quadraticCurveTo(sx-10,-12,sx-13,-10);
  neck.quadraticCurveTo(sx,-.5,sx+13,-10);neck.quadraticCurveTo(sx+11,-19,cx+11,cy+7);
  shape(neck,grad(cx,-29,sx,-7,'#7a4432','#b86843','#efa675'),edge,.55);
  at(sx+12,-6,.42,()=>{
   path('M0 -3L3 -3Q4 -3 4 -2V4H-1V-2Z','#111f23','#07171a',.45);
   oval(1.35,-2.8,2.5,1.8,'#29393c','#465456',.48);
   line(2.4,.7,2.4,2.6,'#667477',.5);oval(.25,1,.48,.48,'#87b398');
  });
 }
 function face(){
  const y=yaw,side=Math.sign(y)||1,ay=Math.abs(y),h=pitch;
  const open=clip(vol*1.45),blink=clip(1-Math.abs(((t+1.86)%3.64)-3.42)/.093);
  const chin=20.5+.92*open;
  at(cx,cy,roll*.84+sin(t*2.8)*.008,()=>{
   // Sculpt the jaw and hairline around a turning head.
   for(const s of [1,-1]){
    if(s*y>.56)continue;
    at(s*17.9-y*2.7,1.8,s*-.21,()=>{
     oval(0,0,3.55,6,grad(-3,-6,2,5,skinHi,'#edab75','#c07b58'),edge,.6);
     path('M-1 -1Q0 -3 1 -1Q2 1 -.6 2',null,'#995237',.63);
    },s,1);
   }
   const p=new Path2D(),chinX=y*8;
   p.moveTo(-17.7,-10);p.bezierCurveTo(-20,-27,18,-28,18.3,-12);
   p.bezierCurveTo(19.2,-4,18.9,6,16.1+y*1.7,10);
   p.bezierCurveTo(13+y*2.8,16.7,chinX+6.1,chin,chinX,chin);
   p.bezierCurveTo(chinX-5.1,chin,-12+y*2.1,16.8,-16.2+1.6*y,10.2);
   p.bezierCurveTo(-18.9,5.4,-18.45,-3,-17.7,-10);
   shape(p,grad(-16,-10,19,10,'#ffd5a1','#f9c492','#edaa74','#d9885b'),'#713e31',.57);
   g.save();g.clip(p);
   const ox=8.65*y,oy=3.2*h;
   at(ox,oy,0,()=>{
    oval(-10.3,5.4,5.4,2.14,'#d972502f');oval(10,5.4,5.41,2.24,'#d972502e');
    path('M-15.5 7.3Q-8 20 8 17Q0 25 -15 20Z','#b15f4035');
    path('M-13.6 6.8Q-11.6 7.5 -9.8 7.16M7.2 6.45Q11.3 7.2 13.7 6.27',null,'#ab593233',.53);
   });
   at(-side*5,1,0,()=>{
    path('M-19 -15L-12 -16 Q-18 9 -2 20 L-24 16Z','#a9502c2d');
   },side,1);
   g.restore();
   // Short dark hair with warm reflected light.
   const curl=new Path2D();
   curl.moveTo(-18.1,1);curl.lineTo(-20,-8);curl.quadraticCurveTo(-21,-16,-16,-21);
   curl.lineTo(-17.3,-21.3);curl.quadraticCurveTo(-14,-25,-8,-25.3);
   curl.lineTo(-9.6,-26.2);curl.quadraticCurveTo(-1,-28.7,6,-26.8);
   curl.lineTo(5.6,-28);curl.quadraticCurveTo(22,-25,19.2,-6.1);curl.lineTo(18.3,1.5);curl.lineTo(16.9,-.6);
   curl.quadraticCurveTo(16.7+y*1.9,-12,11.8+y*4.25,-15.8+h*2);
   curl.quadraticCurveTo(1+y*6,-18.2+h*1.9,-12.5+y*4.4,-15.5+h*1.8);
   curl.quadraticCurveTo(-17.2+y*2.4,-9,-16.25+y*1.9,-1);
   curl.closePath();shape(curl,grad(-6,-27,1,0,'#354144','#212c32','#1c2527'),'#162529',.62);
   path('M-16 -20Q-8 -24 -2 -24.7 M-10 -19.6Q-5 -22 3 -23 M-19 -10L-18 -14M12 -22L16 -18',null,'#85929059',.55);
   path('M-18 -9L-18 -4M18.5 -8L18 -4 M-15 -16L-14 -17',null,'#bbb7a45f',.6);
   const ey=oy-3.7;
   const eye=(s)=>[ox+s*8.25*(1-ay*.12),ey+s*y*(-.65+h*.9),1-.59*Math.max(0,s*y)];
   for(const s of [-1,1]){
    const [x,z,k]=eye(s);
    if(s*y<.68)line(x+s*k*7.4,z-.96,s*18.2-y*1.7,-.52,'#17272a',1.13);
    at(x,z,.038*s,()=>{
     const f=(1-.89*blink)*(.93+energy*.07);
     path('M-5.7 -5.21Q-.4 -8.55 5.3 -6 L5 -4.9 Q-.8 -6.25 -5.3 -4.62Z','#3d332e');
     at(0,.35,0,()=>{
      path('M-3.78 .25Q-.73 -2.49 2.12 -1.26Q3.6 -.58 3.88 .38Q.45 1.69 -3.78 .25','#fff4df');
      oval(y*1.55,-.15,1.66,1.56,'#3f2920');
      oval(y*1.55+.17,.1,1.11,1.15,'#192628');oval(y*1.55-.53,-.82,.46,.43,'#fff8d9');
      path('M-3.85 .21Q-.44 -3.34 3.95 .27',null,'#4b332a',.65);
     },1,f);
     if(blink>.6)path('M-3.6 .5Q.3 1.74 3.9 .4',null,'#472e26',.68);
     path('M-3.2 3.1Q.2 3.84 3 2.8',null,'#bb754c',.33);
     path('M-6.89 -3.54 Q-6 -4.7 5.06 -4.28 Q7.85 -4.31 7 -1.15 L6.45 2.82 Q6.14 5.17 .87 5.18 Q-4.6 5.29 -5.68 3.5 Q-6.79 1.13 -6.89 -3.54Z','#defff224','#152527',1.12);
     path('M-5.62 -2.94Q-2.24 -3.39 2 -3.31M-4 -2.43L-5 -.32',null,'#fffff493',.75);
    },k,1);
   }
   const left=eye(-1),right=eye(1);
   path('M'+(left[0]+left[2]*6.7)+' '+(left[1]-.92)+'Q'+(ox+y*2.65)+' '+(ey-2.24)+' '+(right[0]-right[2]*6.5)+' '+(right[1]-.92),null,'#1c2627',1.19);
   at(ox,oy,0,()=>{
    const nx=y*3.55;
    path('M.2 -2Q'+(nx*.67+1.1)+' 2 '+(nx+1.1)+' 3.2 Q'+(nx+2.1)+' 4.4 '+(nx-.3)+' 5.35L-2.54 4.3Z','#d68c60');
    path('M-2.41 4.45Q'+nx+' 6.24 '+(nx+1.9)+' 4.52',null,'#975038',.55);
    path('M-.88 -.6L'+(nx-.51)+' 3.12',null,'#ffe8ab',.61);
   });
   at(ox*.87,10.46+oy*.85,-.06*y,()=>{
    const w=4.75+.48*cos(t*16)*open;
    const u=.61+3.46*open;
    path('M-'+w+' -.4 Q-.2 '+(-u+.46)+' '+w+' -.82Q4.17 '+(u*1.37)+' 0 '+(u*1.14)+' Q-4 '+(u*1.24)+' -'+w+' -.4','#712f24','#743420',.34);
    if(open>.14)path('M-3.93 -.4 Q.18 '+(-u+.92)+' 3.9 -.62 Q2 '+(.3*u)+' -3.34 .51Z','#ffe8c9');
    if(open>.39)oval(0,.78*u,2.52,.19*u,'#da7763');
    path('M-2.45 '+(u+1.95)+'q2.12 .83 4.3 -.17',null,'#b26247',.5);
   },1-ay*.35,1);
  });
 }
 function fan(){
  at(fx,fy,theta,()=>{
   const w=.037+fanOpen*1.10;
   const blade=new Path2D();blade.moveTo(-4,0);blade.arc(0,0,fl,-w,w);blade.closePath();
   shape(blade,'#6d4035','#392323',.62);
   const p=new Path2D();
   p.arc(0,0,fl-.89,-w,w);p.arc(0,0,fl*.33,w,-w,true);p.closePath();
   shape(p,grad(fl*.3,0,fl,-5,'#ccab82','#f6e3bd','#fff3d0','#ede0bc'),'#995438',.43);
   g.save();g.clip(p);
   oval(fl*.82,fl*.24,4.2,4.2,'#ce6643');
   path('M20 -53L36 -36L31 -34L40 -27L35 -14L46 -4L41 3L32 9L36 19L30 23L37 27L20 35L28 46L9 52 L0 -50Z','#97ac95');
   path('M13 -50L28 -37L24 -30L33 -18L24 -9L27 -2L20 9L33 15L26 24L21 27L28 34L9 41L6 -50Z','#506e60');
   path('M13 -50L15 -27L21 -20L15 -16L28 -11L21 0L25 7L22 12L29 23L19 33L12 41L0 50L0 -50Z','#244c41');
   for(let j=0;j<22;j++){
    let m=-w+2*w*j/22,z=-w+2*w*(j+1)/22;
    const f=new Path2D();f.moveTo(0,0);f.arc(0,0,fl,m,z);f.closePath();
    shape(f,j%2?'#483a2622':'#fff7d82e');
   }
   g.restore();
   for(let j=0;j<=11;j++){
    let a=-w+2*w*j/11;
    line(-3*cos(a),-3*sin(a),fl*.342*cos(a),fl*.342*sin(a),'#cc9265',.54);
   }
   for(const s of [-1,1]){
    line(-5.6,-5.6*Math.sin(w*s),fl*cos(w),s*fl*sin(w),'#682e2b',1.68);
    line(-4,-4*Math.sin(w*s),fl*.97*cos(w),s*fl*.97*sin(w),'#ba664a',.46);
   }
   oval(-2,0,1.78,1.78,'#583025');oval(-2,0,1,1,'#efbe67');
  });
 }
 function rightHand(){
  at(fx,fy,theta,()=>{
   path('M-5.1 -6.5Q-9.3 -2.8 -8.5 3.25Q-8 8 -2 7.7L5 5.6L7.7 1.8L1.3 -7Z',skin,edge,.57);
  });
  fan();
  at(fx,fy,theta,()=>{
   for(let i=0;i<4;i++){
    const n=-5.2+i*3.13,v=i<2?0:-.6;
    at(n,v,.05,()=>{
     path('M-1.9 4.4L-1.5 -1.9Q-1.5 -4.1 .53 -3.85Q1.92 -3.45 1.8 -.8L1.58 4.48Q.54 6.9 -1.9 4.4',grad(-.25,-3,0,5,skinHi,skin,'#d4855b'),edge,.39);
    });
   }
   path('M-7.72 3.23Q-9.65 -2.8 -5.29 -6.1Q-2.68 -7.81 1.4 -7.46Q5.65 -7.39 6.7 -6.19 Q7.9 -4.93 6.22 -3.69 Q4.96 -2.55 1.04 -3.27Q-1.13 -2.59 -2.38 -.27',grad(0,-6,0,2,skinHi,skin),edge,.56);
   path('M3 -5.7Q5 -6.67 5.84 -5.16',null,'#fff4d2',.5);
  });
 }
 function leftHand(){
  let a=Math.atan2(hy-ly,hx-lx);
  if(a< -1.98)a+=TAU;
  const z=clip(finger+palm),up=clip(finger+.41*palm);
  at(hx,hy,mix(a,(-1.33+Math.cos(t*3.6)*.068)*finger-.41*(1-finger),z),()=>{
   oval(0,0,9,6.3,grad(-6,-5,3,7,skinHi,skin,'#dd8c60'),edge,.47);
   for(let i=3;i>=0;i--){
    const y=-4.15+i*2.81;
    const ext=[10,11.4,10.58,8.2][i];
    const end=mix(6.25,6+ext,clip(palm+(i===0?finger:0)));
    const dy=y*(1+.89*palm)+2.55*finger;
    limb(4.1,y,end,dy,1.7,1.32,skinHi,skin,'#e49a70',edge);
   }
   at(-1.1,-3.2,mix(-.48,-.98,z),()=>{
    path('M-3 2.5Q-3 -2 0 -2.61L6 -2.7Q10 -1.8 7.8 .19L3 1.1Q1 3.67 -1.6 3.92',skin,edge,.46);
   });
   path('M1.4 -2.63 Q2.74 -1.1 1.3 .79',null,'#ba704b',.45);
  });
 }
 const bob=Math.sin(t*3.6)*.54;
 at(480,206+bob,0,()=>{
   path('M-38 104 H38 L44 148 H-44Z',grad(-40,111,41,127,'#243036','#1b252c','#152329'),'#132128',.7);
   path('M-33 116L-39 136M-1 117L-2 136M30 112L37 133',null,'#09191e82',.87);
   upper(sl,lx,ly,1);upper(sr,rx,ry,-1);torso();face();
   fore(lx,ly,hx,hy,true);leftHand();fore(rx,ry,fx,fy);rightHand();
 },2.6,2.6);
}
function mount(canvas){
 let back;
 const g=canvas.getContext('2d');
 return function render(q,vol=0,t=0,energy=0){
  if(!back||back.width!==canvas.width){
   back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;paper(back);
  }
  g.setTransform(1,0,0,1,0,0);g.drawImage(back,0,0);
  g.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);g.save();
  lecturer(g,q,vol,t,energy);g.restore();
 };
}
function breaks(raw,pieces,script){
 const env=Sound.envelope(raw,240),n=env.length,dur=raw.length/Sound.sr;
 const a=new Float32Array(n),med=env.slice().sort()[Math.floor(n*.85)]||.1;
 for(let i=0;i<n;i++){
  let sum=0,w=0;
  for(let j=-6;j<7;j++){
   if(i+j>=0&&i+j<n){
    const u=7-Math.abs(j);sum+=u*env[i+j];w+=u;
   }
  }
  a[i]=clip(sum/(w*med));
 }
 let frames=pieces?.length?pieces.map(x=>({lo:x.start+.028,hi:x.end+.028,text:x.display})):
  [{lo:0,hi:dur,text:script.replace(/\[[a-zA-ZüÜ]+[0-5]\]/g,'')}];
 const parts=[];
 for(const f of frames){
  const c=f.text.match(/[^，,。\n、！？?!；;：:]+[，,。！？?!；;：:、]*/gu)||[f.text];
  const chunks=c.map(v=>({text:v.trim(),weight:Math.max(1,[...v.replace(/[，,。！？?!；;：:、\s]/g,'')].length)})).filter(z=>z.text);
  if(!chunks.length)continue;
  const total=chunks.reduce((r,z)=>r+z.weight,0);
  let done=0,start=f.lo;
  chunks.forEach((ch,i)=>{
   done+=ch.weight;
   const isLast=i===chunks.length-1;
   let cut=f.hi;
   if(!isLast){
    const goal=f.lo+(f.hi-f.lo)*(done/total);
    const win=Math.min(.6,(f.hi-f.lo)*.17);
    let cost=Infinity;
    const lo=Math.max(start+.095,goal-win),hi=Math.min(f.hi-(chunks.length-i-1)*.08,goal+win);
    cut=Math.min(f.hi,Math.max(start,goal));
    for(let j=Math.round(lo*100);j<Math.round(hi*100);j++){
     const v=(a[j]||0)+.27*((j/100-goal)/win)**2;
     if(v<cost){cost=v;cut=j/100;}
    }
   }
   parts.push({text:ch.text,start,end:cut,weight:ch.weight});
   start=cut;
  });
  f.caption=parts.filter(x=>x.start+.002>=f.lo&&x.end<=f.hi+.002);
 }
 return {env,a,med,frames,parts,dur};
}
function kindOf(txt,pid){
 if((txt.match(/和/g)||[]).length>=2||/其一|第一.*第二|、.*、|都有关系|总结起来|有的同学.*有的同学/.test(txt))return 'recap';
 if(/这棵|那棵|这株|这块|那棵|图上|眼前|旁边|右边|左边|这幅|这张|这座|指着|请看/.test(txt))return 'tree';
 if(/地方|这一带|两岸|地势|辽阔|周围|周边|那一片|这片|沿途|这条路|这条河|那条河|大地|范围/.test(txt))return 'place';
 if(/强调|大家注意|要注意|关键|重要|记住|别忘|正是|才是|本人|究竟是他/.test(txt))return 'point';
 if(/[？?]|有没有|为什么|大家想想|怎么回事|对不对/.test(txt))return 'ask';
 return ['explain','ask','point'][pid]||'explain';
}
const beats={ask:.27,point:.78,place:.59,tree:.49,recap:.53,explain:.30};
function makePlan(take,choice='auto'){
 const z=take.motionInfo||(take.motionInfo=breaks(take.raw,take.parts,take.text));
 const rows=z.frames.map((f,k)=>{
  const kind=choice==='auto'?kindOf(f.text,take.pid):choice;
  const lo=k?(f.lo+z.frames[k-1].hi)*.5:0,hi=k<z.frames.length-1?(f.hi+z.frames[k+1].lo)*.5:z.dur;
  const len=hi-lo;
  const goal=beats[kind];
  const cue=kind==='ask'?/[?？]|为什么|有没有/:kind==='point'?/本人|注意|关键|重要|就是|强调|记住/:kind==='place'?/两岸|这片|地方|地势|范围/:kind==='tree'?/这棵|角落|这座|这条|这幅|这张|眼前|旁边/:null;
  const ending=kind==='point'&&(f.caption||[]).at(-1);
  const match=ending&&/^(?:是|叫|就是|正是|才是|这就是)/.test(ending.text)?ending:cue&&(f.caption||[]).find(d=>cue.test(d.text));
  let pivot=lo+len*goal;
  if(match){
    const pos=Math.max(0,match.text.search(cue));
    pivot=match.start+(match.end-match.start)*clip((pos+1)/match.text.length,.15,.8);
    pivot=lo+len*clip((pivot-lo)/len,.21,.77);
  }
  let peak=0,score=-2;
  for(let i=Math.max(0,Math.floor((pivot-.26)*100));i<Math.min(z.a.length,Math.ceil((pivot+.26)*100));i++){
   const r=z.a[i]-Math.abs(i/100-pivot)*1.6;
   if(r>score){score=r;peak=i/100;}
  }
  const focus=clip((mix(pivot,peak,.52)-lo)/len,Math.max(.19,goal-.23),Math.min(.84,goal+.23));
  const span=clip(len/((TRACKS[kind].length/15)*.72),.27,1);
  const a=clip(goal-focus*span,0,1-span),b=a+span;
  const anchor=clip(mix((goal-a)/span,focus,.27),.1,.9);
  return {kind,lo,hi,focus,a,b,anchor,text:f.text};
 });
 const partAt=(list,time)=>list.find(x=>time<=(x.hi??x.end))||list.at(-1);
 function at(row,time){
   const x=clip((time-row.lo)/(row.hi-row.lo));
   const phase=x<row.focus?(x/row.focus)*row.anchor:row.anchor+(1-row.anchor)*(x-row.focus)/(1-row.focus);
   return pose(row.kind,mix(row.a,row.b,phase));
 }
 function frame(seconds){
  const time=clip(seconds*take.speed,0,z.dur-.0001),m=partAt(rows,time),i=rows.indexOf(m);
  let q=at(m,time);
  const prev=rows[i-1],next=rows[i+1];
  if(prev){
   const blend=Math.min(.28,(m.hi-m.lo)*.24,(prev.hi-prev.lo)*.24);
   const w=ease(.5+(time-m.lo)/(2*blend));
   if(w<1){const a=at(prev,time);q=q.map((v,j)=>mix(a[j],v,w));}
  }
  if(next){
   const blend=Math.min(.28,(m.hi-m.lo)*.24,(next.hi-next.lo)*.24);
   const w=ease(.5+(time-m.hi)/(2*blend));
   if(w>0){const a=at(next,time);q=q.map((v,j)=>mix(v,a[j],w));}
  }
  const b=clip(Math.round((time+.018)*100),0,z.env.length-1);
  const v=clip((z.env[b]+(z.env[b-1]||0)+(z.env[b+1]||0))/(3*z.med));
  const vol=clip(.74*v+.26*z.a[b]);
  const cap=partAt(z.parts,time);
  return {q,t:time,vol:vol**.78,energy:z.a[b],kind:m.kind,title:captions[m.kind],origin:origins[m.kind],text:cap?.text||m.text,caption:cap};
 }
 return {rows,frame,duration:z.dur/take.speed};
}
function titleCard(canvas,frame,clock,duration){
 const g=canvas.getContext('2d');g.save();g.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);
 const font='-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
 const {shape,grad}=pen(g);
 function tag(s,right){
  g.font='bold 17px '+font;g.textBaseline='middle';
  const w=g.measureText(s).width+34,x=right?936-w:24;
  const p=new Path2D();p.roundRect(x,22,w,36,18);shape(p,'#183b32e0');
  g.textAlign='center';g.fillStyle='#fffbe8';g.fillText(s,x+w/2,40.8);
 }
 tag('听讲  ·  AI 合成语音与动作',false);tag(frame.title,true);
 g.fillStyle=grad(0,420,0,540,'#10372c00','#0c2a24a6','#0c2a24f0');g.fillRect(0,420,960,120);
 let size=30;g.font='bold '+size+'px '+font;
 while(size>17&&g.measureText(frame.text).width>888){size--;g.font='bold '+size+'px '+font;}
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffbec';g.shadowColor='#10281f';g.shadowBlur=6;
 g.fillText(frame.text,480,486,894);g.shadowBlur=0;g.fillStyle='#f4b881';g.fillRect(0,535,960*clip(clock/duration),5);g.restore();
}
return {labels,origins,captions,pose,mount,makePlan,titleCard};
})();
