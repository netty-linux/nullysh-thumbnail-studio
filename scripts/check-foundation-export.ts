import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DEFAULT_CONFIG,ASPECT_RATIOS} from '../src/data/presets';
import {renderThumbnailNode} from '../server/nodeCanvasRenderer';
const output=process.env.CS_TEST_OUTPUT_DIR??'work/test-exports';
await fs.mkdir(output,{recursive:true});
for(const ratio of ['16:9','4:3','1:1'] as const){
 const result=await renderThumbnailNode({...DEFAULT_CONFIG,aspectRatio:ratio,title:'ÓRBITA\nCRIATIVA',subtitle:'Exportação real de teste',character:'gray-seller',background:'nebula-purple'},{format:'png',scale:2});
 assert.equal(result.buffer.readUInt32BE(16),ASPECT_RATIOS[ratio].width*2);
 assert.equal(result.buffer.readUInt32BE(20),ASPECT_RATIOS[ratio].height*2);
 await fs.writeFile(`${output}/${ratio.replace(':','x')}.png`,result.buffer);
 console.log('PNG válido',ratio,result.width,result.height);
}
