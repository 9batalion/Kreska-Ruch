// 9batalion/Kreska · index.html 
// ISO BMFF: one video track, one chunk, 30 fps, no audio.
function mp4(samples,config){
 const bytes=(...args)=>new Uint8Array(args),u=n=>bytes(n>>>24,n>>>16,n>>>8,n),short=n=>bytes(n>>8,n),str=s=>new TextEncoder().encode(s),zero=n=>new Uint8Array(n);
 function box(name,...parts){
 let size=8+parts.reduce((s,p)=>s+p.length,0),b=zero(size),i=8;
 b.set(u(size));b.set(str(name),4);for(let p of parts){b.set(p,i);i+=p.length}return b
 }
 const matrix=box('temp',u(65536),zero(12),u(65536),zero(12),u(1<<30)).slice(8);
 const f=box('ftyp',str('isom'),u(512),str('isomiso2avc1mp41'));
 const t=u(samples.length),z=u(0),one=u(1),w=c.width,h=c.height;
 const mv=box('mvhd',zero(12),u(30),t,u(65536),short(256),zero(10),matrix,zero(24),u(2));
 const tk=box('tkhd',u(7),zero(8),one,z,t,zero(16),matrix,u(w*65536),u(h*65536));
 const md=box('mdhd',zero(12),u(30),t,short(21956),short(0));
 const hd=box('hdlr',zero(8),str('vide'),zero(12),str('Video'),bytes(0));
 const avc=box('avc1',zero(6),short(1),zero(16),short(w),short(h),u(72<<16),u(72<<16),z,short(1),zero(32),short(24),short(65535),box('avcC',config));
 const keys=samples.flatMap((s,i)=>s.key?[u(i+1)]:[]);
 const st=box('stbl',box('stsd',z,one,avc),box('stts',z,one,t,one),box('stss',z,u(keys.length),...keys),box('stsc',z,one,one,t,one),box('stsz',z,z,t,...samples.map(s=>u(s.b.length))),box('stco',z,one,u(f.length+8)));
 const minf=box('minf',box('vmhd',one,zero(8)),box('dinf',box('dref',z,one,box('url ',one))),st);
 const mediaSize=samples.reduce((n,s)=>n+s.b.length,8);
 return new Blob([f,u(mediaSize),str('mdat'),...samples.map(s=>s.b),box('moov',mv,box('trak',tk,box('mdia',md,hd,minf)))],{type:'video/mp4'})
}
async function encode(){
 let samples=[],config,error;
 const enc=new VideoEncoder({output(chunk,meta){
 let b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);
 samples.push({b,key:chunk.type==='key',time:chunk.timestamp});
 if(meta.decoderConfig?.description)config=new Uint8Array(meta.decoderConfig.description)
 },error(e){error=e}});
 try{
 enc.configure({codec:'avc1.420028',width:c.width,height:c.height,bitrate:16000000,framerate:30,latencyMode:'realtime',avc:{format:'avc'}});
 for(let i=0;i<duration*.03;i++){
 if(error)throw error;
 draw(i*1000/30,i===0);
 const frame=new VideoFrame(c,{timestamp:Math.round(i*1e6/30)});
 try{enc.encode(frame,{keyFrame:i%90===0})}finally{frame.close()}
 if(i%8===0){statusEl.textContent='Tworzenie MP4 · '+Math.floor(i/(duration*.0003))+'%';await new Promise(r=>setTimeout(r,0))}
 if(enc.encodeQueueSize>8)await enc.flush()
 }
 await enc.flush();if(!config||samples.length!==duration*.03||samples.some((s,i)=>i&&s.time<samples[i-1].time))throw Error();
 return mp4(samples,config)
 }finally{if(enc.state!=='closed')enc.close()}
}
async function record(){
 const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
 if(!mime)throw Error();
 statusEl.textContent='Nagrywanie · pozostaw tę kartę otwartą do końca filmu';
 draw(0,true);
 const stream=c.captureStream(30),data=[];
 try{
 let r=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:16000000});
 return await new Promise((ok,fail)=>{
 r.ondataavailable=e=>{if(e.data.size)data.push(e.data)};
 r.onerror=fail;r.onstop=()=>data.length?ok(new Blob(data,{type:mime})):fail();
 r.start();let start=performance.now();
 function next(){if(r.state!=='recording')return;
 let t=performance.now()-start;if(document.hidden){fail();r.stop();return}
 draw(Math.min(t,duration));if(t>=duration)r.stop();else raf=requestAnimationFrame(next)}
 next()
 })
 }finally{stream.getTracks().forEach(t=>t.stop());pause()}
}

