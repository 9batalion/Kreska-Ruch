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
 brush=value;stroke=null;
 $('diameter').hidden=brush==='pick';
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
 const base=extract(selected);
 if(!selected.strokes?.length)return base;
 const tool=surface(source.width,source.height);
 if(base)tool.drawImage(base,0,0);
 for(const s of selected.strokes)line(tool,s);
 return tool.canvas;
}
$('undoStroke').onclick=()=>{
 if(!selected?.strokes?.length)return;
 selected.strokes.pop();mask=buildMask();render();
 $('maskNote').textContent='Cofnięto ostatni ruch pędzla.';
};
function dispose(){clearTimeout(idle);worker?.terminate();worker=null}
function reset(){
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
  const input=kind?await sample(kind===2,ctrl.signal):scaled(img);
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
     const old=kind?null:parts.find(p=>p.box&&p.box.label===o.label&&!claimed.has(p.box.id)&&overlap(o,p.box)>.75);
     o.id=old?.box.id??++serial;claimed.add(o.id);if(old)o.strokes=structuredClone(old.box.strokes||[]);
    }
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
function extract(o){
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
 render();
}
function render(rect){
 const w=preview.width,h=preview.height,u=Math.max(1,w/290);
 g.drawImage(source,0,0);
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
$('reject').onclick=()=>{items=items.filter(o=>o!==selected);selected=items[0];status.textContent='Pozostałe obiekty: '+items.length+'. Warstwy bez zmian.';show()};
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
 // Freeze the committed selection so the next brush gesture is only a preview.
 const saved=surface(mask.width,mask.height);
 saved.drawImage(mask,0,0);
 const snapshot=structuredClone(selected);
 if(existing>=0){
  active=existing;parts[active].mask=saved.canvas;parts[active].box=snapshot;
  rebuild();play();status.textContent='Zaktualizowano maskę wybranej warstwy.';return
 }
 if(!mask||parts.length>=6||parts.some(p=>p.action==='joint')){
  status.textContent=!mask?'Brak maski. Obrysuj element ręcznie.':'Brak miejsca lub aktywny szkielet. Zachowano warstwy.';return
 }
 const o=selected;
 if(parts.length===1&&parts[0].automatic)parts=[];
 active=parts.length;
 parts.push({name:name(o),box:snapshot,mask:saved.canvas,x:o.x+o.w/2,y:o.y+o.h,cx:o.x+o.w/2,cy:o.y+o.h/2,action:'tilt',power:24});
 rebuild();play();status.textContent='Dodano warstwę '+name(o)+'. Ustaw oś i ruch.';
};
})();
