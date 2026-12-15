'use strict';
(()=>{
const workerURL=new URL('objects-worker.js?v=02b1',document.currentScript.src);
const labels=Object.fromEntries(`person|Osoba
bicycle|Rower
car|Samochód
motorcycle|Motocykl
airplane|Samolot
bus|Autobus
train|Pociąg
truck|Ciężarówka
boat|Łódź
traffic light|Sygnalizator
fire hydrant|Hydrant
stop sign|Znak STOP
parking meter|Parkometr
bench|Ławka
bird|Ptak
cat|Kot
dog|Pies
horse|Koń
sheep|Owca
cow|Krowa
elephant|Słoń
bear|Niedźwiedź
zebra|Zebra
giraffe|Żyrafa
backpack|Plecak
umbrella|Parasol
handbag|Torebka
tie|Krawat
suitcase|Walizka
frisbee|Frisbee
skis|Narty
snowboard|Snowboard
sports ball|Piłka
kite|Latawiec
baseball bat|Kij baseballowy
baseball glove|Rękawica baseballowa
skateboard|Deskorolka
surfboard|Deska surfingowa
tennis racket|Rakieta tenisowa
bottle|Butelka
wine glass|Kieliszek
cup|Kubek
fork|Widelec
knife|Nóż
spoon|Łyżka
bowl|Miska
banana|Banan
apple|Jabłko
sandwich|Kanapka
orange|Pomarańcza
broccoli|Brokuł
carrot|Marchew
hot dog|Hot dog
pizza|Pizza
donut|Pączek
cake|Ciasto
chair|Krzesło
couch|Kanapa
potted plant|Roślina doniczkowa
bed|Łóżko
dining table|Stół
toilet|Toaleta
tv|Telewizor
laptop|Laptop
mouse|Mysz
remote|Pilot
keyboard|Klawiatura
cell phone|Telefon
microwave|Mikrofalówka
oven|Piekarnik
toaster|Toster
sink|Zlew
refrigerator|Lodówka
book|Książka
clock|Zegar
vase|Wazon
scissors|Nożyczki
teddy bear|Miś
hair drier|Suszarka
toothbrush|Szczoteczka
manual|Obszar`.split('\n').map(s=>s.split('|')));
const preview=$('boxes'),g=preview.getContext('2d'),status=$('objStatus'),list=$('matches'),log=$('objLog');
let worker,model,idle,source,items=[],selected,manual=false,anchor,serial=0,trial=false,mask,trialImg;
let overlay;
let brush='pick',stroke=null;
function chooseBrush(value){
 brush=value;stroke=null;outline=null;
 if(value==='lasso')$('maskNote').textContent='Obrysuj element jednym ruchem po miniaturze i puść, aby zamknąć kontur.';
 if(value==='seed')$('maskNote').textContent='Dotknij wnętrza obiektu. Pędzel i gumka pozwolą poprawić wynik.';
 $('diameter').hidden=!['paint','erase'].includes(brush);
 document.querySelectorAll('[data-brush]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.brush===brush)));
}
document.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>chooseBrush(b.dataset.brush));
function line(target,s){
 target.save();target.globalCompositeOperation=s.erase?'destination-out':'source-over';
 target.lineWidth=s.width;target.lineCap='round';target.lineJoin='round';
 target.beginPath();
 const [start,...rest]=s.points;
 target.moveTo(...start);target.lineTo(...start);
 for(const pt of rest)target.lineTo(...pt);
 target.stroke();target.restore();
}
function buildMask(){
 const actions=selected.strokes||[];
 let start=-1;
 for(let j=0;j<actions.length;j++)if(actions[j].seed||actions[j].outline)start=j;
 const base=start<0?extract(selected):actions[start].seed?pointMask(actions[start].seed):null;
 if(!selected.strokes?.length)return base;
 const tool=surface(source.width,source.height);
 if(base)tool.drawImage(base,0,0);
 for(const s of actions.slice(Math.max(0,start))){
  if(s.seed)continue;
  if(s.outline){
   tool.beginPath();for(const [x,y] of s.outline)tool.lineTo(x,y);tool.closePath();tool.fill();continue;
  }
  line(tool,s)
 }
 return tool.canvas;
}
$('undoStroke').onclick=()=>{
 if(!selected?.strokes?.length)return;
 selected.strokes.pop();mask=buildMask();render();
 $('maskNote').textContent='Cofnięto ostatni ruch pędzla.';
};
function dispose(){clearTimeout(idle);worker?.terminate();worker=null}
function reset(){
 leaveImport();
 chooseBrush('pick');items=[];selected=null;source=null;mask=null;anchor=null;manual=false;trial=false;
 $('review').hidden=true;$('manualBox').textContent='Wskaż obszar';status.textContent='Wybierz wykrywanie lub zaznacz obszar ręcznie.';log.textContent='';
}
window.addEventListener('kreska-load',reset);
window.addEventListener('kreska-pose',dispose);
$('objectModel').onchange=dispose;
function scaled(image){
 const ratio=Math.min(1,850/Math.max(image.width,image.height));
 const out=surface(Math.max(1,Math.round(image.width*ratio)),Math.max(1,Math.round(image.height*ratio)));
 out.drawImage(image,0,0,out.canvas.width,out.canvas.height);
 return out.canvas;
}
async function sample(double,signal){
 if(!trialImg){
  const res=await fetch('https://raw.githubusercontent.com/pjreddie/darknet/master/data/dog.jpg',{signal,credentials:'omit'});
  if(!res.ok)throw Error('HTTP '+res.status);
  const b=await createImageBitmap(await res.blob());
  const tmp=surface(b.width,b.height);tmp.drawImage(b,0,0);b.close();trialImg=tmp.canvas;
 }
 if(!double)return scaled(trialImg);
 const out=surface(848,318);
 out.drawImage(trialImg,0,0,424,318);out.drawImage(trialImg,424,0,424,318);
 return out.canvas;
}
function analyze(kind){
 if(busy||edit)return;
 const resume=!!raf,key=$('objectModel').value,ctrl=new AbortController();
 pause();lock(true);releaseWorker();clearTimeout(idle);
 const cancel=$('abortObject');cancel.hidden=false;cancel.disabled=false;
 let finished=false,step='Przygotowanie zdjęcia';
 status.textContent=step+'…';log.textContent='';
 const timer=setTimeout(()=>end('Przekroczono 75 sekund.'),75000);
 function end(error){
  if(finished)return;
  finished=true;clearTimeout(timer);ctrl.abort();cancel.hidden=true;cancel.onclick=null;
  if(error){
   dispose();status.textContent=error==='cancel'?'Przerwano wykrywanie.':'Błąd · '+step+'. Spróbuj innego modelu lub wskaż obszar.';
   log.textContent=error==='cancel'?'':error;
  }else{
   worker.onmessage=worker.onerror=worker.onmessageerror=null;
   idle=setTimeout(dispose,90000);
  }
  lock(false);if(resume)play();
 }
 cancel.onclick=()=>end('cancel');
 async function run(){
  const input=kind?await sample(kind===2,ctrl.signal):(imported||scaled(img));
  if(finished)return;
  const w=input.width,h=input.height,pixels=input.getContext('2d').getImageData(0,0,w,h).data;
  if(model!==key)dispose();
  model=key;step='Start detektora';
  worker??=new Worker(workerURL);
  worker.onerror=e=>end(e.message||'Nie można uruchomić detektora.');
  worker.onmessageerror=()=>end('Brak odpowiedzi');
  worker.onmessage=({data})=>{
   if(finished)return;
   if(data.stage){step=data.stage;status.textContent=step+'…';return}
   if(data.error){end(data.error);return}
   try{
    const found=data.items.map(o=>{
     const [a,b,c,d]=o.bbox,x=clamp(a/w),y=clamp(b/h);
     return {x,y,w:clamp((a+c)/w)-x,h:clamp((b+d)/h)-y,label:labels[o.class]||o.class,score:o.score};
    }).filter(o=>o.w>0&&o.h>0).sort((a,b)=>a.x-b.x||a.y-b.y);
    // Keep an existing layer's identity across repeated analysis of the same photo.
    const claimed=new Set();
    for(const o of found){
     const old=kind||imported?null:parts.find(p=>p.box&&p.box.label===o.label&&!claimed.has(p.box.id)&&overlap(o,p.box)>.75);
     o.id=old?.box.id??++serial;claimed.add(o.id);if(old)o.strokes=structuredClone(old.box.strokes||[]);
    }
    if(imported&&!found.length){status.textContent='Nie rozpoznano obiektu. Zachowano wybór. Użyj punktu lub obrysu.';end();return}
    source=input;trial=!!kind;manual=false;anchor=null;items=found;selected=items[0];
    $('manualBox').textContent='Wskaż obszar';
    status.textContent=(trial?'Próba · ':'')+(items.length?'Wykryto obiekty: '+items.length+'. Wybierz ramkę.':'Brak rozpoznanych obiektów. Warstwy bez zmian.');
    log.textContent='Start '+data.load+' ms · analiza '+data.time+' ms · '+(data.bytes?(data.bytes/1e6).toFixed(1)+' MB plików modelu':'rozmiar niedostępny');
    show();end();
   }catch(e){end(e.message)}
  };
  worker.postMessage({pixels,w,h,key},[pixels.buffer]);
 }
 run().catch(e=>end(e.message));
}
function overlap(a,b){
 const iw=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),ih=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 return iw*ih/(a.w*a.h+b.w*b.h-iw*ih);
}
// Estimate local background from a narrow ring outside the selected box.
// Keep only plausible foreground pixels, preserving holes in an object.
// Competing foreground and boundary seeds. Approximate minimum edge cost
// with alternating raster sweeps. Runs locally, including without WebGL.
function pointMask(p){
 const scale=Math.min(1,420/Math.max(source.width,source.height));
 const w=Math.max(3,Math.round(source.width*scale)),h=Math.max(3,Math.round(source.height*scale));
 const tmp=surface(w,h);tmp.drawImage(source,0,0,w,h);
 const a=tmp.getImageData(0,0,w,h),v=a.data,n=w*h;
 const sx=Math.max(1,Math.min(w-2,Math.floor(w*p.x))),sy=Math.max(1,Math.min(h-2,Math.floor(h*p.y)));
 const seed=sy*w+sx,fg=new Float32Array(n).fill(1e9),bg=fg.slice(),ex=new Float32Array(n),ey=new Float32Array(n);
 function cost(i,j){
  const u=4*i,t=4*j;
  return 1+((v[u]-v[t])**2+(v[u+1]-v[t+1])**2+(v[u+2]-v[t+2])**2+(v[u+3]-v[t+3])**2)/45;
 }
 for(let i=0;i<n;i++){
  const x=i%w,y=i/w|0;
  if(!x||!y||x===w-1||y===h-1)bg[i]=0;
  if(x)ex[i]=cost(i,i-1);if(y)ey[i]=cost(i,i-w);
 }
 fg[seed]=0;
 function step(i,j,cost){
  fg[i]=Math.min(fg[i],fg[j]+cost);bg[i]=Math.min(bg[i],bg[j]+cost);
 }
 for(let k=0;k<4;k++){
  for(let i=0;i<n;i++){if(i%w)step(i,i-1,ex[i]);if(i>=w)step(i,i-w,ey[i])}
  for(let i=n-1;i>=0;i--){if((i+1)%w)step(i,i+1,ex[i+1]);if(i<n-w)step(i,i+w,ey[i+w])}
 }
 const keep=new Uint8Array(n),q=[seed];keep[seed]=1;
 for(let j=0;j<q.length;j++){
  const i=q[j];
  for(const z of [i-1,i+1,i-w,i+w])if(!keep[z]&&fg[z]<bg[z]*1.17&&v[4*z+3]>16){keep[z]=1;q.push(z)}
 }
 for(let i=0;i<n;i++){v[4*i]=v[4*i+1]=v[4*i+2]=0;v[4*i+3]=keep[i]*255}
 tmp.putImageData(a,0,0);
 const out=surface(source.width,source.height);out.drawImage(tmp.canvas,0,0,out.canvas.width,out.canvas.height);
 return out.canvas;
}
let imported=null,outline=null;
function leaveImport(){
 imported=null;outline=null;
 $('closeExtra').hidden=true;$('objectTitle').textContent='Obiekty na zdjęciu';
 $('addObject').textContent='Dodaj warstwę';
 $('doubleTest').hidden=$('objectTest').hidden=false;
}
function whole(){
 return {x:0,y:0,w:1,h:1,id:++serial,label:'Element',whole:true};
}
$('closeExtra').onclick=()=>{reset();$('importNote').textContent='Anulowano import. Scena bez zmian.'};
$('importBtn').onclick=()=>$('extra').click();
$('extra').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const url=URL.createObjectURL(file),picture=new Image();e.target.value='';lock(true);
 try{
  picture.src=url;await picture.decode();
  const next=scaled(picture);
  reset();imported=source=next;selected=whole();items=[selected];
  $('objectsPanel').open=true;$('objectTitle').textContent='Wytnij z dodatkowego zdjęcia';
  $('closeExtra').hidden=false;$('addObject').textContent='Nałóż na scenę';
  $('doubleTest').hidden=$('objectTest').hidden=true;
  $('importNote').textContent='Wybierz fragment na miniaturze poniżej.';
  status.textContent='Wybierz Punkt i dotknij obiektu, obrysuj go palcem lub użyj wykrywania.';
  show();$('objectsPanel').scrollIntoView({block:'nearest'});
 }catch(e){$('importNote').textContent='Nie można otworzyć pliku. Spróbuj PNG lub JPEG.'}
 finally{URL.revokeObjectURL(url);lock(false)}
};

