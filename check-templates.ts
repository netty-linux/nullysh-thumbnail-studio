import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { CATEGORY_PRESETS, DEFAULT_CONFIG, ASPECT_RATIOS } from './src/data/presets';
import { buildThumbnailConfigFromInput } from './server/mcpServer';
import { renderThumbnailNode } from './server/nodeCanvasRenderer';
const destination = '../../outputs/thumbmaker';
await fs.mkdir(destination,{recursive:true});
for(const preset of CATEGORY_PRESETS.slice(0,6)) {
 const config=buildThumbnailConfigFromInput({preset:preset.id as never,format:'webp',scale:1});
 assert.equal(config.mockupPosition,preset.config.mockupPosition);
 assert.equal(config.titleFont,preset.config.titleFont);
 assert.equal(config.chromeFrame,preset.config.chromeFrame??DEFAULT_CONFIG.chromeFrame);
 for(const [key,value] of Object.entries(preset.config))assert.deepEqual(config[key as keyof typeof config],value,`Preset ignorado: ${preset.id}.${key}`);
 const result=await renderThumbnailNode(config,{format:'webp',scale:1});
 assert.equal(result.width,1280);assert.equal(result.height,720);assert.ok(result.buffer.length>10000);
 await fs.writeFile(`${destination}/${preset.id}.webp`,result.buffer);
 console.log('OK',preset.id,result.buffer.length);
}
for(const aspectRatio of Object.keys(ASPECT_RATIOS)) {
 const config={...DEFAULT_CONFIG,...CATEGORY_PRESETS[2].config,aspectRatio:aspectRatio as keyof typeof ASPECT_RATIOS};
 const result=await renderThumbnailNode(config,{format:'webp',scale:1});
 assert.equal(result.width,ASPECT_RATIOS[config.aspectRatio].width);
 assert.equal(result.height,ASPECT_RATIOS[config.aspectRatio].height);
 await fs.writeFile(`${destination}/gray-${aspectRatio.replace(':','x')}.webp`,result.buffer);
}
console.log('OK: seis templates e nove proporções renderizados.');
