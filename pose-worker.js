'use strict';
let detector;
const library='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const model='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
async function asset(url){
 const r=await fetch(url,{credentials:'omit'});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r;
}
self.onmessage=async({data:{id,bitmap}})=>{
 const send=(data,transfer=[])=>self.postMessage({id,...data},transfer);
 const stage=label=>send({stage:label});
 try{
  if(!detector){
   stage('Biblioteka JS');
   const {FilesetResolver,PoseLandmarker}=await import(library+'/vision_bundle.mjs');
   stage('Pobranie WASM');
   const files=await FilesetResolver.forVisionTasks(library+'/wasm');
   const binary=await (await asset(files.wasmBinaryPath)).blob();
   stage('Pobranie wag');
   const weights=new Uint8Array(await (await asset(model)).arrayBuffer());
   stage('Uruchomienie MediaPipe');
   const url=URL.createObjectURL(binary);
   try{
    detector=await PoseLandmarker.createFromOptions({...files,wasmBinaryPath:url},
     {baseOptions:{modelAssetBuffer:weights,delegate:'CPU'},runningMode:'IMAGE',numPoses:1,outputSegmentationMasks:true});
   }finally{URL.revokeObjectURL(url)}
  }
  stage('Analiza sylwetki');
  const result=detector.detect(bitmap);
  try{
   const mask=result.segmentationMasks?.[0],alpha=mask?mask.getAsFloat32Array().slice():null;
   send({result:{joints:result.landmarks[0]||[],alpha,w:mask?.width,h:mask?.height}},alpha?[alpha.buffer]:[]);
  }finally{result.close?.()}
 }catch(e){send({error:String(e?.message||e).slice(0,200)})}
 finally{bitmap.close()}
};
