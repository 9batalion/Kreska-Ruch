'use strict';
const FPS=30, frameCount=()=>Math.round(duration*FPS/1000), frameMs=f=>f*1000/FPS;
const limitFrame=f=>Math.max(0,Math.min(frameCount()-1,Math.round(f)));
const frameAt=ms=>limitFrame(ms*FPS/1000);
let trackId=0,expanded=false,scaleT=1,markers=[],solo=null,rangeStart=0,rangeEnd=0,looping=false,grab=null;
const current=()=>frameAt(at);
function resetClock(){
 markers=[];solo=null;rangeStart=0;rangeEnd=frameCount();looping=false;scaleT=1;grab=null;
 $('timeMsg').textContent='';$('clipBox').hidden=$('rangeBox').hidden=true;
}
function initTracks(){
 parts.forEach((p,i)=>{
  if(!p.trackId)Object.assign(p,{trackId:++trackId,phaseIndex:i,period:frameCount(),offset:0,
   first:0,last:null,begin:0,end:frameCount(),keys:[],muted:false,locked:false});

 });
 for(const p of parts){
  const parent=p.action==='joint'&&p.parent!=null?parts[p.parent]:p.follow;
  p.parentId=parts.includes(parent)?parent.trackId:null;
 }
 if(!parts.includes(solo))solo=null;
}
const playBounds=()=>looping?[rangeStart,rangeEnd]:[0,frameCount()];
const layerPhase=(p,f)=>((f-p.offset)%p.period+p.period)%p.period/p.period;
const onScreen=(p,f)=>!p.muted&&(!solo||solo===p)&&f>=p.first&&f<(p.last??frameCount());
let previewProgress=null;
function routeTime(p,frame){
 if(previewProgress?.p===p&&previewProgress.t===frame)return {f:previewProgress.v,reverse:false};
 const keys=p.keys;
 let f,reverse=false;
 if(keys.length){
  const i=keys.findIndex(k=>k.t>frame);
  if(i===0||keys.length===1)return {f:keys[0].v,reverse:false};
  const b=i<0?keys.length-1:i,a=keys[b-1],z=keys[b];
  let u=clamp((frame-a.t)/(z.t-a.t));
  if(p.smooth)u=u*u*(3-2*u);
  f=a.v+u*(z.v-a.v);
  let prev=b;while(prev>0&&keys[prev].v===keys[prev-1].v)prev--;
  reverse=prev>0&&keys[prev].v<keys[prev-1].v;
 }else{
  f=clamp((frame-p.begin)/Math.max(1,p.end-p.begin-1));
  if(p.ending==='back'){reverse=f>.5;f=1-Math.abs(2*f-1)}
  if(p.smooth)f=f*f*(3-2*f);
 }
 return {f,reverse};
}
function extendFilm(seconds){
 if(busy||edit)return;
 const select=$('length'),total=duration/1000+seconds,label=total+' s';
 if(!Array.from(select.options).some(o=>o.value===label)){
  const next=Array.from(select.options).find(o=>parseInt(o.value)>total);
  select.add(new Option(label,label),next??null);
 }
 select.value=label;
 resizeClock();
}
function resizeClock(){
 $('timeMsg').textContent='';
 const newDuration=parseInt($('length').value)*1000,n=Math.round(newDuration*FPS/1000),ratio=n/frameCount();
 const stretch=$('stretchT').checked,scale=f=>Math.round(f*ratio),scaleKey=f=>Math.round(f*(n-1)/(frameCount()-1));
 const clipped=parts.filter(p=>p.first>=n||p.last>n||p.keys.some(k=>k.t>=n)||p.route&&p.end>n);
 const conflict=arr=>new Set(arr.map(k=>scaleKey(k.t))).size!==arr.length;
 if(stretch&&(parts.some(p=>conflict(p.keys))||conflict(markers))){
  $('length').value=duration/1000+' s';$('timeMsg').textContent='Po skróceniu klucze lub znaczniki nałożyłyby się. Zmień ich czas.';return
 }
 if(!stretch&&ratio<1&&(clipped.length||markers.some(k=>k.t>=n))&&!confirm('Po skróceniu część ruchu lub znaczników znajdzie się poza filmem. Dane wrócą po wydłużeniu. Skrócić?')){
  $('length').value=duration/1000+' s';return
 }
 const running=raf;pause();
 if(stretch){
  for(const p of parts){
   for(const name of ['first','last','offset','period','begin','end'])if(p[name]!=null)p[name]=scale(p[name]);
   if(p.last!=null)p.last=Math.max(p.first+1,p.last);
   p.end=Math.max(p.begin+1,p.end);
   for(const k of p.keys)k.t=scaleKey(k.t);
  }
  for(const m of markers)m.t=scaleKey(m.t);
  at*=ratio;
 }
 duration=newDuration;rangeStart=0;rangeEnd=n;looping=false;
 refresh();if(running)play();
}
function jump(f){pause();draw(frameMs(limitFrame(f)))}
function setText(id,value){$(id).textContent=value}
function pressed(id,value){$(id).setAttribute('aria-pressed',String(!!value))}
function showFrame(f){
 setText('time',(f/FPS).toFixed(2).replace('.',',')+' s · '+f);
 const x=f/(frameCount()-1),view=$('scrollT');
 $('needle').style.left=100*x+'%';
 $('ruler').setAttribute('aria-valuenow',f);
 if(scaleT>1&&!grab){
  const px=x*$('lanes').clientWidth;
  if(px<view.scrollLeft||px>view.scrollLeft+view.clientWidth-1)view.scrollLeft=px-view.clientWidth/3;
 }
 const p=parts[active];
 if(!p?.route)return;
 const key=p.keys.some(k=>k.t===f),v=Math.round(routeTime(p,f).f*100);
 $('progressT').value=v;setText('keyValue',v+'%');$('delKey').disabled=busy||!!edit||p.locked||!key;
 setText('putKey',key?'◆ Zmień':'◆ Zapisz');
 document.querySelectorAll('.diamond').forEach(el=>el.classList.toggle('chosen',+el.dataset.t===f));
}
const pct=f=>100*f/(frameCount()-1)+'%';
function elem(parent,type,cls,label){
 const el=document.createElement(type);el.className=cls;
 if(label!=null)el.textContent=label;
 parent.append(el);return el
}
function syncTimeline(){
 const p=parts[active],n=frameCount(),blocked=busy||!!edit;
 $('timeline').hidden=!!edit;
 if(edit)return;
 $('tracks').classList.toggle('expanded',expanded);
 $('lanes').style.width=scaleT*100+'%';setText('fit',scaleT+'×');setText('end',duration/1000+' s');setText('totalTime',duration/1000+' s');
 setText('expandT',expanded?'Zwiń':'Tory ('+parts.length+')');
 for(const id of ['expandT','loopT','soloT','lockT','muteT','trackOpts','rangeBtn'])
  pressed(id,({expandT:expanded,loopT:looping,soloT:solo===p,lockT:p?.locked,muteT:p?.muted,trackOpts:!$('clipBox').hidden,rangeBtn:!$('rangeBox').hidden})[id]);
 $('trackOpts').disabled=blocked||!p;
 if(!p)$('clipBox').hidden=true;
 const ruler=$('ruler'),names=$('names'),bars=$('bars');
 for(const el of [ruler,names,bars,$('cueList')])el.replaceChildren();
 ruler.setAttribute('role','slider');ruler.tabIndex=0;ruler.setAttribute('aria-label','Klatka filmu');ruler.setAttribute('aria-valuemax',n-1);
 elem(names,'span','unit','30 kl./s');
 const width=Math.max(150,$('scrollT').clientWidth)*scaleT;
 const step=[1,3,5,10,15,30,60,90,120].find(s=>s*width/n>=36)||FPS*Math.ceil(36*n/(FPS*width));
 for(let f=0;f<n;f+=step){
  const tick=elem(ruler,'span','tick',f%FPS===0?f/FPS+'s':String(f));
  tick.style.left=pct(f);
 }
 if(looping){
  const range=elem(ruler,'span','rangeTint');range.style.left=pct(rangeStart);range.style.right=pct(n-rangeEnd);
 }
 for(const m of markers){
  if(m.t>=n)continue;
  const flag=elem(ruler,'span','flag','⚑');flag.style.left=pct(m.t);flag.title=m.name;
  const btn=elem($('cueList'),'button','',m.name+' · '+m.t);btn.onclick=()=>jump(m.t);
  const del=elem($('cueList'),'button','','×');del.setAttribute('aria-label','Usuń '+m.name);del.onclick=()=>{markers.splice(markers.indexOf(m),1);syncTimeline()};
 }
 const rows=expanded?sortedLayers().reverse():p?[p]:[];
 if(!rows.length)elem(names,'span','unit','Brak torów');
 for(const q of rows){
  const name=elem(names,'button','trackName',(q.locked?'▣ ':'')+q.name);
  name.title=q.name;name.setAttribute('aria-pressed',String(q===p));name.onclick=()=>{active=parts.indexOf(q);sync();draw(at)};
  const lane=elem(bars,'div','lane'+(q===p?' selected':''));lane.dataset.id=q.trackId;
  const last=Math.min(n,q.last??n);
  if(q.first<last){
   const bar=elem(lane,'span','strip');bar.style.left=100*q.first/n+'%';bar.style.width=100*(last-q.first)/n+'%';
   if(q.muted||solo&&q!==solo)bar.classList.add('dimmed');
   if(q===p&&!q.locked&&!q.keys.length&&q.action!=='joint'){
    const grip=elem(bar,'span','grip','↔');grip.title='Przesuń tor razem z ruchem';
   }
  }
  if(q.route&&!q.keys.length){
   const move=elem(lane,'span','moveTime');move.style.left=100*q.begin/n+'%';move.style.width=100*(q.end-q.begin)/n+'%';
  }
  for(const k of q.keys)if(k.t<n){
   const d=elem(lane,'span','diamond');d.dataset.t=k.t;d.title='Klatka '+k.t+' · '+Math.round(k.v*100)+'%';d.style.left=pct(k.t);
  }
 }
 setText('rangeText','Podgląd od '+rangeStart+' do '+(rangeEnd-1)+' kl. Eksport obejmuje cały film.');
 if(p){
  setText('clipText',p.name+' · '+p.first+'–'+((p.last??n)-1)+' kl. · Koniec włącznie');
  $('keysBox').hidden=!p.route;
  for(const id of ['clipIn','clipOut','shiftT','restoreT','progressT','putKey','clearKeys','delKey'])$(id).disabled=blocked||p.locked||(id==='shiftT'&&p.action==='joint');
  if(p.locked)for(const id of ['remove','pivot','action','power',...Array.from($('motion').querySelectorAll('button,input,select'),el=>el.id)])if(id)$(id).disabled=true;
  if(p.keys.length)$('startMotion').disabled=$('travel').disabled=true;
 }
 $('timeline').inert=blocked;
 showFrame(current());
}
function shiftTrack(p,to){
 const d=to-p.first;
 if(p.keys.some(k=>k.t+d<0))return false;
 p.last=(p.last??frameCount())+d;p.first=to;
 p.offset+=d;p.begin+=d;p.end+=d;
 for(const k of p.keys)k.t+=d;
 return true;
}
function changeTrack(fn){
 const p=parts[active];if(!p||edit||busy)return;
 pause();fn(p,current());refresh();
}
function updateLoop(){
 const playing=raf;pause();syncTimeline();jump(Math.min(rangeEnd-1,Math.max(rangeStart,current())));if(playing)play()
}
window.addEventListener('DOMContentLoaded',()=>{
 const click=(id,fn)=>$(id).onclick=fn;
 for(const button of $('extendFilm').querySelectorAll('button')){
  button.onclick=()=>extendFilm(Number(button.dataset.add));
 }
 click('sampleKeys',()=>{
  try{newPlane()}catch(e){setText('importNote',e.message);return}
  const p=parts[active],n=frameCount();
  Object.assign(p,{tx:-.36,ty:.15,route:[[.14,.65],[.23,.33],[.45,.14],[.66,.25],[.82,.48],[.89,.36]],smooth:true,orient:true,angle:16,zoom:75,
   keys:[0,2,3,5].map((s,i)=>({t:Math.round(s*n/6),v:[0,.5,.5,1][i]}))});
  $('rangeBox').hidden=true;$('clipBox').hidden=false;expanded=false;
  setText('importNote','Przesuń romb na torze samolotu, aby zmienić czas przelotu.');
  rangeStart=0;rangeEnd=n;looping=false;solo=null;refresh();play();
  $('timeline').scrollIntoView({block:'nearest'});
 });
 click('prevF',()=>jump(current()-1));click('nextF',()=>jump(current()+1));
 for(const [id,factor] of [['more',2],['less',.5],['fit',0]])click(id,()=>{
  scaleT=Math.max(1,Math.min(16,scaleT*factor));syncTimeline()
 });
 click('expandT',()=>{expanded=!expanded;syncTimeline()});
 for(const [id,box,other] of [['trackOpts','clipBox','rangeBox'],['rangeBtn','rangeBox','clipBox']])click(id,()=>{
  $(box).hidden=!$(box).hidden;$(other).hidden=true;syncTimeline()
 });
 click('cue',()=>{
  pause();const t=current(),old=markers.find(m=>m.t===t);
  const name=prompt('Nazwa znacznika',old?.name||'Punkt '+(markers.length+1))?.trim();
  if(!name)return;
  if(old)old.name=name;else markers.push({t,name});
  markers.sort((a,b)=>a.t-b.t);$('rangeBox').hidden=false;$('clipBox').hidden=true;syncTimeline()
 });
 click('rangeIn',()=>{rangeStart=current();rangeEnd=Math.max(rangeStart+1,rangeEnd);updateLoop()});
 click('rangeOut',()=>{rangeEnd=current()+1;rangeStart=Math.min(rangeStart,rangeEnd-1);updateLoop()});
 click('loopT',()=>{looping=!looping;updateLoop()});
 click('allT',()=>{rangeStart=0;rangeEnd=frameCount();looping=false;updateLoop()});
 click('muteT',()=>changeTrack(p=>p.muted=!p.muted));
 click('soloT',()=>changeTrack(p=>solo=solo===p?null:p));
 click('lockT',()=>changeTrack(p=>p.locked=!p.locked));
 click('clipIn',()=>changeTrack((p,f)=>{if(f<(p.last??frameCount()))p.first=f}));
 click('clipOut',()=>changeTrack((p,f)=>{if(f>=p.first)p.last=f+1}));
 click('shiftT',()=>changeTrack((p,f)=>{if(!shiftTrack(p,f))setText('timeMsg','Klucz znalazłby się przed początkiem filmu.')}));
 click('restoreT',()=>changeTrack(p=>{p.first=0;p.last=null}));
 $('progressT').oninput=e=>{pause();previewProgress={p:parts[active],t:current(),v:+e.target.value/100};
  try{draw(at)}finally{previewProgress=null}};
 click('putKey',()=>changeTrack((p,t)=>{
  const v=+$('progressT').value/100;
  p.keys=p.keys.filter(k=>k.t!==t);p.keys.push({t,v});p.keys.sort((a,b)=>a.t-b.t)
 }));
 click('delKey',()=>changeTrack((p,t)=>p.keys=p.keys.filter(k=>k.t!==t)));
 click('clearKeys',()=>changeTrack(p=>p.keys=[]));
 const lanes=$('lanes');
 $('ruler').onkeydown=e=>{
  const f={ArrowLeft:current()-1,ArrowRight:current()+1,Home:0,End:frameCount()-1}[e.key];
  if(f!=null){e.preventDefault();jump(f)}
 };
 function pointerFrame(e){
  const r=lanes.getBoundingClientRect(),n=frameCount()-1;
  let f=limitFrame((e.clientX-r.left)*n/r.width);
  if($('snapT').checked){
   const m=markers.filter(m=>m.t<=n).sort((a,b)=>Math.abs(a.t-f)-Math.abs(b.t-f))[0];
   if(m&&Math.abs(m.t-f)*r.width/n<7)f=m.t;
  }
  return f;
 }
 lanes.onpointerdown=e=>{
  if(grab||busy||edit||e.button!==0)return;
  pause();const f=pointerFrame(e),lane=e.target.closest('.lane'),q=parts.find(p=>p.trackId===Number(lane?.dataset.id));
  if(q)active=parts.indexOf(q);
  const key=q?.keys.find(k=>k.t===Number(e.target.dataset.t));
  grab={x:e.clientX,id:e.pointerId,q,key,start:f,shift:e.target.classList.contains('grip'),origin:q?.first};
  lanes.setPointerCapture(e.pointerId);
  if(key){$('clipBox').hidden=false;$('rangeBox').hidden=true}
  if(lane)sync();
  setText('timeMsg','');jump(key?.t??f);
 };
 lanes.onpointermove=e=>{
  if(grab?.id!==e.pointerId||Math.abs(grab.x-e.clientX)<3&&!grab.moved)return;grab.moved=true;
  const f=pointerFrame(e);if(grab.key&&grab.q.locked)return;
  if(grab.shift||grab.key)grab.destination=grab.key?limitFrame(grab.key.t+f-grab.start):f;
  jump(grab.destination??f)
 };
 function release(e){
  if(e.pointerId!==grab?.id)return;
  const {q,key,shift,start,origin,destination:f}=grab;grab=null;
  if(e.type==='pointerup'&&q&&!q.locked&&f!=null){
   if(key){
    if(q.keys.some(k=>k!==key&&k.t===f))setText('timeMsg','W tej klatce jest już klucz. Zachowano oba.');
    else{key.t=f;q.keys.sort((a,b)=>a.t-b.t)}
   }else if(shift)shiftTrack(q,limitFrame(origin+f-start));
   if(key||shift)refresh();
  }
 }
 lanes.onpointerup=lanes.onpointercancel=lanes.onlostpointercapture=release;
 window.addEventListener('resize',()=>{if(background&&!edit&&!busy)syncTimeline()});
});
