import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const runtime='node_modules/onnxruntime-web/dist/';
await mkdir('public/onnx',{recursive:true});
for(const suffix of ['.mjs','.wasm'])await copyFile(runtime+'ort-wasm-simd-threaded'+suffix,'public/onnx/ort-wasm-simd-threaded'+suffix);
await mkdir('public/models',{recursive:true});
const file='public/models/u2netp.onnx';
const hash='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8';
let bytes;try{bytes=await readFile(file);}catch{}
if(!bytes||createHash('sha256').update(bytes).digest('hex')!==hash){
 const r=await fetch('https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx');
 if(!r.ok)throw Error('Falha ao baixar U2NETP: '+r.status);
 bytes=Buffer.from(await r.arrayBuffer());
 if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Modelo com checksum diferente');
 await writeFile(file,bytes);
}
console.log('Motor de visão preparado; U2NETP validado por SHA-256.');
const revision='4c9a10a995f309a4183e74e0f5e9963418e7462d';
await mkdir('public/models/yolos-tiny/onnx',{recursive:true});
for(const name of ['config.json','preprocessor_config.json','onnx/model_quantized.onnx']){
 const target='public/models/yolos-tiny/'+name;
 let current;try{current=await readFile(target);}catch{}
 const expected=name.endsWith('.onnx')?'82b5c1de8aaaffd763c67d67b09b742a1c53628acfee3077af3fa59233e86b6b':null;
 if(!current||(expected&&createHash('sha256').update(current).digest('hex')!==expected)){
   const r=await fetch(`https://huggingface.co/Xenova/yolos-tiny/resolve/${revision}/${name}`);
   if(!r.ok)throw Error('Falha ao preparar detector: '+r.status);
   const data=Buffer.from(await r.arrayBuffer());
   if(expected&&createHash('sha256').update(data).digest('hex')!==expected)throw Error('Detector com checksum diferente');
   await writeFile(target,data);
 }
}
console.log('YOLOS-tiny preparado para inferência local.');
await mkdir('public/models/modnet/onnx',{recursive:true});
for(const name of ['config.json','preprocessor_config.json','onnx/model.onnx']){
 const target='public/models/modnet/'+name;
 let current;try{current=await readFile(target);}catch{}
 const expected=name.endsWith('.onnx')?'07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9':null;
 if(!current||(expected&&createHash('sha256').update(current).digest('hex')!==expected)){
   const r=await fetch(`https://huggingface.co/Xenova/modnet/resolve/fa2fa546052fba4c08921230a26cc69a333fca12/${name}`);
   if(!r.ok)throw Error('Falha ao preparar recorte de retratos: '+r.status);
   const data=Buffer.from(await r.arrayBuffer());
   if(expected&&createHash('sha256').update(data).digest('hex')!==expected)throw Error('MODNet com checksum diferente');
   await writeFile(target,data);
 }
}
console.log('MODNet preparado para retratos.');
