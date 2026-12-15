'use strict';
// Coordinates are fractions of the original scene. The artwork owns its alpha,
// never the background plate. The shared paper texture is applied after compositing.
let draft=null,artNumber=0,layerRank=0;
function motionEdit(){return !!draft}
function shadeArt(p){
 const a=p.art,v=a.ctx.createImageData(a.w,a.h),pressure=+$('lead').value*3.48+56;
 for(let i=0;i<a.ink.length;i++){
  const k=4*i;
  v.data[k]=v.data[k+1]=v.data[k+2]=255-Math.min(226,a.ink[i]*pressure);
  v.data[k+3]=a.alpha[i];
 }
 a.ctx.putImageData(v,0,0);p.sprite=a.ctx.canvas;
}
function addArtwork(source,mask,label){
 if(parts.filter(p=>p.art).length>=6)throw Error('Możesz nałożyć do sześciu dodatkowych elementów.');
 const W0=source.width,H0=source.height,pixels=source.getContext('2d').getImageData(0,0,W0,H0).data;
 const m=mask?.getContext('2d').getImageData(0,0,W0,H0).data;
 let l=W0,r=-1,u=H0,b=-1;
 for(let i=0;i<W0*H0;i++){
  const k=i*4+3;
  if(Math.min(pixels[k],m?m[k]:255)<8)continue;
  const x=i%W0,y=i/W0|0;
  l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y);
 }
 if(r<=l||b<=u)throw Error('Pusta maska. Zaznacz większy fragment.');
 const w=r-l+1,h=b-u+1,g=surface(w,h),alpha=new Uint8ClampedArray(w*h);
 g.fillStyle='white';g.fillRect(0,0,w,h);g.drawImage(source,-l,-u);
 const frame=g.getImageData(0,0,w,h);
 for(let i=0;i<w*h;i++){
  const k=((u+(i/w|0))*W0+l+i%w)*4+3;
  alpha[i]=Math.min(pixels[k],m?m[k]:255);
  if(!alpha[i])frame.data.fill(255,i*4,i*4+3);
 }
 const art={ctx:g,w,h,alpha,ink:graphite(frame,w,h,true).ink};
 const p={art,ax:.5,ay:.5,x:.5,y:.5,cx:.5,cy:.5,name:label+' '+(++artNumber),action:'still',power:28,zoom:100,angle:0};
 shadeArt(p);active=parts.length;parts.push(p);pause();at=0;refresh();
 $('importNote').textContent='Dodano '+p.name+'. Wybierz „Przesuń”, potem „Rysuj trasę”.';
 c.scrollIntoView({block:'nearest'});
}
function newPlane(){
 const g=surface(580,340);g.lineWidth=5;g.strokeStyle='#212121';g.lineJoin='round';
 for(const [color,...pts] of [
  ['#ddd',[18,74],[560,12],[185,196]],
  ['#999',[185,196],[560,12],[202,316]],
  ['#aaa',[202,316],[254,232],[560,12]],
  ['#fafafa',[254,232],[560,12],[396,304]]
 ]){
  g.beginPath();for(const pt of pts)g.lineTo(...pt);g.closePath();g.fillStyle=color;g.fill();g.stroke();
 }
 addArtwork(g.canvas,null,'Samolot');
}
function routeShape(nodes,closed){
 const pts=nodes.map(([x,y])=>[x*W,y*H]),n=pts.length;
 if(n<2)return [];
 const get=i=>pts[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];
 const samples=[{x:pts[0][0],y:pts[0][1],d:0}];
 // Catmull-Rom knots converted to cubic Bezier controls, then sampled by arc length.
 for(let i=0;i<n-(closed?0:1);i++){
  const a=get(i-1),b=get(i),c=get(i+1),d=get(i+2);
  const steps=Math.max(8,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/3));
  for(let j=1;j<=steps;j++){
   const t=j/steps,q=1-t;
   const val=k=>q*q*q*b[k]+3*q*q*t*(b[k]+(c[k]-a[k])/6)+3*q*t*t*(c[k]-(d[k]-b[k])/6)+t*t*t*c[k];
   const x=val(0),y=val(1),prev=samples.at(-1),delta=Math.hypot(x-prev.x,y-prev.y);
   if(delta>1e-6)samples.push({x,y,d:prev.d+delta});
  }
 }
 return samples;
}
function along(p,ms){
 const route=p.route;if(!route||draft?.p===p)return {dx:0,dy:0,angle:0};
 const loop=p.ending==='loop',key=[W,H,loop].join('/');
 if(p.cache?.key!==key)p.cache={key,points:routeShape(route,loop)};
 const a=p.cache.points;
 if(a.length<2)return {dx:0,dy:0,angle:0};
 const {f,reverse}=routeTime(p,frameAt(ms));
 const length=f*a.at(-1).d;
 let lo=0,hi=a.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(a[mid].d<length)lo=mid;else hi=mid}
 const from=a[lo],to=a[hi],k=(length-from.d)/(to.d-from.d);
 return {dx:from.x+(to.x-from.x)*k-(p.x+(p.tx||0))*W,dy:from.y+(to.y-from.y)*k-(p.y+(p.ty||0))*H,
  angle:p.orient?Math.atan2(to.y-from.y,to.x-from.x)+(reverse?Math.PI:0):0};
}
function poseAt(p,t,i,ms=t*duration){
 const local=localPose(p,layerPhase(p,frameAt(ms)),p.phaseIndex??i),move=along(p,ms);
 return {dx:move.dx+local.dx,dy:move.dy+local.dy,angle:move.angle+local.angle};
}
function matrixFor(p,t,ms){
 const i=parts.indexOf(p),own=draft?.p===p;
 const {dx,dy,angle}=own?{dx:0,dy:0,angle:0}:poseAt(p,t,i,ms);
 const x=p.x*W,y=p.y*H;
 const m=!draft&&p.follow&&parts.includes(p.follow)?matrixFor(p.follow,t,ms):new DOMMatrix();
 return m.translate(x+dx+(p.tx||0)*W,y+dy+(p.ty||0)*H)
  .rotate(angle*180/Math.PI+(p.angle||0)).scale((p.zoom||100)/100).translate(-x,-y);
}
function sortedLayers(){return parts.slice().sort((a,b)=>a.z-b.z)}
function spriteRect(p){
 if(!p.art)return [0,0,W,H];
 const a=p.art,s=.32*Math.min(W,H)/Math.max(a.w,a.h);
 return [p.x*W-a.w*s*p.ax,p.y*H-a.h*s*p.ay,a.w*s,a.h*s];
}
function drawLayers(t,ms){
 for(const p of sortedLayers()){
  if(!draft&&!onScreen(p,frameAt(ms)))continue;
  ctx.save();ctx.setTransform(matrixFor(p,t,ms));ctx.drawImage(p.sprite,...spriteRect(p));ctx.restore();
 }
}
function syncMotion(p){
 initTracks();
 for(const q of parts){
  if(q.z===undefined)q.z=++layerRank;
  if(!parts.includes(q.follow))q.follow=null;
 }
 $('motion').hidden=!p||p.action==='joint';
 $('drawing').hidden=!draft;
 if(draft){
  for(const id of ['stepBack','redraw','dropPath','applyPath'])$(id).disabled=false;
  $('redraw').hidden=draft.mode!=='route';$('stepBack').hidden=draft.mode!=='route';
 }
 if(!p)return;
 $('zoom').value=p.zoom||100;$('angle').value=p.angle||0;
 $('zoom').previousElementSibling.value=$('zoom').value+'%';
 $('angle').previousElementSibling.value=$('angle').value+'°';
 $('routeOptions').hidden=!p.route;$('route').textContent=p.route?'Edytuj trasę':'Rysuj trasę';
 $('ending').value=p.ending||'hold';$('smooth').checked=!!p.smooth;$('orient').checked=!!p.orient;
 const sec=duration/1000;
 $('startMotion').max=sec-.1;$('startMotion').value=(p.begin/FPS).toFixed(1);
 $('travel').max=(sec-+$('startMotion').value).toFixed(1);$('travel').value=((p.end-p.begin)/FPS).toFixed(1);
 for(const id of ['startMotion','travel'])$(id).previousElementSibling.value=$(id).value+' s';
 const options=[new Option('Scena','-1')];
 parts.forEach((v,i)=>{
  for(let q=v;q;q=q.follow)if(q===p)return;
  options.push(new Option(v.name,i));
 });
 $('follow').replaceChildren(...options);$('follow').value=String(parts.indexOf(p.follow));
}
function beginMotion(mode){
 const p=parts[active];if(!p||busy||edit)return;
 p.tx??=0;p.ty??=0;const x=p.x+p.tx,y=p.y+p.ty;
 draft={mode,p,history:[],nodes:p.route?.map(a=>a.slice())||[[x,y]],backup:{tx:p.tx||0,ty:p.ty||0,x:p.x,y:p.y,ax:p.ax,ay:p.ay},resume:!!raf,time:at};
 pause();edit='motion';sync();$('editor').hidden=true;
 $('drawHint').textContent=mode==='route'?'Rysuj od kropki lub dotykaj kolejnych miejsc. Przeciągnij węzeł, aby poprawić łuk.':mode==='pin'?'Dotknij wycinka w miejscu obrotu.':'Przeciągnij punkt lub dotknij miejsca, gdzie ma się znaleźć.';
 draw(0);c.scrollIntoView({block:'nearest'});
}
function drawGuide(){
 const {nodes,mode,p}=draft,size=6*W/Math.max(1,c.getBoundingClientRect().width);
 ctx.save();ctx.lineWidth=size*.45;ctx.strokeStyle='#224dd8';ctx.fillStyle='white';
 if(mode==='route'){
  ctx.beginPath();for(const q of routeShape(nodes,p.ending==='loop'))ctx.lineTo(q.x,q.y);
  ctx.stroke();
 }
 const dots=mode==='route'?nodes:[[p.x+(p.tx||0),p.y+(p.ty||0)]];
 dots.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x*W,y*H,i?size*.73:size,0,tau);ctx.fill();ctx.stroke()});
 ctx.restore();
}
function handlePoint(e,first,last=false){
 const r=c.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width),y=clamp((e.clientY-r.top)/r.height);
 const {nodes,p,mode}=draft;
 if(mode==='place'){p.tx=x-p.x;p.ty=y-p.y}
 if(mode==='pin'){
  const pos=matrixFor(p,0,0).inverse().transformPoint(new DOMPoint(x*W,y*H));
  const [l,t,w,h]=spriteRect(p);
  const ax=clamp((pos.x-l)/w),ay=clamp((pos.y-t)/h);
  const q=matrixFor(p,0,0).transformPoint(new DOMPoint(l+ax*w,t+ay*h));
  p.ax=ax;p.ay=ay;p.x=q.x/W-(p.tx||0);p.y=q.y/H-(p.ty||0);
 }
 if(mode==='route'){
  const dist=([a,b])=>Math.hypot((a-x)*r.width,(b-y)*r.height);
  if(first){
   draft.history.push(nodes.map(pt=>pt.slice()));
   draft.hit=nodes.findIndex(pt=>dist(pt)<11);
   if(draft.hit===0)draft.hit=-1;
  }
  if(draft.hit>0)nodes[draft.hit]=[x,y];
  else if(dist(nodes.at(-1))>(last?1:first?3:14)&&nodes.length<220)nodes.push([x,y]);
 }
 draw(0);
}
function finishMotion(save){
 const {p,nodes,mode,backup,resume,time}=draft;
 if(save&&mode==='route'&&nodes.length<2){$('drawHint').textContent='Dodaj co najmniej jeden punkt poza początkiem trasy.';return}
 if(!save)Object.assign(p,backup);
 else if(mode==='route'){
  p.route=nodes;p.cache=null;
  $('settings').open=true;
 }else if(p.route){
  const dx=p.x+p.tx-(backup.x+backup.tx),dy=p.y+p.ty-(backup.y+backup.ty);
  p.route=p.route.map(([x,y])=>[x+dx,y+dy]);p.cache=null;
 }
 edit='';draft=null;at=save?0:time;
 if(save)clearLink();sync();draw(at);if(save||resume)play();
}
window.addEventListener('DOMContentLoaded',()=>{
 $('airplane').onclick=()=>{try{newPlane()}catch(e){$('importNote').textContent=e.message}};
 $('place').onclick=()=>beginMotion('place');$('route').onclick=()=>beginMotion('route');
 $('stepBack').onclick=()=>{if(draft.history.length)draft.nodes=draft.history.pop();else if(draft.nodes.length>1)draft.nodes.pop();draw(0)};
 $('redraw').onclick=()=>{draft.history.push(draft.nodes);draft.nodes=draft.nodes.slice(0,1);draw(0)};
 $('dropPath').onclick=()=>finishMotion(false);$('applyPath').onclick=()=>finishMotion(true);
 $('clearRoute').onclick=()=>{const p=parts[active];p.route=null;p.keys=[];p.cache=null;refresh()};
 for(const [id,direction] of [['behind',-1],['front',1]])$(id).onclick=()=>{
  const p=parts[active],order=sortedLayers(),q=order[order.indexOf(p)+direction];if(!q)return;
  [p.z,q.z]=[q.z,p.z];refresh()
 };
 $('follow').onchange=e=>{parts[active].follow=parts[+e.target.value]||null;refresh()};
 for(const id of ['zoom','angle','ending','smooth','orient','travel','startMotion'])$(id).oninput=e=>{
  const p=parts[active];
  if(id==='zoom'||id==='angle')p[id]=+e.target.value;
  else if(id==='ending')p.ending=e.target.value;
  else if(id==='travel'||id==='startMotion'){
   p.begin=Math.round(+$('startMotion').value*FPS);
   p.end=Math.min(frameCount(),p.begin+Math.round(+$('travel').value*FPS));
  }else p[id]=e.target.checked;
  refresh();
 };
 c.addEventListener('pointerdown',e=>{if(!draft)return;draft.pointer=e.pointerId;c.setPointerCapture(e.pointerId);handlePoint(e,true)});
 c.addEventListener('pointermove',e=>{if(draft?.pointer===e.pointerId)handlePoint(e,false)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(ev,e=>{if(draft?.pointer===e.pointerId){if(ev==="pointerup"&&draft.mode==="route")handlePoint(e,false,true);draft.pointer=null}});
});
