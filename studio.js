'use strict';
const $=id=>document.getElementById(id), c=$('c'),ctx=c.getContext('2d',{alpha:false,willReadFrequently:true}),statusEl=$('status');
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI;
let img=pavilion(),face,point,mode='auto',duration=6000,raf=0,busy=false,at=0;
let W,H,frame,ink,paper,grid,cols,rows;
const step=10;
function clearLink(){
 if($('link').hasAttribute('href'))URL.revokeObjectURL($('link').href);
 $('link').removeAttribute('href');$('link').hidden=true;$('save').hidden=false;statusEl.textContent='';
}
// Local graphite contrast from Kreska, with two scales and broken cross-hatching.
function prepare(){
 const scale=parseInt($('size').value)/Math.max(img.width,img.height);
 W=c.width=2*Math.max(1,Math.round(img.width*scale/2));
 H=c.height=2*Math.max(1,Math.round(img.height*scale/2));
 ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,W,H);
 frame=ctx.getImageData(0,0,W,H);
 const n=W*H,s=W+1,L=new Float32Array(n),sum=new Float64Array(s*(H+1));
 ink=new Float32Array(n);paper=new Float32Array(n);
 cols=Math.ceil(W/step)+1;rows=Math.ceil(H/step)+1;grid=new Float32Array(cols*rows*2);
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
  const border=clamp(5*Math.min(x/W,1-x/W,y/H,1-y/H)+.055*wobble);
  ink[i]=(.18+.82*border*border*(3-2*border))*Math.min(1.4,edge*2.35+tone*(.46+.76*h1+.52*h2*clamp(tone*3-.6)+rand()*.39));
  paper[i]=(rand()+rand()-1)*21+2*Math.sin(y*.78+Math.sin(x*.06))+3*((x/W-.5)**2+(y/H-.5)**2);
 }
 update();
}
function update(){
 clearLink();
 const active=mode==='auto'?(face?'portrait':'depth'):mode;
 $('info').textContent=(img.tagName==='CANVAS'?'Przykład':'Zdjęcie')+' · '+W+' × '+H+' · '+({portrait:'Portret',depth:'Głębia',wind:'Wiatr',water:'Woda'})[active];
 $('tip').textContent=({portrait:'Delikatny ruch głowy i ramion. Dotknij środka twarzy, aby ustawić ruch.',depth:'Plany przesuwają się w różnym tempie. Dotknij głównego obiektu.',wind:'Dotknij korony drzewa, włosów lub trawy. Ruch słabnie wraz z odległością.',water:'Dotknij linii brzegu. Fale pojawią się poniżej tej linii.'})[active];
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 draw(at);
}
// Sample a smooth inverse displacement field. Pin edges so no blank margins enter the frame.
function motion(t){
 const kind=mode==='auto'?(face?'portrait':'depth'):mode;
 const f=point||(kind==='portrait'&&face)||{x:.5,y:kind==='water'?.62:kind==='portrait'?.37:.5};
 const m=Math.min(W,H),a=+$('power').value*.01*m, r=face?.d||.38;
 const beat=Math.sin(t),swell=Math.sin(2*t+.45);
 for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=i*step/W,y=j*step/H,dx=(x-f.x)*W/m,dy=(y-f.y)*H/m;
  const fade=clamp(Math.min(x,1-x,y,1-y)*12);
  let u=0,v=0;
  if(kind==='water'){
   const d=clamp((y-f.y)/Math.max(.01,1-f.y)),wave=62*d+4*Math.sin(x*5+d*8);
   u=.022*Math.sin(wave+2*t)*d;v=.009*(Math.sin(wave*.62-t)+.42*Math.cos(wave*1.7+3*t))*d;
  }else if(kind==='wind'){
   const strength=Math.exp(-5*dx*dx-4*dy*dy)*clamp(.95-dy*2);
   u=strength*(.041*Math.sin(t+dy*3)+.014*Math.sin(3*t+dx*8+dy*7));v=.01*strength*Math.sin(2*t+dx*9);
  }else if(kind==='portrait'){
   const head=Math.exp(-.65*((dx/r)**2+(dy/r)**2)**2);
   const chest=Math.exp(-2*dx*dx-7*(dy-r)**2);
   u=head*(.014*beat-.035*dy*swell);v=head*(.006*Math.cos(t)+.035*dx*swell)+.009*chest*swell;
  }else{
   const z=Math.exp(-4*(dx*dx+dy*dy));
   u=(.038*z-.014+.009*y)*beat;v=.012*(z-.35)*Math.cos(t)+.012*dy*z*swell;
  }
  grid[k++]=u*a*fade;grid[k++]=v*a*fade;
 }
}
function draw(ms){
 at=ms;motion(tau*ms/duration);
 const pixels=frame.data,pressure=+$('lead').value*3.48+56,grain=+$('grain').value*.021;
 for(let y=0,p=0;y<H;y++){
  const row=Math.floor(y/step)*cols*2,b=y%step/step;
  for(let x=0;x<W;x+=step){
   const k=row+2*(x/step),l=k+cols*2;
   let u=grid[k]*(1-b)+grid[l]*b,v=grid[k+1]*(1-b)+grid[l+1]*b;
   const du=(grid[k+2]*(1-b)+grid[l+2]*b-u)/step,dv=(grid[k+3]*(1-b)+grid[l+3]*b-v)/step;
   for(let q=x;q<Math.min(x+step,W);q++,p++,u+=du,v+=dv){
    const X=Math.max(0,Math.min(W-1.001,q+u)),Y=Math.max(0,Math.min(H-1.001,y+v));
    const i=(Y|0)*W+(X|0),fx=X-(X|0),fy=Y-(Y|0);
    const g=(1-fy)*(ink[i]*(1-fx)+ink[i+1]*fx)+fy*(ink[i+W]*(1-fx)+ink[i+W+1]*fx);
    const value=246-Math.min(219,g*pressure)+paper[p]*grain*(.62+g);
    pixels[4*p]=value;pixels[4*p+1]=value-3;pixels[4*p+2]=value-10+g*10;
   }
  }
 }
 ctx.putImageData(frame,0,0);$('time').textContent=(ms/1000).toFixed(1);$('seek').value=ms;
}
function pause(){cancelAnimationFrame(raf);raf=0;$('play').textContent='▶︎';$('play').setAttribute('aria-label','Odtwórz')}
function play(){
 pause();const start=performance.now()-at;
 $('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pauza');
 function next(now){if(now>=start)draw((now-start)%duration);raf=requestAnimationFrame(next)}
 raf=requestAnimationFrame(next);
}
$('play').onclick=()=>raf?pause():play();
$('seek').oninput=e=>{pause();draw(+e.target.value)};
$('length').onchange=e=>{const running=raf;duration=parseInt(e.target.value)*1000;$('seek').max=duration;$('end').textContent=duration/1000+'s';at=0;update();if(running)play()};
$('size').onchange=prepare;
for(const id of ['power','grain','lead']){
 const el=$(id);el.oninput=()=>{el.previousElementSibling.value=el.value+'%';if(frame)update()};el.oninput();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;point=null;update()});
c.onclick=e=>{
 if(busy)return;
 const box=c.getBoundingClientRect();point={x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height};update();
};
$('reset').onclick=()=>{point=null;update()};
function load(source){
 img=source;face=img.tagName==='CANVAS'?null:locateFaces(img,420).find(f=>f.n>=8);
 point=null;at=0;prepare();play();
}
$('demo').onclick=()=>load(pavilion());
$('open').onclick=()=>$('file').click();
function lock(value){
 busy=value;document.querySelectorAll('button,input,select').forEach(el=>el.disabled=value);
}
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
load(img);
