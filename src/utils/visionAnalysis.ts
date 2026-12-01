export interface SubjectBox { xmin: number; ymin: number; xmax: number; ymax: number }
export interface DetectedSubject { label: string; score: number; box: SubjectBox }
export interface VisionResult {
  cutout: Blob; width: number; height: number; bounds: SubjectBox;
  subjects: DetectedSubject[]; coverage: number; clutter: number;
  recommendation: 'cutout' | 'compare'; warning?: string;
}

// These are visual heuristics, not an aesthetic quality model or a certainty score.
export function analyzeMask(pixels: Uint8ClampedArray, alpha: Uint8ClampedArray, width: number, height: number) {
  let xmin=width,ymin=height,xmax=-1,ymax=-1,foreground=0,background=0,edges=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(alpha[i]>80){foreground++;xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}
    else if(x>0&&y>0){
      background++;
      const k=i*4;
      const delta=Math.abs(pixels[k]-pixels[k-4])+Math.abs(pixels[k+1]-pixels[k-3])+Math.abs(pixels[k+2]-pixels[k-2]);
      if(delta>70)edges++;
    }
  }
  const coverage=foreground/(width*height),clutter=edges/Math.max(1,background);
  if(xmax<0||coverage<.005)throw Error('Não foi possível separar um assunto. Tente outra imagem ou mantenha o original.');
  const pad=Math.ceil(Math.min(width,height)*.025);
  const bounds={xmin:Math.max(0,xmin-pad),ymin:Math.max(0,ymin-pad),xmax:Math.min(width,xmax+pad+1),ymax:Math.min(height,ymax+pad+1)};
  const recommendation:VisionResult['recommendation']=coverage>.04&&coverage<.9&&clutter>.035?'cutout':'compare';
  return {bounds,coverage,clutter,recommendation};
}

export function rankSubjects(subjects: DetectedSubject[], width:number,height:number) {
  return subjects.filter(s=>s.score>=.35).sort((a,b)=>{
    const score=(s:DetectedSubject)=>{
      const area=Math.max(0,s.box.xmax-s.box.xmin)*Math.max(0,s.box.ymax-s.box.ymin)/(width*height);
      const cx=(s.box.xmax+s.box.xmin)/2/width,cy=(s.box.ymax+s.box.ymin)/2/height;
      return s.score*Math.sqrt(area)*(1-.25*Math.hypot(cx-.5,cy-.5));
    };
    return score(b)-score(a);
  }).slice(0,8);
}
