// Pixel ownership is computed once in the source image, before the pencil pass.
// Each limb is a pair of connected rigid sprites. A child follows the parent's tip.
let poseWorker;
const limbs=[
 ['Prawa ręka',12,14,16,20],['Lewa ręka',11,13,15,19],
 ['Prawa noga',24,26,28,32],['Lewa noga',23,25,27,31]
];
const library='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const model='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
// Classic worker supports importScripts used by the WASM loader.
function workerMain(){
 let detector;
 self.onmessage=async({data:{library,model,bitmap}})=>{
  try{
   if(!detector){
    const {FilesetResolver,PoseLandmarker}=await import(library+'/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks(library+'/wasm');
    detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'IMAGE',numPoses:1,outputSegmentationMasks:true});
   }
   const result=detector.detect(bitmap);
   try{
    const mask=result.segmentationMasks?.[0];
    self.postMessage({joints:result.landmarks[0]||[],alpha:mask?mask.getAsFloat32Array().slice():null,w:mask?.width,h:mask?.height});
   }finally{result.close?.()}
  }catch(error){self.postMessage({error:String(error)})}
  finally{bitmap.close()}
 };
}
async function detectBody(){
 const ratio=Math.min(1,850/Math.max(img.width,img.height)),g=surface(Math.max(1,Math.round(img.width*ratio)),Math.max(1,Math.round(img.height*ratio)));
 g.drawImage(img,0,0,g.canvas.width,g.canvas.height);
 const bitmap=await createImageBitmap(g.canvas);
 if(!poseWorker){
  const url=URL.createObjectURL(new Blob(['('+workerMain.toString()+')()'],{type:'text/javascript'}));
  try{poseWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 }
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>stop('Przekroczono czas ładowania.'),30000);
  const cancel=$('stopPose');
  cancel.hidden=false;cancel.disabled=false;
  function clean(){clearTimeout(timer);cancel.hidden=true;cancel.onclick=null}
  function stop(reason){
   clean();poseWorker?.terminate();poseWorker=null;reject(Error(reason));
  }
  cancel.onclick=()=>stop('Przerwano analizę.');
  poseWorker.onerror=()=>stop('Błąd modelu.');
  poseWorker.onmessage=({data})=>{
   if(data.error){stop('Błąd modelu.');return}
   clean();resolve(data)
  };
  try{poseWorker.postMessage({library,model,bitmap},[bitmap])}catch{stop('Błąd obrazu.')}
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
 parts=layers;active=0;edit='';at=0;rebuild();play();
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
$('detect').onclick=async()=>{
 pause();lock(true);$('poseNote').textContent='Wczytuję model i analizuję sylwetkę…';
 try{
  if(!poseData)poseData=await detectBody();
  makeRig(poseData,$('which').value);
  $('poseNote').textContent='Wykryte kończyny: '+parts.length/2+'. Sprawdź ruch na podglądzie.';
 }catch(err){
  $('poseNote').textContent=poseData?err.message:(err.message==='Przerwano analizę.'?err.message:'Model niedostępny. Sprawdź internet lub wskaż trzy stawy ręcznie.');
 }finally{lock(false)}
};
