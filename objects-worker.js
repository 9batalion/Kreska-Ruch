'use strict';
// Inference stays inside this worker. Only public model files are requested.
let net,engine,bytes=0;
// Count model payloads, even when Resource Timing omits cross-origin lengths.
// This measures decoded files, including cached responses, not network traffic.
async function measureLoad(key,stage){
 const get=self.fetch;
 self.fetch=async(...args)=>{
  const response=await get.apply(self,args);
  if(response.ok&&response.url.startsWith('https://storage.googleapis.com/')){
   const size=Number(response.headers.get('content-length'));
   bytes+=size>0?size:(await response.clone().arrayBuffer()).byteLength;
  }
  return response;
 };
 try{await loadNet(key,stage)}finally{self.fetch=get}
}
const cdn='https://cdn.jsdelivr.net/npm/';
async function loadNet(key,stage){
 if(net)return;
 if(key==='efficient'){
  stage('Sprawdzenie WebGL 2');
  if(typeof OffscreenCanvas==='undefined'||!new OffscreenCanvas(2,2).getContext('webgl2'))
   throw Error('Brak WebGL 2. Wybierz SSD MobileNet V2.');
  stage('MediaPipe');
  const root=cdn+'@mediapipe/tasks-vision@0.10.14';
  const {FilesetResolver,ObjectDetector}=await import(root+'/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks(root+'/wasm');
  stage('EfficientDet-Lite0');
  net=await ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.38,maxResults:24});
 }else{
  stage('TensorFlow.js');
  importScripts(cdn+'@tensorflow/tfjs@4.22.0/dist/tf.min.js');
  await tf.setBackend('cpu');await tf.ready();
  stage('COCO SSD');
  importScripts(cdn+'@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
  stage('SSD MobileNet V2');
  net=await cocoSsd.load({base:key});
 }
 engine=key;
}
async function infer(pixels,w,h){
 if(engine==='efficient'){
  const canvas=new OffscreenCanvas(w,h);
  canvas.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);
  const bitmap=canvas.transferToImageBitmap();
  try{return net.detect(bitmap).detections.map(({categories,boundingBox:b})=>({class:categories[0].categoryName,score:categories[0].score,bbox:[b.originX,b.originY,b.width,b.height]}))}
  finally{bitmap.close()}
 }
 const rgb=new Int32Array(w*h*3);
 for(let i=0,k=0;i<pixels.length;i+=4){rgb[k++]=pixels[i];rgb[k++]=pixels[i+1];rgb[k++]=pixels[i+2]}
 const tensor=tf.tensor3d(rgb,[h,w,3],'int32');
 try{return await net.detect(tensor,24,.38)}finally{tensor.dispose()}
}
self.onmessage=async({data:{pixels,w,h,key}})=>{
 const stage=stage=>postMessage({stage});
 try{
  const start=performance.now();
  await measureLoad(key,stage);
  const ready=performance.now();stage('Rozpoznawanie');
  const items=await infer(pixels,w,h);

  postMessage({items,load:Math.round(ready-start),time:Math.round(performance.now()-ready),bytes});
 }catch(e){postMessage({error:String(e.message||e).slice(0,200)})}
};
