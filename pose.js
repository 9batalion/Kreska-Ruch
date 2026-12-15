// Pixel ownership is computed once in the source image, before the pencil pass.
// Each limb is a pair of connected rigid sprites. A child follows the parent's tip.
let poseWorker;
const limbs=[
 ['Prawa ręka',12,14,16,20],['Lewa ręka',11,13,15,19],
 ['Prawa noga',24,26,28,32],['Lewa noga',23,25,27,31]
];
const poseURL=new URL('pose-worker.js?v=01a3',document.currentScript.src);
let sequence=0,idleTimer;
function releaseWorker(){
 clearTimeout(idleTimer);poseWorker?.terminate();poseWorker=null;
}
function detectBody(test=false){
 const id=++sequence,ctrl=new AbortController(),cancel=$('stopPose'),note=$('poseNote'),log=$('poseLog');
 clearTimeout(idleTimer);log.textContent='';
 return new Promise((resolve,reject)=>{
  let done=false,step='',start=performance.now(),timer;
  function stage(next){
   const now=performance.now();
   if(step)log.textContent+=step+' · '+Math.round(now-start)+' ms\n';
   step=next;start=now;
   if(next)note.textContent=step+'…';
  }
  function finish(err,value){
   if(done)return;
   done=true;clearTimeout(timer);ctrl.abort();stage('');
   cancel.hidden=true;cancel.onclick=null;
   if(err){
    releaseWorker();reject(err);return;
   }
   poseWorker.onerror=poseWorker.onmessage=poseWorker.onmessageerror=null;
   idleTimer=setTimeout(releaseWorker,90000);resolve(value);
  }
  function fail(reason){
   if(done)return;
   log.textContent+=String(reason).replace(/blob:[^ ]+/g,'blob').slice(0,200)+'\n';
   finish(Error('Błąd na etapie „'+step+'”. Ponów próbę lub wskaż trzy punkty.'));
  }
  timer=setTimeout(()=>fail('Przekroczono 45 s'),45000);
  cancel.hidden=false;cancel.disabled=false;
  cancel.onclick=()=>finish(Error('Przerwano analizę.'));
  async function run(){
   let source=img;
   if(test){
    stage('Zdjęcie kontrolne');
    const r=await fetch('https://storage.googleapis.com/mediapipe-assets/pose.jpg',{signal:ctrl.signal,credentials:'omit'});
    if(!r.ok)throw Error('HTTP '+r.status);
    source=await createImageBitmap(await r.blob());
   }
   if(done){if(test)source.close();return}
   stage('Przygotowanie obrazu');
   const scale=Math.min(1,850/Math.max(source.width,source.height)),g=surface(Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
   g.drawImage(source,0,0,g.canvas.width,g.canvas.height);
   if(test)source.close();
   const {width,height}=g.canvas,pixels=g.getImageData(0,0,width,height).data;
   if(done)return;
   try{
    stage(poseWorker?'Wznowienie':'Start wątku');
    poseWorker??=new Worker(poseURL);
    poseWorker.onerror=e=>fail(e.message||'Nie można uruchomić wątku');
    poseWorker.onmessageerror=()=>fail('Nie można odczytać wyniku');
    poseWorker.onmessage=({data})=>{
     if(done||data.id!==id)return;
     if(data.stage)stage(data.stage);
     else if(data.error)fail(data.error);
     else if(data.result)finish(null,data.result);
    };
    poseWorker.postMessage({id,pixels,width,height},[pixels.buffer]);
   }catch(e){throw e}
  }
  run().catch(fail);
 });
}
function visible(p){return p&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??1)>=.6}
function chains(data){
 return limbs.map(([name,a,b,c,d],id)=>{
  const pts=[a,b,c,d].map(j=>data.joints[j]);
  if(!pts.slice(0,3).every(visible))return null;
  if(!visible(pts[3]))pts.pop();
  return {name,id,pts};
 }).filter(Boolean);
}
function makeRig(data,chosen){
 const list=chains(data).filter(l=>chosen==='all'||l.id===+chosen);
 if(!list.length)throw Error('Nie widzę wszystkich trzech stawów. Wskaż je ręcznie.');
 const s=Math.min(1,850/Math.max(W,H)),w=Math.round(W*s)||1,h=Math.round(H*s)||1;
 const layers=[],bones=[];
 for(const {name,id,pts} of list){
  const xy=pts.map(p=>[p.x*w,p.y*h]),leg=id>=2;
  const length=i=>Math.hypot(xy[i][0]-xy[i+1][0],xy[i][1]-xy[i+1][1]);
  if(Math.min(length(0),length(1))<5)continue;
  const radius=Math.max(2,(length(0)+length(1))*(leg?.133:.105));
  const parent=layers.length;
  for(let i=0;i<2;i++){
   const {x,y}=pts[i],g=surface(w,h);
   const p={name:name+' · '+(leg?['udo','podudzie']:['ramię','przedramię'])[i],mask:g.canvas,x,y,cx:x,cy:y,
    action:'joint',power:(id%2?1:-1)*(leg?-1:1)*(i?58:25),phase:(id%2?Math.PI:0)+(leg?Math.PI:0),parent:i?parent:null};
   layers.push(p);
   bones.push({a:xy[i],b:xy[i+1],r:radius*(i?.86:1),index:parent+i,g,buf:g.createImageData(w,h)});
   if(i&&xy[3])bones.push({...bones.at(-1),a:xy[2],b:xy[3],r:radius*.89});
  }
 }
 if(!layers.length)throw Error('Stawy są zbyt blisko siebie. Wybierz większą sylwetkę.');
 const distances=new Float32Array(w*h).fill(Infinity),owners=new Int8Array(w*h).fill(-1);
 for(const {a:[x,y],b:[u,v],r,index} of bones){
  const dx=u-x,dy=v-y,len=dx*dx+dy*dy||1;
  for(let j=Math.max(0,Math.floor(Math.min(y,v)-r));j<=Math.min(h-1,Math.ceil(Math.max(y,v)+r));j++)
   for(let i=Math.max(0,Math.floor(Math.min(x,u)-r));i<=Math.min(w-1,Math.ceil(Math.max(x,u)+r));i++){
    const t=clamp(((i-x)*dx+(j-y)*dy)/len),d=((i-x-t*dx)**2+(j-y-t*dy)**2)/(r*r),k=j*w+i;
    if(d<1&&d<distances[k]){distances[k]=d;owners[k]=index}
   }
 }
 const unique=bones.filter((b,i)=>bones.findIndex(q=>q.index===b.index)===i);
 for(let i=0;i<owners.length;i++){
  const n=owners[i];if(n<0)continue;
  const opacity=data.alpha?clamp((data.alpha[Math.floor((i/w|0)*data.h/h)*data.w+Math.floor(i%w*data.w/w)]-.25)*3):1;
  unique[n].buf.data[4*i+3]=255*opacity*clamp((1-distances[i])*12);
 }
 if(unique.some(b=>!b.buf.data.some(v=>v>100)))throw Error('Nie udało się wydzielić części. Wskaż stawy ręcznie.');
 for(const b of unique)b.g.putImageData(b.buf,0,0);
 parts=layers.concat(parts.filter(p=>p.art));active=0;edit='';at=0;rebuild();play();
}
function jointPose(p,t){
 const value=q=>q.power*.007*Math.sin(tau*t+q.phase+(q.parent===null?0:-.48));
 if(p.parent===null)return {angle:value(p),dx:0,dy:0};
 const root=parts[p.parent],r=value(root),x=(p.x-root.x)*W,y=(p.y-root.y)*H;
 return {angle:r+value(p),dx:x*(Math.cos(r)-1)-y*Math.sin(r),dy:x*Math.sin(r)+y*(Math.cos(r)-1)};
}
function manualRig(){
 const id=Math.max(0,+$('which').value||0),joints=[];
 points.forEach(([x,y],i)=>joints[limbs[id][i+1]]={x,y});
 makeRig({joints},String(id));
}
$('joints').onclick=()=>startEdit('joints');
async function analyzePose(test){
 window.dispatchEvent(new Event('kreska-pose'));
 if(busy||edit)return;
 const resume=!!raf;pause();lock(true);
 const note=$('poseNote');
 try{
  const data=await detectBody(test);
  $('poseLog').textContent+=data.engine+' · '+data.joints.filter(Boolean).length+' punktów';
  if(test){
   note.textContent='Test bez zmian w projekcie. Punkty: '+data.joints.filter(Boolean).length+', widoczne kończyny: '+chains(data).length+', maska: '+(data.alpha?'tak':'nie')+'.';
   return;
  }
  poseData=data;
  if(!data.joints.length){note.textContent='Nie wykryto osoby. Warstwy pozostały bez zmian.';return}
  makeRig(data,$('which').value);
  note.textContent='Wykryte kończyny: '+parts.filter(p=>p.action==='joint').length/2+'. Sprawdź ruch na podglądzie.';
 }catch(e){note.textContent=e.message}
 finally{lock(false);if(resume&&!raf)play()}
}
$('detect').onclick=()=>analyzePose(false);
$('poseTest').onclick=()=>analyzePose(true);
