'use strict';
const $=id=>document.getElementById(id), c=$('c'),ctx=c.getContext('2d',{alpha:false,willReadFrequently:true}),statusEl=$('status');
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI;
let img,duration=6000,raf=0,busy=false,at=0;
let W,H,frame,ink,paper,original,background,texture,parts=[],edit="",points=[],active=0,drag=false;

function clearLink(){
 if($('link').hasAttribute('href'))URL.revokeObjectURL($('link').href);
 $('link').removeAttribute('href');$('link').hidden=true;$('save').hidden=false;statusEl.textContent='';
}
// Local graphite contrast from Kreska, with two scales and broken cross-hatching.
function prepare(){
 const retainEmpty=!!background&&!parts.length;
 const scale=parseInt($('size').value)/Math.max(img.width,img.height);
 W=c.width=2*Math.max(1,Math.round(img.width*scale/2));
 H=c.height=2*Math.max(1,Math.round(img.height*scale/2));
 ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,W,H);
 frame=ctx.getImageData(0,0,W,H);
 ({ink,paper}=graphite(frame,W,H));
 if(!retainEmpty&&!parts.length)autoCut();
 paint();
}
function surface(w=W,h=H){
 const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d',{willReadFrequently:true});
}
// Look for a single compact warm bloom against cooler foliage. Ignore similar
// colours near the frame border. Each ray must cross a real colour boundary.
function bloomContour(){
 if(Math.min(W,H)<100)return null;
 const a=frame.data,m=Math.min(W,H),N=720;
 function red(x,y){const k=4*(Math.round(y)*W+Math.round(x));return a[k]-.5*(a[k+1]+a[k+2])}
 let x=0,y=0,count=0;
 const stride=Math.max(1,Math.round(m/200));
 for(let j=Math.floor(H*.28);j<H*.72;j+=stride)
  for(let i=Math.floor(W*.28);i<W*.72;i+=stride){
   if(red(i,j)>38){x+=i;y+=j;count++}
  }
 if(count<.055*W*H/(stride*stride))return null;
 x/=count;y/=count;
 const rays=Array.from({length:N},(_,i)=>[Math.cos(tau*i/N),Math.sin(tau*i/N)]);
 let dist=[],quality=0;
 for(let pass=0;pass<2;pass++){
  quality=0;dist=[];
  for(const [u,v] of rays){
   const sample=r=>red(x+r*u,y+r*v);
   let radius=0,score=0;
   const step=Math.max(1,m/400);
   for(let r=Math.round(m*.15);r<m*.455;r++){
    const X=x+(r+step*4)*u,Y=y+(r+step*4)*v;
    if(X<1||X>=W-1||Y<1||Y>=H-1)break;
    const inside=sample(r-step),outside=sample(r+step);
    if(inside<20||outside>20||sample(r+step*4)>22)continue;
    const s=inside-outside+.35*(sample(r-3*step)-sample(r+step*3));
    if(s>score){score=s;radius=r}
   }
   if(score>32)quality++;
   dist.push(radius);
  }
  if(quality<N*.88)return null;
  const median=dist.slice().sort((a,b)=>a-b)[N/2];
  const good=dist.map(r=>Math.abs(r-median)<median*(pass ? .15 : .27));
  if(good.filter(Boolean).length<N*(pass ? .94 : .87))return null;
  for(let i=0;i<N;i++)if(!good[i]){
   let l=1,r=1;
   while(!good[(i-l+N)%N])l++;
   while(!good[(i+r)%N])r++;
   dist[i]=(dist[(i-l+N)%N]*r+dist[(i+r)%N]*l)/(l+r);
  }
  if(!pass){
   for(let i=0;i<N;i++){x+=2*dist[i]*rays[i][0]/N;y+=2*dist[i]*rays[i][1]/N}
  }
 }
 const g=surface();g.beginPath();let bottom=0;
 for(let i=0;i<N;i++){
  const nearby=[-2,-1,0,1,2].map(j=>dist[(i+j+N)%N]).sort((a,b)=>a-b);
  // Limit narrow spikes where a ray hit a second flower or the stem.
  const local=Array.from({length:41},(_,j)=>dist[(i+j-20+N)%N]).sort((a,b)=>a-b)[20];
  const r=Math.max(local-m*.011,Math.min(local+m*.011,nearby[2]))+m*.0015,X=x+r*rays[i][0],Y=y+r*rays[i][1];
  g.lineTo(X,Y);bottom=Math.max(bottom,Y);
 }
 g.closePath();g.fill();
 return {mask:g.canvas,automatic:true,bloom:true,name:'Kwiat',x:x/W,y:bottom/H,cx:x/W,cy:y/H,action:'nod',power:34};
}
// A small colour model of the border separates an isolated subject from its backdrop.
function autoCut(){
 const flower=bloomContour();
 if(flower){parts=[flower,...parts.filter(p=>p.art)];active=0;return}
 const scale=260/Math.max(W,H),w=Math.max(2,Math.round(W*scale)),h=Math.max(2,Math.round(H*scale));
 const g=surface(w,h);g.drawImage(img,0,0,w,h);
 const a=g.getImageData(0,0,w,h).data,n=w*h,hist=new Float32Array(4096),bins=new Uint16Array(n);
 for(let i=0;i<n;i++){
  const x=i%w,y=i/w|0,r=a[4*i]>>4,b=a[4*i+2]>>4,v=a[4*i+1]>>4;
  bins[i]=r*256+v*16+b;
  if(x>w*.11&&x<w*.89&&y>h*.11&&y<h*.89)continue;
  for(let j=Math.max(0,r-1);j<=Math.min(15,r+1);j++)
   for(let k=Math.max(0,v-1);k<=Math.min(15,v+1);k++)
    for(let l=Math.max(0,b-1);l<=Math.min(15,b+1);l++)hist[j*256+k*16+l]++;
 }
 const mask=Uint8Array.from(bins,b=>hist[b]<n*.00055?1:0);
 function fill(start,from,to){
  const q=[start];mask[start]=to;
  for(let i=0;i<q.length;i++){
   const j=q[i];
   for(const k of [j-w,j+w,j%w?j-1:-1,(j+1)%w?j+1:-1])if(mask[k]===from){q.push(k);mask[k]=to}
  }
  return q;
 }
 let best=[],score=0;
 for(let i=0;i<n;i++)if(mask[i]===1){
  const group=fill(i,1,2);
  if(group.length<n*.009)continue;
  let rank=0;
  for(const j of group)rank+=Math.exp(-8*((j%w/w-.5)**2+((j/w|0)/h-.5)**2));
  if(rank>score){score=rank;best=group}
 }
 parts=parts.filter(p=>p.art);active=0;
 if(best.length<n*.015||best.length>n*.78)return;
 mask.fill(0);for(const j of best)mask[j]=1;
 for(let i=0;i<n;i++)if((i<w||i>=n-w||i%w===0||i%w===w-1)&&!mask[i])fill(i,0,2);
 const rgba=g.createImageData(w,h);
 let x0=w,x1=0,y0=h,y1=0,area=0;
 for(let i=0;i<n;i++)if(mask[i]!==2){
  area++;rgba.data[4*i+3]=255;
  x0=Math.min(x0,i%w);x1=Math.max(x1,i%w);y0=Math.min(y0,i/w|0);y1=Math.max(y1,i/w|0);
 }
 g.putImageData(rgba,0,0);
 // A scattered colour patch is unsafe to rotate automatically.
 const uncertain=area/((x1-x0+1)*(y1-y0+1))<.55||area<n*.045;
 parts.unshift({mask:g.canvas,automatic:true,uncertain,name:'Obiekt',x:(x0+x1)/2/w,y:y1/h,cx:(x0+x1)/2/w,cy:(y0+y1)/2/h,action:uncertain?'still':'tilt',power:uncertain?20:12});
}
function paint(){
 const pressure=+$('lead').value*3.48+56,grain=+$('grain').value*.021;
 original=surface();texture=surface();
 const a=original.createImageData(W,H),b=texture.createImageData(W,H);
 for(let i=0;i<W*H;i++){
  const k=4*i,v=255-Math.min(226,ink[i]*pressure),t=246+paper[i]*grain*.8;
  a.data[k]=a.data[k+1]=a.data[k+2]=v;a.data[k+3]=255;
  b.data[k]=t;b.data[k+1]=t-3;b.data[k+2]=t-10;b.data[k+3]=255;
 }
 original.putImageData(a,0,0);texture.putImageData(b,0,0);
 rebuild();
}
// Build each sprite from the untouched sketch. Repair the stationary plate only once.
function rebuild(){
 const all=surface();
 for(const p of parts){
  if(p.art){shadeArt(p);continue}
  const g=surface();
  if(p.mask)g.drawImage(p.mask,0,0,W,H);
  else{g.beginPath();for(const [x,y] of p.path)g.lineTo(x*W,y*H);g.closePath();g.fill()}
  all.drawImage(g.canvas,0,0);
  g.globalCompositeOperation='source-in';g.drawImage(original.canvas,0,0);
  p.sprite=g.canvas;
 }
 background=surface();background.drawImage(original.canvas,0,0);
 if(parts.some(p=>!p.art)){
  // Diffuse graphite tone from the outside of the hole at a reduced resolution.
  const s=Math.min(1,300/Math.max(W,H)),w=Math.max(2,Math.round(W*s)),h=Math.max(2,Math.round(H*s)),g=surface(w,h);
  g.drawImage(all.canvas,0,0,w,h);const m=g.getImageData(0,0,w,h).data;
  g.drawImage(original.canvas,0,0,w,h);const out=g.getImageData(0,0,w,h);
  const grey=new Float32Array(w*h),hole=[];
  for(let j=0;j<w*h;j++){
   const x=j%w,y=j/w|0;
   if([j,j-1,j+1,j-w,j+w].some(k=>m[4*k+3]>3)){hole.push(j);grey[j]=218}
   else grey[j]=out.data[4*j];
  }
  for(let pass=0;pass<110;pass++)for(const j of hole){
   const avg=(grey[j%w?j-1:j]+grey[(j+1)%w?j+1:j]+(grey[j+w]??grey[j])+(grey[j-w]??grey[j]))*.25;
   grey[j]+=1.83*(avg-grey[j]);
  }
  for(let i=0;i<w*h;i++)out.data[4*i]=out.data[4*i+1]=out.data[4*i+2]=grey[i];
  g.putImageData(out,0,0);
  const patch=surface();for(const [x,y] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])patch.drawImage(all.canvas,x,y);
  patch.globalCompositeOperation='source-in';
  patch.drawImage(g.canvas,0,0,W,H);background.drawImage(patch.canvas,0,0);
 }
 sync();clearLink();draw(at);
}
function sync(){
 const p=parts[active];
 $('layers').replaceChildren(...(parts.length?parts.map((v,i)=>new Option(v.name,i)): [new Option('Brak wycięcia',0)]));
 $('layers').value=active;
 $('action').value=p?.action||'still';$('power').value=p?.power??0;
 $('power').previousElementSibling.value=(p?.power??0)+'%';
 $('amount').hidden=['still','spin'].includes($('action').value);
 $('info').textContent=W+' × '+H+'  ·  Warstwy: '+parts.length;
 $('tip').textContent=edit==='cut'?'Obrysuj element palcem lub zaznacz kolejne punkty. Wytnij zamknie obrys.':edit==='pivot'?'Dotknij miejsca połączenia, np. barku, nasady skrzydła lub łodygi.':!p?'Obrysuj część zdjęcia, którą chcesz ożywić.':p.action==='joint'?'Wybierz część i ustaw zakres. Usunięcie obejmuje całą kończynę.':p.bloom?'Cała korona porusza się wokół nasady. Siłę ugięcia ustawisz w zakresie ruchu.':p.uncertain?'Niepewny obrys. Sprawdź zaznaczenie, obrysuj cały obiekt lub wybierz ruch ręcznie.':p.automatic?'Sprawdź wycięcie. Własny obrys zastąpi automatyczny.':'Każda część ma własną oś i ruch. Kolejne obrysy dodają warstwy.';
 $('editor').hidden=!edit;$('finish').hidden=$('undo').hidden=edit!=='cut';
 document.querySelectorAll('button,input,select').forEach(el=>el.disabled=busy||!!edit&&!['undo','finish','cancel'].includes(el.id));
 if(p?.action==='joint')$('action').disabled=true;
 if(edit==='joints'){
  const leg=+$('which').value>=2;
  $('tip').textContent='Wskaż kolejno '+(leg?'biodro, kolano i kostkę.':'bark, łokieć i nadgarstek.');
  $('undo').hidden=$('finish').hidden=false;
 }
 $('finish').textContent=edit==='joints'?'Połącz':'Wytnij';
 if(!p)for(const id of ['layers','pivot','remove','power','action'])$(id).disabled=true;
 if(!p&&!$('butterfly').checked)$('save').disabled=true;
 if(parts.filter(p=>!p.art).length>=6&&!parts[0].automatic&&parts[0].action!=='joint')$('cut').disabled=true;
 syncMotion(p);syncTimeline();
}
function localPose(p,t,i){
   if(p.action==='joint')return jointPose(p,t);
   const m=Math.min(W,H),phase=tau*t,a=p.power/100,beat=Math.sin(phase+i*.65);
   let dx=0,dy=0,angle=0;
   if(p.action==='nod'){
    // A small pivot at the base, plus a smooth load and release on contact.
    const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
    const load=$('butterfly').checked&&!solo?ease((t-.445)/.055)-ease((t-.63)/.085):0;
    angle=a*(.052*Math.sin(phase)+.013*Math.sin(phase*2)-.018*load);
    dy=(p.y-p.cy)*H*a*.044*load;
   }
   if(p.action==='tilt')angle=a*.52*beat;
   if(p.action==='spin')angle=phase;
   if(p.action==='fly'){dx=m*a*.28*beat;dy=-m*Math.abs(a)*.15*beat*beat;angle=-beat*a*.18}
   if(p.action==='jump'){
    const z=(t*2+i*.13)%1,q=clamp((z-.12)/.74);
    dy=-m*a*.31*4*q*(1-q);angle=a*.22*Math.sin(q*tau);
   }
   return {dx,dy,angle};
}
// Cel animation. Each wing pose has its own outline and vein endpoints.
function butterfly(t,period){
 const p=parts.find(q=>!q.art&&onScreen(q,current()));
 let x=.44*W,y=.415*H,heading=.65;
 if(p){
  const {dx,dy,angle}=poseAt(p,t,p.phaseIndex??0,at);
  const u=(p.cx-p.x)*W-.06*H,v=(p.cy-p.y-.085)*H;
  x=p.x*W+dx+u*Math.cos(angle)-v*Math.sin(angle);
  y=p.y*H+dy+u*Math.sin(angle)+v*Math.cos(angle);
  heading+=angle;
 }
 const keys=[[0,-.17,.23,1.08],[.17,.16,.28,.8],[.31,.29,.12,1.55],[.46,x/W,y/H,heading],[.63,x/W,y/H,heading],[.77,.67,.24,1.3],[.88,.89,.34,1.75],[1,1.18,.15,1.08]];
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],u=clamp((t-a[0])/(b[0]-a[0])),f=u*u*(3-2*u);
 const mix=k=>{
  const before=keys[i-2]||a,after=keys[i+1]||b;
  const left=i===4||i===5?0:(b[k]-before[k])*.5;
  const right=i===3||i===4?0:(after[k]-a[k])*.5;
  return a[k]+(b[k]-a[k])*f+u*(1-u)*((1-u)*left-u*right);
 };
 const beats=t*24-18*Math.min(.17,Math.max(0,t-.46)),flap=Math.floor(beats*period/1000)%8;
 const pose=[0,1,2,3,4,3,2,1][flap];
 const [tip,top,tail,low]=[[58,-51,44,37],[52,-54,41,38],[39,-57,32,36],[23,-55,19,32],[8,-48,8,29]][pose];
 ctx.save();ctx.translate(mix(1)*W,mix(2)*H);ctx.rotate(mix(3));ctx.scale(Math.min(W,H)/570,Math.min(W,H)/570);
 ctx.fillStyle='#252421';ctx.strokeStyle='#282724';ctx.lineCap='round';
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  ctx.beginPath();ctx.moveTo(1,-8);
  ctx.bezierCurveTo(tip*.45,-39,tip*.88,top-5,tip,top);
  ctx.bezierCurveTo(tip+5,top+9,tip*.87,-10,tail*.81,0);
  ctx.bezierCurveTo(tail*1.13,11,tail*.95,low-1,tail*.55,low);
  ctx.bezierCurveTo(tail*.33,low+4,4,20,1,4);ctx.closePath();
  ctx.fillStyle='#e6e2d9';ctx.fill();ctx.lineWidth=2;ctx.stroke();
  ctx.save();ctx.clip();ctx.lineWidth=.55;
  for(let n=-44;n<68;n+=2.2){
   ctx.beginPath();ctx.moveTo(n,-60);ctx.lineTo(n+28,44);ctx.strokeStyle='#514c4455';ctx.stroke()
  }
  ctx.strokeStyle='#373431';ctx.lineWidth=1.2;
  for(const [X,Y] of [[tip,top],[tip,top*.62],[tip*.91,-14],[tail,0],[tail,15],[tail*.71,low],[tail*.36,low]]){
   ctx.beginPath();ctx.moveTo(1,-4);ctx.quadraticCurveTo(X*.55,Y*.23-2,X,Y);ctx.stroke()
  }
  ctx.fillStyle='#292724';ctx.beginPath();ctx.moveTo(tip*.46,top*.68);ctx.quadraticCurveTo(tip*.91,-29,tip*.72,-7);ctx.lineTo(tip+6,-18);ctx.lineTo(tip+5,top-6);ctx.closePath();ctx.fill();
  ctx.fillStyle='white';for(let j=0;j<4;j++){ctx.beginPath();ctx.arc(tip*(.87-.02*j),top+10+j*5,1.45,0,tau);ctx.fill()}
  ctx.restore();
  ctx.beginPath();ctx.moveTo(0,-11);ctx.quadraticCurveTo(3,-22,9,-25);ctx.lineWidth=.95;ctx.stroke();ctx.restore()
 }
 ctx.beginPath();ctx.ellipse(0,3,2.7,18,0,0,tau);ctx.fill();ctx.beginPath();ctx.arc(0,-13,3.8,0,tau);ctx.fill();ctx.restore();
}
function draw(ms){
 if(!background)return;
 ms=frameMs(frameAt(ms));at=ms;
 const t=(ms%duration)/duration;
 const designing=motionEdit();
 ctx.drawImage(edit&&!designing?original.canvas:background.canvas,0,0);
 if(!edit||designing){
  drawLayers(t,ms);
  if($('butterfly').checked&&!solo){
   const flower=parts.find(p=>p.bloom);
   butterfly(flower?layerPhase(flower,current()):t,flower?frameMs(flower.period):duration);
  }
 }
 ctx.globalCompositeOperation='multiply';ctx.drawImage(texture.canvas,0,0);ctx.globalCompositeOperation='source-over';
 if(designing)drawGuide();
 else if(edit){
  ctx.save();ctx.fillStyle='#2851ff42';ctx.strokeStyle='#224cf0';ctx.lineWidth=W/360;
  if(edit==='cut'||edit==='joints'){
   ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x*W,y*H);if(edit==='cut')ctx.fill();ctx.stroke();
   for(const [x,y] of points){ctx.beginPath();ctx.arc(x*W,y*H,W/210,0,tau);ctx.fill()}
  }else{
   const p=parts[active];ctx.beginPath();ctx.arc(p.x*W,p.y*H,W*.015,0,tau);ctx.fill();ctx.stroke()
  }
  ctx.restore();
 }
 showFrame(frameAt(ms));
}
function pause(){cancelAnimationFrame(raf);raf=0;$('play').textContent='▶︎';$('play').setAttribute('aria-label','Odtwórz')}
function play(){
 pause();const [lo,hi]=playBounds(),offset=frameAt(at);
 const start=performance.now()-frameMs(offset<lo||offset>=hi?0:offset-lo);
 $('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pauza');
 function next(now){if(now>=start){const f=lo+Math.floor((now-start)*FPS/1000)%(hi-lo);if(frameAt(at)!==f)draw(frameMs(f))}raf=requestAnimationFrame(next)}
 raf=requestAnimationFrame(next);
}
$('play').onclick=()=>raf?pause():play();

