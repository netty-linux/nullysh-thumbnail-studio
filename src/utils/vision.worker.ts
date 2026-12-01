import * as ort from 'onnxruntime-web/wasm';
import { analyzeMask, rankSubjects, type DetectedSubject } from './visionAnalysis';

ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths={mjs:'/onnx/ort-wasm-simd-threaded.mjs',wasm:'/onnx/ort-wasm-simd-threaded.wasm'};
let session:Promise<ort.InferenceSession>|undefined;
const progress=(message:string)=>self.postMessage({type:'progress',message});
function normalizedInput(pixels:Uint8ClampedArray,width:number,height:number,mean:number[],std:number[],portrait=false){
  const source=new OffscreenCanvas(width,height),sc=source.getContext('2d')!;
  sc.putImageData(new ImageData(new Uint8ClampedArray(pixels),width,height),0,0);
  const scale=Math.min(portrait?512/Math.min(width,height):384/Math.min(width,height),768/Math.max(width,height));
  const w=Math.max(32,Math.round(width*scale/32)*32),h=Math.max(32,Math.round(height*scale/32)*32);
  const small=new OffscreenCanvas(w,h),ctx=small.getContext('2d')!;
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);
  const rgba=ctx.getImageData(0,0,w,h).data,input=new Float32Array(3*w*h);
  for(let i=0;i<w*h;i++)for(let ch=0;ch<3;ch++)input[ch*w*h+i]=(rgba[i*4+ch]/255-mean[ch])/std[ch];
  return {tensor:new ort.Tensor('float32',input,[1,3,h,w]),width:w,height:h};
}
async function objects(pixels:Uint8ClampedArray,width:number,height:number):Promise<DetectedSubject[]> {
  progress('Preparando detector de objetos…');
  const detector=await ort.InferenceSession.create('/models/yolos-tiny/onnx/model_quantized.onnx',{executionProviders:['wasm']});
  try{
    progress('Identificando objetos e assunto principal…');
    const input=normalizedInput(pixels,width,height,[.485,.456,.406],[.229,.224,.225]);
    const output=await detector.run({pixel_values:input.tensor});
    const logits=output.logits.data as Float32Array,boxes=output.pred_boxes.data as Float32Array;
    const labels=await (await fetch('/models/yolos-tiny/config.json')).json();
    const classes=output.logits.dims[2],queries=output.logits.dims[1],detected:DetectedSubject[]=[];
    for(let q=0;q<queries;q++){
      let max=-Infinity;for(let k=0;k<classes;k++)max=Math.max(max,logits[q*classes+k]);
      let sum=0,best=0;for(let k=0;k<classes;k++){sum+=Math.exp(logits[q*classes+k]-max);if(logits[q*classes+k]>logits[q*classes+best])best=k;}
      const score=Math.exp(logits[q*classes+best]-max)/sum;
      if(best===classes-1||score<.35)continue;
      const [cx,cy,bw,bh]=boxes.slice(q*4,q*4+4);
      detected.push({label:labels.id2label[String(best)]??'objeto',score,box:{xmin:Math.max(0,(cx-bw/2)*width),ymin:Math.max(0,(cy-bh/2)*height),xmax:Math.min(width,(cx+bw/2)*width),ymax:Math.min(height,(cy+bh/2)*height)}});
    }
    return rankSubjects(detected,width,height);
  }finally{await detector.release();}
}
self.onmessage=async (event:MessageEvent<{source:string; detectObjects:boolean; mode:'object'|'portrait'}>)=>{
 try{
  progress('Preparando imagem no seu navegador…');
  const response=await fetch(event.data.source);
  if(!response.ok)throw Error('Não foi possível abrir a imagem.');
  const bitmap=await createImageBitmap(await response.blob());
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
  const canvas=new OffscreenCanvas(width,height);const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(bitmap,0,0,width,height);bitmap.close();
  const original=ctx.getImageData(0,0,width,height);
  progress('Separando o assunto principal do fundo…');
  const alpha=new Uint8ClampedArray(width*height);
  if(event.data.mode==='portrait'){
    progress('Recortando retrato e detalhes do cabelo…');
    const segmenter=await ort.InferenceSession.create('/models/modnet/onnx/model.onnx',{executionProviders:['wasm']});
    try{
      const input=normalizedInput(original.data,width,height,[.5,.5,.5],[.5,.5,.5],true);
      const outputs=await segmenter.run({input:input.tensor});
      const values=outputs.output.data as Float32Array;
      const small=new OffscreenCanvas(input.width,input.height),sc=small.getContext('2d')!;
      const mask=sc.createImageData(input.width,input.height);
      for(let i=0;i<values.length;i++){const a=Math.round(Math.max(0,Math.min(1,values[i]))*255);mask.data.set([a,a,a,255],i*4);}
      sc.putImageData(mask,0,0);
      const full=new OffscreenCanvas(width,height),fc=full.getContext('2d')!;fc.drawImage(small,0,0,width,height);
      const resized=fc.getImageData(0,0,width,height).data;
      for(let i=0;i<alpha.length;i++)alpha[i]=Math.round(original.data[i*4+3]*resized[i*4]/255);
    }finally{await segmenter.release();}
  }else{
  const small=new OffscreenCanvas(320,320);const c=small.getContext('2d',{willReadFrequently:true})!;
  c.fillStyle='white';c.fillRect(0,0,320,320);c.drawImage(canvas,0,0,320,320);
  const rgba=c.getImageData(0,0,320,320).data;
  let max=1;for(let i=0;i<rgba.length;i++)if(i%4!==3)max=Math.max(max,rgba[i]);
  const input=new Float32Array(3*320*320);const mean=[.485,.456,.406],std=[.229,.224,.225];
  for(let i=0;i<320*320;i++)for(let ch=0;ch<3;ch++)input[ch*320*320+i]=(rgba[i*4+ch]/max-mean[ch])/std[ch];
  session??=ort.InferenceSession.create('/models/u2netp.onnx',{executionProviders:['wasm']});
  const model=await session;
  const output=await model.run({[model.inputNames[0]]:new ort.Tensor('float32',input,[1,3,320,320])});
  const matte=output[model.outputNames[0]].data as Float32Array;
  let lo=Infinity,hi=-Infinity;for(let i=0;i<320*320;i++){lo=Math.min(lo,matte[i]);hi=Math.max(hi,matte[i]);}
  if(hi-lo<1e-6)throw Error('O modelo não encontrou uma separação confiável. Mantenha o original ou tente outra imagem.');
  const mask=c.createImageData(320,320);
  for(let i=0;i<320*320;i++){const v=Math.round((matte[i]-lo)/(hi-lo)*255);mask.data[i*4]=v;mask.data[i*4+1]=v;mask.data[i*4+2]=v;mask.data[i*4+3]=255;}
  c.putImageData(mask,0,0);
  const maskCanvas=new OffscreenCanvas(width,height),mc=maskCanvas.getContext('2d',{willReadFrequently:true})!;
  mc.drawImage(small,0,0,width,height);
  const resized=mc.getImageData(0,0,width,height).data;
  for(let i=0;i<alpha.length;i++)alpha[i]=Math.round(original.data[i*4+3]*resized[i*4]/255);
  await model.release();session=undefined;
  }
  const analysis=analyzeMask(original.data,alpha,width,height);
  let subjects:DetectedSubject[]=[],warning:string|undefined;
  if(event.data.detectObjects){
    try{subjects=await objects(original.data,width,height);}catch{warning='O detector de categorias não ficou disponível. A área principal foi encontrada pela máscara; nenhuma categoria foi inventada.';}
  }
  for(let i=0;i<alpha.length;i++)original.data[i*4+3]=alpha[i];
  ctx.putImageData(original,0,0);
  const cutout=await canvas.convertToBlob({type:'image/png'});
  self.postMessage({type:'result',result:{...analysis,cutout,width,height,subjects,warning}});
 }catch(error){session=undefined;self.postMessage({type:'error',message:error instanceof Error?error.message:'Falha ao processar a imagem.'});}
};
