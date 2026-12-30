import * as THREE from 'three';

function setupTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  return tex;
}

export function createConcreteTexture(baseHex = '#525860', repeat = 8, grid = true): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle speckle noise
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = 0.03 + Math.random() * 0.05;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  }
  return setupTex(c, repeat, repeat, true);
}

export function createCheckerTileTexture(colorA = '#d6d2c9', colorB = '#232830', repeat = 10): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);
  ctx.fillStyle = colorB;
  ctx.fillRect(half, 0, half, half);
  ctx.fillRect(0, half, half, half);

  // Grout lines
  ctx.strokeStyle = 'rgba(0,0,0,0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  // Subtle scuff variation
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 4, 4);
  }
  return setupTex(c, repeat, repeat, true);
}

export function createBloodSplatTexture(variant = 0): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const seedOffset = variant * 17.3;
  const rand = (n: number) => {
    const x = Math.sin(seedOffset + n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  // Outer darker dried crimson edge
  const mainGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 88);
  mainGrad.addColorStop(0, 'rgba(92, 6, 8, 0.96)');
  mainGrad.addColorStop(0.55, 'rgba(130, 12, 14, 0.92)');
  mainGrad.addColorStop(0.88, 'rgba(72, 4, 6, 0.65)');
  mainGrad.addColorStop(1, 'rgba(40, 2, 2, 0)');

  ctx.fillStyle = mainGrad;
  ctx.beginPath();
  const lobes = 12;
  for (let i = 0; i <= lobes * 2; i++) {
    const ang = (i / (lobes * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? 44 + rand(i) * 42 : 28 + rand(i + 40) * 24;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Directional arterial satellite droplets
  for (let i = 0; i < 24; i++) {
    const ang = rand(i + 100) * Math.PI * 2;
    const dist = 42 + rand(i + 150) * 74;
    const rx = 3 + rand(i + 200) * 11;
    const ry = 2 + rand(i + 250) * 6;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
    ctx.rotate(ang);
    ctx.fillStyle = rand(i + 300) > 0.3 ? 'rgba(115, 8, 10, 0.88)' : 'rgba(155, 16, 18, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Wet specular highlight center
  ctx.fillStyle = 'rgba(195, 24, 24, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy - 8, 18, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBloodPoolTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
  grad.addColorStop(0, 'rgba(68, 3, 5, 0.98)');
  grad.addColorStop(0.58, 'rgba(108, 6, 8, 0.95)');
  grad.addColorStop(0.84, 'rgba(58, 2, 4, 0.85)');
  grad.addColorStop(1, 'rgba(30, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 82 + Math.sin(a * 5) * 14 + Math.cos(a * 3) * 10;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle dark wet sheen ring
  ctx.strokeStyle = 'rgba(180, 30, 30, 0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 6, 52, 0.4, 2.2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTargetTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e5dfd1';
  ctx.fillRect(0, 0, 256, 384);

  // Silhouette
  ctx.fillStyle = '#1b1d22';
  ctx.beginPath();
  ctx.arc(128, 72, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(64, 128);
  ctx.lineTo(192, 128);
  ctx.lineTo(212, 360);
  ctx.lineTo(44, 360);
  ctx.closePath();
  ctx.fill();

  // Scoring rings
  ctx.strokeStyle = '#e85d04';
  ctx.lineWidth = 4;
  ctx.strokeRect(94, 150, 68, 108);
  ctx.beginPath();
  ctx.arc(128, 198, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 72, 15, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(text: string, bg = '#161a22', fg = '#f1f3f5', accent = '#e85d04'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 114, 512, 14);
  ctx.fillStyle = fg;
  ctx.font = '700 54px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