function refresh(){clearLink();sync();draw(at)}
$('length').onchange=resizeClock;
$('size').onchange=prepare;
for(const id of ['grain','lead']){
 const el=$(id);el.oninput=()=>{el.previousElementSibling.value=el.value+'%';if(frame)paint()};el.oninput();
}
$('layers').onchange=e=>{active=+e.target.value;sync()};
$('action').onchange=e=>{parts[active].action=e.target.value;refresh();play()};
$('power').oninput=e=>{parts[active].power=+e.target.value;refresh()};
$('butterfly').onchange=refresh;
$('remove').onclick=()=>{if(parts[active].action==='joint'){
  const i=active-active%2;parts.splice(i,2);
  parts.forEach((p,j)=>{if(p.action==='joint'&&j%2)p.parent=j-1});
  active=0;
 }else{parts.splice(active,1);active=Math.max(0,active-1)}
 rebuild()};
$('reset').onclick=()=>{autoCut();rebuild();play()};
function startEdit(type){
 pause();points=[];edit=type;sync();draw(0);c.scrollIntoView({block:'nearest'});
}
$('cut').onclick=()=>startEdit('cut');
$('pivot').onclick=()=>parts[active]?.art?beginMotion('pin'):startEdit('pivot');
$('cancel').onclick=()=>{edit='';sync();play()};
$('undo').onclick=()=>{points.pop();draw(0)};
$('finish').onclick=()=>{
 if(edit==='joints'){
  if(points.length!==3){$('tip').textContent='Wskaż dokładnie trzy stawy.';return}
  try{manualRig()}catch(e){$('tip').textContent=e.message}
  return
 }
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
 const area=points.reduce((s,[x,y],i)=>{const [u,v]=points[(i+1)%points.length];return s+x*v-u*y},0);
 if(points.length<3||Math.abs(area)<.0001){$('tip').textContent='Zaznacz co najmniej trzy punkty wokół elementu.';return}
 if(parts[0]?.automatic||parts[0]?.action==='joint')parts=parts.filter(p=>p.art);
 active=parts.length;parts.push({name:'Część '+[1,2,3,4,5,6].find(n=>!parts.some(p=>p.name==='Część '+n)),path:points,x,y,cx:x,cy:y,action:'tilt',power:48});
 edit='';rebuild();play();
};
function mark(e){
 const r=c.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width),y=clamp((e.clientY-r.top)/r.height);
 if(edit==='pivot'){Object.assign(parts[active],{x,y});edit='';refresh();play();return}
 if(edit==='joints'&&points.length>=3)return;
 const last=points.at(-1);
 if(last&&Math.hypot((last[0]-x)*r.width,(last[1]-y)*r.height)<3)return;
 points.push([x,y]);draw(0);
}
c.onpointerdown=e=>{if(!edit||busy||motionEdit())return;drag=true;c.setPointerCapture(e.pointerId);mark(e)};
c.onpointermove=e=>{if(drag&&edit==='cut')mark(e)};
c.onlostpointercapture=c.onpointerup=c.onpointercancel=()=>drag=false;
function load(source,demo=false){
 $('importNote').textContent='';
 window.dispatchEvent(new Event('kreska-load'));
 resetClock();poseData=null;$('poseNote').textContent='Detekcja pobiera model przez internet. Zdjęcie zostaje na urządzeniu. Nowy szkielet zastąpi wycięcia.';img=source;background=null;parts=[];active=0;at=0;$('credit').hidden=!demo;$('butterfly').checked=demo;
 prepare();play();
}
function lock(value){busy=value;sync()}
let poseData=null;
const example=new Image();
example.onload=()=>load(example,true);
example.src=demoURL;
$('demo').onclick=()=>load(example,true);
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const url=URL.createObjectURL(file),source=new Image();e.target.value='';lock(true);pause();
 try{source.src=url;await source.decode();load(source)}
 catch(err){console.error(err);statusEl.textContent='Nie udało się odczytać obrazu. Spróbuj JPG lub PNG.'}
 finally{URL.revokeObjectURL(url);lock(false)}
};
$('save').onclick=async()=>{
 const running=raf,pos=at;pause();lock(true);clearLink();
 try{
  let blob;try{blob=await encode()}catch{blob=await record()}
  const link=$('link'),ext=blob.type.includes('mp4')?'mp4':'webm';
  link.href=URL.createObjectURL(blob);link.download='Kreska-Ruch-'+W+'x'+H+'-'+duration/1000+'s.'+ext;
  link.textContent='Pobierz '+ext.toUpperCase()+' · '+(blob.size/1e6).toFixed(1)+' MB';
  link.hidden=false;$('save').hidden=true;statusEl.textContent='Film jest gotowy.';
 }catch(err){console.error(err);statusEl.textContent='Eksport przerwany. Spróbuj w Chrome lub Safari i pozostaw kartę aktywną.'}
 finally{lock(false);draw(pos);if(running)play()}
};