function extract(o){
 if(o.whole){
  const full=surface(source.width,source.height);
  full.drawImage(source,0,0);full.globalCompositeOperation='source-in';full.fillRect(0,0,source.width,source.height);
  return full.canvas;
 }
 const w=source.width,h=source.height;
 const a=source.getContext('2d').getImageData(0,0,w,h).data;
 const x=Math.floor(o.x*w),y=Math.floor(o.y*h),r=Math.ceil((o.x+o.w)*w),b=Math.ceil((o.y+o.h)*h);
 const pad=Math.max(3,Math.round(Math.min(r-x,b-y)*.09));
 const hist=new Uint32Array(4096);
 const bin=k=>(a[k]>>4)*256+(a[k+1]>>4)*16+(a[k+2]>>4);
 let count=0;
 for(let j=Math.max(0,y-pad);j<Math.min(h,b+pad);j++)for(let i=Math.max(0,x-pad);i<Math.min(w,r+pad);i++){
  if(j>=y&&j<b&&i>=x&&i<r)continue;
  hist[bin(4*(j*w+i))]++;count++;
 }
 if(!count)return null;
 const layer=surface(w,h),out=layer.createImageData(w,h),n=(r-x)*(b-y);
 let kept=0;
 for(let j=y;j<b;j++)for(let i=x;i<r;i++){
  const k=4*(j*w+i);
  if(hist[bin(k)]<=count*.0015){out.data[k+3]=255;kept++}
 }
 if(kept<n*.02||kept>n*.98)return null;
 layer.putImageData(out,0,0);return layer.canvas;
}
function name(o){return o.label+' #'+o.id}
function show(){
 $('review').hidden=!manual&&!items.length;
 if($('review').hidden)return;
 preview.width=source.width;preview.height=source.height;overlay=surface(preview.width,preview.height);
 list.hidden=$('reject').hidden=manual;
 $('addObject').hidden=trial||manual;
 list.replaceChildren(...items.map(o=>new Option(name(o)+(o.score!=null?' · '+Math.round(o.score*100)+'%':''),o.id)));
 if(selected)list.value=selected.id;
 chooseBrush('pick');
 $('brushPanel').hidden=trial||manual;
 mask=!manual&&!trial&&selected?buildMask():null;
 $('maskNote').textContent=manual?'Przeciągnij po miniaturze, aby zaznaczyć obszar.':trial?'Próba kontrolna. Obiekty nie zostaną dodane do projektu.':mask?'Niebieski kolor pokazuje przybliżony wycinek. Pierwszy wybór zastąpi domyślne wycięcie.':'Brak wyraźnego konturu. Zamaluj obiekt pędzlem lub obrysuj część.';
 if(imported&&!manual)$('maskNote').textContent=selected?.whole?'Startujesz z całym obrazem. PNG zachowuje przezroczystość.':'Niebieski kolor wskazuje wybrany fragment drugiego zdjęcia.';
 render();
}
function render(rect){
 const w=preview.width,h=preview.height,u=Math.max(1,w/290);
 g.clearRect(0,0,w,h);g.drawImage(source,0,0);
 if(mask){
  const tint=overlay; tint.globalCompositeOperation='source-over';tint.clearRect(0,0,w,h);tint.drawImage(mask,0,0);tint.globalCompositeOperation='source-in';tint.fillStyle='#426aff77';tint.fillRect(0,0,w,h);g.drawImage(tint.canvas,0,0);
 }
 for(const o of rect?[rect]:[...items.filter(o=>o!==selected),...(selected?[selected]:[])]){
  g.lineWidth=u*2;g.strokeStyle=g.fillStyle=o===selected||rect?'#224ad4':'#28271f';
  g.strokeRect(o.x*w,o.y*h,o.w*w,o.h*h);
  if(rect)continue;
  g.fillRect(o.x*w,o.y*h,24*u,17*u);g.fillStyle='white';g.font='bold '+11*u+'px system-ui';g.fillText(o.id,o.x*w+4*u,o.y*h+12*u);
 }
}
$('recognize').onclick=()=>analyze(0);
$('objectTest').onclick=()=>analyze(1);
$('doubleTest').onclick=()=>analyze(2);
list.onchange=()=>{selected=items.find(o=>o.id===+list.value);show()};
$('reject').onclick=()=>{items=items.filter(o=>o!==selected);if(imported&&!items.length)items=[whole()];selected=items[0];status.textContent='Pozostałe obiekty: '+items.length+'. Warstwy bez zmian.';show()};
$('manualBox').onclick=()=>{
 if(!source||trial){reset();source=scaled(img)}
 manual=!manual;anchor=null;$('manualBox').textContent=manual?'Anuluj obszar':'Wskaż obszar';show();
};
function coords(e){
 const r=preview.getBoundingClientRect();
 return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)};
}
function box(p){return {x:Math.min(p.x,anchor.x),y:Math.min(p.y,anchor.y),w:Math.abs(p.x-anchor.x),h:Math.abs(p.y-anchor.y)}}
preview.onpointerdown=e=>{
 if(busy||edit)return;
 const p=coords(e);
 if(brush==='seed'&&selected&&!trial&&!manual){
  (selected.strokes??=[]).push({seed:p});mask=buildMask();render();
  $('maskNote').textContent='Zaznaczenie od punktu. Dotknij innego miejsca albo popraw pędzlem.';return
 }
 if(brush==='lasso'&&selected&&!trial&&!manual){
  preview.setPointerCapture(e.pointerId);outline=[[p.x*preview.width,p.y*preview.height]];g.drawImage(source,0,0);return;
 }
 if(brush!=='pick'&&selected&&!trial&&!manual){
  preview.setPointerCapture(e.pointerId);
  stroke={erase:brush==='erase',width:Math.max(1,+$('brushSize').value*preview.width/100),points:[[p.x*preview.width,p.y*preview.height]]};
  (selected.strokes??=[]).push(stroke);
  mask??=surface(source.width,source.height).canvas;
  line(mask.getContext('2d'),stroke);render();
  $('maskNote').textContent='Niebieski obszar zostanie przeniesiony na warstwę. Wróć do „Wybór”, aby zmienić obiekt.';
  return;
 }
 if(manual){anchor=p;preview.setPointerCapture(e.pointerId);return}
 const hit=items.filter(o=>p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h).sort((a,b)=>a.w*a.h-b.w*b.h);
 if(hit.length){selected=hit[(hit.indexOf(selected)+1)%hit.length];show()}
};
preview.onpointermove=e=>{
 if(busy||edit)return;
 if(outline){
  const p=coords(e),next=[p.x*preview.width,p.y*preview.height];
  g.beginPath();g.moveTo(...outline.at(-1));g.lineTo(...next);
  g.lineWidth=preview.width/95;g.strokeStyle='white';g.stroke();g.lineWidth=preview.width/180;g.strokeStyle='#234ad0';g.stroke();
  outline.push(next);return;
 }
 if(stroke&&preview.hasPointerCapture(e.pointerId)){
  const p=coords(e),next=[p.x*preview.width,p.y*preview.height];
  line(mask.getContext('2d'),{...stroke,points:[stroke.points.at(-1),next]});
  stroke.points.push(next);render();return;
 }
 if(anchor)render(box(coords(e)))
};
preview.onlostpointercapture=()=>{stroke=null};
preview.onpointercancel=()=>{anchor=null;show()};
preview.onpointerup=e=>{
 if(outline){
  if(outline.length>2){(selected.strokes??=[]).push({outline});mask=buildMask()}
  outline=null;render();return;
 }
 stroke=null;if(!anchor||busy||edit)return;
 const rect=box(coords(e));anchor=null;
 if(rect.w<.03||rect.h<.03){render();return}
 selected={...rect,label:labels.manual,id:++serial};items.push(selected);
 manual=false;$('manualBox').textContent='Wskaż obszar';status.textContent='Zaznaczono obszar.';show();
};
$('addObject').onclick=()=>{
 if(!selected||trial||manual)return;
 const existing=parts.findIndex(p=>p.box?.id===selected.id);
 if(!mask||!mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data.some(v=>v>128)){
  status.textContent='Pusta maska. Zaznacz obiekt pędzlem.';return;
 }
 if(imported){
  try{addArtwork(source,mask,selected.label);reset();$('objectsPanel').open=false}
  catch(e){status.textContent=e.message}
  return
 }
 // Freeze the committed selection so the next brush gesture is only a preview.
 const saved=surface(mask.width,mask.height);
 saved.drawImage(mask,0,0);
 const snapshot=structuredClone(selected);
 if(existing>=0){
  active=existing;parts[active].mask=saved.canvas;parts[active].box=snapshot;
  rebuild();play();status.textContent='Zaktualizowano maskę wybranej warstwy.';return
 }
 if(!mask||parts.filter(p=>!p.art).length>=6||parts.some(p=>p.action==='joint')){
  status.textContent=!mask?'Brak maski. Obrysuj element ręcznie.':'Brak miejsca lub aktywny szkielet. Zachowano warstwy.';return
 }
 const o=selected;
 if(parts[0]?.automatic)parts.shift();
 active=parts.length;
 parts.push({name:name(o),box:snapshot,mask:saved.canvas,x:o.x+o.w/2,y:o.y+o.h,cx:o.x+o.w/2,cy:o.y+o.h/2,action:'tilt',power:24});
 rebuild();play();status.textContent='Dodano warstwę '+name(o)+'. Ustaw oś i ruch.';
};
})();
