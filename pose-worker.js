'use strict';
let detector;
const library='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const model='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
async function asset(url){
 const r=await fetch(url,{credentials:'omit'});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r;
}
let cpuModel,useCPU=false,poseOnly=false;
async function loadCPUModel(stage){
 const options={architecture:'MobileNetV1',outputStride:16,multiplier:0.75,quantBytes:2};
 try{
  stage('BodyPix · JS');
  importScripts('https://cdn.jsdelivr.net/npm/@tensorflow-models/body-pix@2.2.0/dist/body-pix.min.js');
  stage('BodyPix · wagi');
  return await self.bodyPix.load(options);
 }catch(e){
  stage('PoseNet · JS');
  poseOnly=true;
  importScripts('https://cdn.jsdelivr.net/npm/@tensorflow-models/posenet@2.2.2/dist/posenet.min.js');
  stage('PoseNet · wagi');
  return await self.posenet.load({...options,inputResolution:385});
 }
}
async function bodyPixCPU(pixels,width,height,stage){
 if(!cpuModel){
  stage('TensorFlow.js · CPU');
  importScripts('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
  await self.tf.setBackend('cpu');await self.tf.ready();
  cpuModel=await loadCPUModel(stage);
 }
 stage((poseOnly?'PoseNet':'BodyPix')+' · analiza CPU');
 const rgb=new Int32Array(width*height*3);
 for(let i=0,k=0;i<pixels.length;i+=4){rgb[k++]=pixels[i];rgb[k++]=pixels[i+1];rgb[k++]=pixels[i+2]}
 const tensor=self.tf.tensor3d(rgb,[height,width,3],'int32');
 try{
  const result=poseOnly?null:await cpuModel.segmentPerson(tensor,{internalResolution:Math.min(1,385/Math.max(width,height)),segmentationThreshold:.55,maxDetections:1,scoreThreshold:.4});
  const pose=poseOnly?await cpuModel.estimateSinglePose(tensor):result.allPoses?.[0],joints=[],alpha=result?Float32Array.from(result.data):null;
  const map=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28];
  if(pose&&pose.score>=.32&&(!alpha||alpha.some(Boolean))){
   pose.keypoints.forEach(({position,score},i)=>joints[map[i]]={x:position.x/width,y:position.y/height,visibility:score});
  }
  return {joints,alpha,w:width,h:height,engine:poseOnly?'PoseNet CPU':'BodyPix CPU'};
 }finally{tensor.dispose()}
}
async function mediaPipe(pixels,width,height,stage){
 const canvas=new OffscreenCanvas(width,height);
 canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
 const bitmap=canvas.transferToImageBitmap();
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
   return {joints:result.landmarks[0]||[],alpha,w:mask?.width,h:mask?.height,engine:'MediaPipe'};
  }finally{result.close?.()}
 }finally{bitmap.close()}
}
self.onmessage=async({data:{id,pixels,width,height}})=>{
 const send=(data,transfer=[])=>self.postMessage({id,...data},transfer);
 const stage=label=>send({stage:label});
 try{
  let result;
  if(!useCPU){
   try{
    stage('Sprawdzenie WebGL 2');
    if(!detector){
     const gl=new OffscreenCanvas(2,2).getContext('webgl2');
     if(!gl)throw Error('brak WebGL 2');
     gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    result=await mediaPipe(pixels,width,height,stage);
   }catch(e){
    stage('Tryb CPU · '+String(e.message).slice(0,90));
    try{detector?.close()}catch{}
    detector=null;useCPU=true;
   }
  }
  if(useCPU)result=await bodyPixCPU(pixels,width,height,stage);
  send({result},result.alpha?[result.alpha.buffer]:[]);
 }catch(e){send({error:String(e?.message||e).slice(0,200)})}
};
