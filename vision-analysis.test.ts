import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMask,rankSubjects} from './src/utils/visionAnalysis';
test('preserva bounds e margem; máscara vazia não vira recorte válido',()=>{
 const rgba=new Uint8ClampedArray(100*100*4),mask=new Uint8ClampedArray(100*100);
 for(let y=20;y<80;y++)for(let x=30;x<70;x++)mask[y*100+x]=255;
 const r=analyzeMask(rgba,mask,100,100);
 assert.deepEqual(r.bounds,{xmin:27,ymin:17,xmax:73,ymax:83});
 assert.equal(r.coverage,.24);assert.equal(r.recommendation,'compare');
 assert.throws(()=>analyzeMask(rgba,new Uint8ClampedArray(10000),100,100));
});
test('fundo com muitos detalhes sugere comparação sem fundo',()=>{
 const rgba=new Uint8ClampedArray(100*100*4),mask=new Uint8ClampedArray(100*100);
 for(let i=0;i<10000;i++){rgba[i*4]=i%2?255:0;rgba[i*4+3]=255;mask[i]=i%100>25&&i%100<75?255:0;}
 assert.equal(analyzeMask(rgba,mask,100,100).recommendation,'cutout');
});
test('prioriza objeto grande e confiável, sem categoria inventada',()=>{
 const items=rankSubjects([
  {label:'person',score:.8,box:{xmin:10,ymin:10,xmax:90,ymax:90}},
  {label:'bottle',score:.95,box:{xmin:0,ymin:0,xmax:10,ymax:10}},
  {label:'cat',score:.2,box:{xmin:0,ymin:0,xmax:100,ymax:100}},
 ],100,100);
 assert.equal(items.length,2);assert.equal(items[0].label,'person');
 assert.deepEqual(rankSubjects([],100,100),[]);
});