function graphite(frame,W,H,isolated=false){
 const n=W*H,s=W+1,L=new Float32Array(n),sum=new Float64Array(s*(H+1));
 const ink=new Float32Array(n),paper=new Float32Array(n);

 let seed=7831;const rand=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
 for(let y=0,i=0;y<H;y++){
  let row=0;
  for(let x=0;x<W;x++,i++){
   const k=i*4,a=frame.data;
   row+=L[i]=.26*a[k]+.64*a[k+1]+.1*a[k+2];
   sum[(y+1)*s+x+1]=sum[y*s+x+1]+row;
  }
 }
 function mean(x,y,r){
  const l=Math.max(0,x-r),t=Math.max(0,y-r),b=Math.min(H,y+r+1),q=Math.min(W,x+r+1);
  return (sum[b*s+q]-sum[b*s+l]-sum[t*s+q]+sum[t*s+l])/((q-l)*(b-t));
 }
 const u=Math.max(W,H)/1280;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const v=L[i],near=mean(x,y,Math.round(4*u)),far=mean(x,y,Math.round(35*u));
  const edge=Math.max(0,(mean(x,y,1)-v)/(near+45));
  const tone=clamp(.38*(229-v)/210+.53*(far-v)/(far+52)+.28*(near-v)/(near+35));
  const wobble=.55*Math.sin(x*.076+y*.03)+rand()*.84;
  const h1=clamp(1.6*Math.sin((x+y*.69)*1.46/u+wobble));
  const h2=clamp(1.8*Math.sin((x*.61-y)*1.22/u+wobble));
  const border=isolated?1:clamp(5*Math.min(x/W,1-x/W,y/H,1-y/H)+.055*wobble);
  ink[i]=(.18+.82*border*border*(3-2*border))*Math.min(1.4,edge*2.35+tone*(.46+.76*h1+.52*h2*clamp(tone*3-.6)+rand()*.39));
  paper[i]=(rand()+rand()-1)*21+2*Math.sin(y*.78+Math.sin(x*.06))+3*((x/W-.5)**2+(y/H-.5)**2);
 }
 return {ink,paper};
}
