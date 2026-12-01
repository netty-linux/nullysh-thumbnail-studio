import type { ThumbnailConfig } from '../types/thumbnail';

export const GRAY_SELLER_IMAGE = '/assets/gray-seller.png';

export function titleFont(size: number, style: ThumbnailConfig['titleFont']) {
  return style === 'italic' ? `italic 800 ${size}px "Plus Jakarta Sans", sans-serif`
    : style === 'grotesk' ? `800 ${size}px "Plus Jakarta Sans", sans-serif`
    : `700 ${size}px "Fredoka", sans-serif`;
}

// Geometric backgrounds stay sharp at every export resolution; no remote assets.
export function drawTemplateBackground(ctx: CanvasRenderingContext2D, w: number, h: number, config: ThumbnailConfig) {
  if (!['nebula-purple', 'cyber-grid', 'silver-studio'].includes(config.background)) return;
  const silver = config.background === 'silver-studio';
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, silver ? '#ece8f4' : '#08030f');
  grad.addColorStop(.55, silver ? '#b3accc' : '#21103c');
  grad.addColorStop(1, silver ? '#fcfaff' : '#06040c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const side = config.mockupPosition === 'left' ? .25 : .76;
  const glow = ctx.createRadialGradient(w * side, h * .48, 0, w * side, h * .48, w * .65);
  glow.addColorStop(0, silver ? '#ffffffbb' : '#a500ff88');
  glow.addColorStop(1, '#8d00ff00');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  ctx.save();
  if (config.background === 'cyber-grid') {
    ctx.strokeStyle = '#b45eff44'; ctx.lineWidth = Math.max(1, w / 1280);
    for(let i = -12; i <= 12; i++) {
      ctx.beginPath(); ctx.moveTo(w * .5 + i * w * .045, h * .5);
      ctx.lineTo(w * .5 + i * w * .18, h); ctx.stroke();
    }
    for(let i = 0; i < 9; i++) {
      const y = h * (.5 + Math.pow(i / 8, 1.7) * .5);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  } else {
    ctx.translate(w * side, h * .48); ctx.rotate(-.28);
    ctx.strokeStyle = silver ? '#ffffffbb' : '#d84bff';
    ctx.lineWidth = w * .004; ctx.shadowColor = '#c100ff'; ctx.shadowBlur = w * .02;
    ctx.beginPath(); ctx.ellipse(0, 0, w * .28, h * .36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = .4;
    ctx.beginPath(); ctx.ellipse(0, 0, w * .31, h * .39, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
