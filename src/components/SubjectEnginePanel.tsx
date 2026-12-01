import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/StudioPrimitives';
import type { ThumbnailConfig } from '../types/thumbnail';
import type { SubjectBox, VisionResult } from '../utils/visionAnalysis';
import { GRAY_SELLER_IMAGE } from '../utils/templateStyles';
import { generatePreviewSnapshot } from '../utils/canvasRenderer';

const asDataUrl=(blob:Blob)=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result as string);r.onerror=reject;r.readAsDataURL(blob);});
const names:Record<string,string>={person:'Pessoa',cat:'Gato',dog:'Cachorro',laptop:'Notebook',book:'Livro','cell phone':'Celular',clock:'Relógio',chair:'Cadeira',bottle:'Garrafa'};

export function SubjectEnginePanel({config,onChange}:{config:ThumbnailConfig;onChange:(patch:Partial<ThumbnailConfig>)=>void}) {
  const source=config.mockupOriginalDataUrl || (config.character==='gray-seller'?GRAY_SELLER_IMAGE:config.mockupDataUrl);
  const [result,setResult]=useState<VisionResult|null>(null);
  const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
  const [detect,setDetect]=useState(true),[selected,setSelected]=useState(-1);
  const [mode,setMode]=useState<'object'|'portrait'>('object');
  const [before,setBefore]=useState(''),[after,setAfter]=useState(''),[cutout,setCutout]=useState('');
  const [original,setOriginal]=useState('');
  const worker=useRef<Worker|null>(null),epoch=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  function stop(){worker.current?.terminate();worker.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;}
  useEffect(()=>{epoch.current++;stop();setBusy(false);setResult(null);setCutout('');setBefore('');setAfter('');setError('');setOriginal('');return stop;},[source]);

  async function analyze(){
    if(!source||busy)return;
    stop();const generation=++epoch.current;
    setBusy(true);setError('');setResult(null);setBefore('');setAfter('');setCutout('');setStatus('Preparando motor de visão…');
    try{
      const response=await fetch(source);if(!response.ok)throw Error('Imagem indisponível.');
      const data=await asDataUrl(await response.blob());
      if(epoch.current!==generation)return;
      setOriginal(data);
      const w=new Worker(new URL('../utils/vision.worker.ts',import.meta.url),{type:'module'});worker.current=w;
      timer.current=setTimeout(()=>{if(epoch.current!==generation)return;stop();setBusy(false);setError('O processamento demorou demais. Tente sem o detector de categorias ou use uma imagem menor.');},240000);
      w.onerror=()=>{if(epoch.current!==generation)return;stop();setBusy(false);setError('O motor não iniciou neste navegador. Atualize a página ou tente um navegador recente.');};
      w.onmessage=(event)=>{
        if(epoch.current!==generation)return;
        if(event.data.type==='progress')setStatus(event.data.message);
        else if(event.data.type==='error'){setError(event.data.message);setBusy(false);stop();}
        else if(event.data.type==='result'){setResult(event.data.result);setSelected(-1);setBusy(false);setStatus('Análise concluída. Compare antes de aplicar.');stop();}
      };
      w.postMessage({source:data,detectObjects:detect,mode});
    }catch{if(epoch.current===generation){setBusy(false);setError('Não foi possível abrir a imagem. O original foi preservado.');}}
  }

  useEffect(()=>{
    if(!result||!original)return;
    let active=true;
    (async()=>{
      const bitmap=await createImageBitmap(result.cutout);
      const bounds:SubjectBox=selected>=0?result.subjects[selected].box:result.bounds;
      const pad=selected>=0?Math.ceil(Math.min(result.width,result.height)*.04):0;
      const x=Math.max(0,Math.floor(bounds.xmin-pad)),y=Math.max(0,Math.floor(bounds.ymin-pad));
      const width=Math.max(1,Math.min(result.width,Math.ceil(bounds.xmax+pad))-x),height=Math.max(1,Math.min(result.height,Math.ceil(bounds.ymax+pad))-y);
      const c=document.createElement('canvas');c.width=width;c.height=height;
      c.getContext('2d')!.drawImage(bitmap,x,y,width,height,0,0,width,height);bitmap.close();
      const cropped=c.toDataURL('image/png');
      const common={...config,character:'none' as const,mockupRotation:0};
      const [a,b]=await Promise.all([
        generatePreviewSnapshot({...common,mockupDataUrl:original}),
        generatePreviewSnapshot({...common,mockupDataUrl:cropped}),
      ]);
      if(active){setCutout(cropped);setBefore(a);setAfter(b);}
    })().catch(()=>{if(active)setError('A análise terminou, mas a comparação não pôde ser renderizada. O original foi preservado.');});
    return()=>{active=false;};
  },[result,selected,original,config]);

  return <section className="space-y-3 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3" aria-label="Motor de composição inteligente">
    <div><h3 className="text-xs font-semibold text-[var(--text-primary)]">Motor de composição</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">Detecte o assunto, remova o fundo e compare dentro da thumbnail. A imagem fica no seu navegador. O recorte usa até 1600 px no lado maior.</p></div>
    <label className="block text-[11px] text-[var(--text-secondary)]">Modo de recorte
      <select aria-label="Modo de recorte" disabled={busy} value={mode} onChange={e=>setMode(e.target.value as 'object'|'portrait')} className="mt-1 w-full rounded bg-[var(--bg-panel)] p-2 text-[var(--text-primary)]">
        <option value="object">Objetos e ilustrações · rápido</option>
        <option value="portrait">Pessoas e retratos · cabelo detalhado</option>
      </select>
    </label>
    <label className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
      <input type="checkbox" checked={detect} disabled={busy} onChange={e=>setDetect(e.target.checked)}/>
      Identificar objetos também (carrega o detector no primeiro uso)
    </label>
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" size="sm" disabled={!source||busy} onClick={analyze}>Analisar e remover fundo</Button>
      {busy&&<Button size="sm" onClick={()=>{epoch.current++;stop();setBusy(false);setStatus('Cancelado. Original preservado.');}}>Cancelar análise</Button>}
    </div>
    {!source&&<p className="text-[11px] text-[var(--text-muted)]">Envie uma imagem ou escolha o Gray Seller para começar.</p>}
    {status&&<p role="status" className="text-[11px] text-[var(--text-secondary)]">{status}</p>}
    {error&&<p role="alert" className="text-[11px] text-rose-300">{error}</p>}
    {result&&<>
      <p className="text-[11px] text-[var(--text-secondary)]">{result.recommendation==='cutout'?'Sugestão: o recorte pode reduzir as distrações do fundo.':'Compare as duas opções: o fundo pode fazer parte da identidade da imagem.'} Estimativa visual, não uma garantia de qualidade.</p>
      {result.warning&&<p className="text-[11px] text-amber-200">{result.warning}</p>}
      <label className="block text-[11px] text-[var(--text-secondary)]">Assunto em foco
        <select aria-label="Assunto em foco" className="mt-1 w-full rounded bg-[var(--bg-panel)] p-2 text-[var(--text-primary)]" value={selected} onChange={e=>setSelected(Number(e.target.value))}>
          <option value={-1}>Área principal da máscara</option>
          {result.subjects.map((s,i)=><option key={i} value={i}>{names[s.label]??s.label} · {Math.round(s.score*100)}% confiança</option>)}
        </select>
      </label>
      {result.subjects.length===0&&<p className="text-[11px] text-[var(--text-muted)]">Sem categoria reconhecida com confiança. Ilustrações e personagens anime podem não corresponder às categorias do detector.</p>}
      {before&&after&&<div className="grid grid-cols-2 gap-2">
        <figure><img src={before} alt="Thumbnail com fundo original" className="w-full rounded border border-[var(--border-strong)]"/><figcaption className="mt-1 text-[11px] text-[var(--text-muted)]">Original no layout</figcaption></figure>
        <figure><img src={after} alt="Thumbnail com assunto recortado" className="w-full rounded border border-[var(--accent-border)]"/><figcaption className="mt-1 text-[11px] text-[var(--text-muted)]">Sem fundo no layout</figcaption></figure>
      </div>}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" size="sm" disabled={!cutout} onClick={()=>onChange({character:'none',mockupDataUrl:cutout,mockupOriginalDataUrl:original,mockupRotation:0})}>Aplicar sem fundo</Button>
        <Button size="sm" disabled={!original} onClick={()=>onChange({character:'none',mockupDataUrl:original,mockupOriginalDataUrl:original})}>Manter original</Button>
      </div>
      <Button size="sm" disabled={!cutout} onClick={()=>onChange({character:'none',mockupDataUrl:cutout,mockupOriginalDataUrl:original,mockupPosition:config.mockupPosition==='center'?'right':config.mockupPosition,mockupScale:1.15,mockupRotation:0,composition:'classic',auraColor:'purple',auraIntensity:.65})}>Aplicar recorte e ajustar composição</Button>
      <p className="text-[11px] text-[var(--text-muted)]">Confira cabelo, dedos, acessórios e textos. O recorte automático pode precisar de outra imagem.</p>
    </>}
    {config.mockupOriginalDataUrl&&<Button size="sm" onClick={()=>onChange({character:'none',mockupDataUrl:config.mockupOriginalDataUrl,mockupOriginalDataUrl:null})}>Restaurar imagem original</Button>}
  </section>;
}
