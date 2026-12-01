import fs from 'node:fs/promises';
import {DEFAULT_CONFIG} from '../src/data/presets';
const asset=await fs.readFile('public/assets/gray-seller.png');
await fs.mkdir('work/qa-fixtures',{recursive:true});
await fs.writeFile('work/qa-fixtures/importacao.nullysh.json',JSON.stringify({schemaVersion:1,application:'nullysh-creative-studio',name:'QA — Imagem persistente',config:{...DEFAULT_CONFIG,title:'IMAGEM\nPERSISTENTE',mockupDataUrl:'data:image/png;base64,'+asset.toString('base64')}}));
