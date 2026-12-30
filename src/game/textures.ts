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
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 80;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const bright = Math.random() > 0.5;
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = 0.03 + Math.random() * 0.06;
    ctx.fillStyle = Math.random() > 0.45 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }

  if (grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(size / 2 + 2, 0);
    ctx.lineTo(size / 2 + 2, size);
    ctx.moveTo(0, size / 2 + 2);
    ctx.lineTo(size, size / 2 + 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 34;
      cy += (Math.random() - 0.5) * 34;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  return setupTex(c, repeat, repeat, true);
}

export function createBaseplateGridTexture(): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2c3440';
  ctx.fillRect(0, 0, size, size);

  // Subtle stone noise
  for (let i = 0; i < 9000; i++) {
    const a = 0.02 + Math.random() * 0.04;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Alternating warm concrete border bands like a studio test slab
  ctx.fillStyle = '#9aa0a6';
  ctx.fillRect(0, 0, size, 40);
  ctx.fillRect(0, size - 40, size, 40);
  ctx.fillRect(0, 0, 40, size);
  ctx.fillRect(size - 40, 0, 40, size);
  ctx.fillRect(size / 2 - 18, 0, 36, size);
  ctx.fillRect(0, size / 2 - 18, size, 36);

  // Tile grid
  const step = 64;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Concentric painted distance target rings
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 6;
  for (const r of [110, 210, 320, 430]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,93,4,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 42, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGrassTexture(repeat = 16): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4c8036';
  ctx.fillRect(0, 0, size, size);

  // Sunlit dappled patches
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 36 + Math.random() * 80;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const bright = Math.random() > 0.45;
    g.addColorStop(0, bright ? 'rgba(130,192,68,0.22)' : 'rgba(32,68,26,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense painted grass strokes
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const pick = Math.random();
    ctx.fillStyle =
      pick > 0.72
        ? 'rgba(148, 206, 78, 0.5)'
        : pick > 0.35
          ? 'rgba(72, 130, 44, 0.5)'
          : 'rgba(42, 82, 28, 0.48)';
    ctx.fillRect(x, y, 2, 5 + Math.random() * 5);
  }

  // Tiny wildflower specks
  const flowers = ['#f8fafc', '#facc15', '#f87171', '#a78bfa'];
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = flowers[i % flowers.length];
    ctx.fillRect(Math.random() * size, Math.random() * size, 3.5, 3.5);
  }

  return setupTex(c, repeat, repeat, true);
}

export function createHazardStripeTexture(repeatX = 6, repeatY = 1): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ea6014';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#181c22';
  for (let x = -size; x < size * 2; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 32 - size, size);
    ctx.lineTo(x - size, size);
    ctx.closePath();
    ctx.fill();
  }
  return setupTex(c, repeatX, repeatY, true);
}

export function createCalibrationWallTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cfd4da';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(24,28,34,0.22)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= size; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Outer hazard border
  ctx.strokeStyle = '#181c22';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, size - 26, size - 26);
  ctx.strokeStyle = '#ea6014';
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 28]);
  ctx.strokeRect(13, 13, size - 26, size - 26);
  ctx.setLineDash([]);

  // Center calibration crosshair square
  ctx.strokeStyle = '#1f242c';
  ctx.lineWidth = 6;
  ctx.strokeRect(148, 148, 216, 216);
  ctx.fillStyle = '#1f242c';
  ctx.fillRect(224, 224, 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSandTexture(repeat = 14): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d3b282';
  ctx.fillRect(0, 0, size, size);

  // Wind-swept dune ripples
  for (let y = 0; y < size; y += 16) {
    const g = ctx.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, 'rgba(255,244,218,0.16)');
    g.addColorStop(0.5, 'rgba(130,90,46,0.14)');
    g.addColorStop(1, 'rgba(255,244,218,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, size, 16);
  }

  for (let i = 0; i < 6500; i++) {
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,248,225,0.12)' : 'rgba(120,82,42,0.14)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2.5, 2.5);
  }

  return setupTex(c, repeat, repeat, true);
}

export function createAdobeTexture(baseHex = '#caa578', repeat = 2): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(255,245,220,0.09)' : 'rgba(90,62,32,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const grime = ctx.createLinearGradient(0, size * 0.72, 0, size);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(72,48,24,0.32)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);
  return setupTex(c, repeat, repeat, true);
}

export function createBumpNoiseTexture(repeat = 8): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5000; i++) {
    const v = 96 + Math.floor(Math.random() * 64);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();
  return setupTex(c, repeat, repeat, false);
}

export function createCheckerTileTexture(colorA = '#dedad0', colorB = '#1d222b', repeat = 12): THREE.CanvasTexture {
  const size = 512;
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

  for (let i = 0; i < 24; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.lineWidth = 2 + Math.random() * 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90, x + (Math.random() - 0.5) * 140, y + (Math.random() - 0.5) * 140);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, size);
  ctx.moveTo(0, half);
  ctx.lineTo(size, half);
  ctx.stroke();

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 6, 3);
  }
  return setupTex(c, repeat, repeat, true);
}

export function createCorrugatedMetalTexture(baseHex = '#8f3028', repeatX = 3, repeatY = 1): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const ribs = 16;
  const ribW = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.36)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, ribW, size);
  }

  const grime = ctx.createLinearGradient(0, size * 0.65, 0, size);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  return setupTex(c, repeatX, repeatY, true);
}

export function createSubwayTileTexture(baseHex = '#6c737c', repeatX = 8, repeatY = 3): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let cl = -1; cl <= cols; cl++) {
      const shade = (Math.random() - 0.5) * 18;
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
      ctx.fillRect(cl * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, r * rh, size, 2);
  }
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let cl = -1; cl <= cols; cl++) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(cl * cw + off, r * rh, 2, rh);
    }
  }
  return setupTex(c, repeatX, repeatY, true);
}

export function createWoodPlankTexture(baseHex = '#7c5233', repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, y, size, ph);
    for (let g = 0; g < 14; g++) {
      ctx.strokeStyle = `rgba(35,18,6,${0.12 + Math.random() * 0.14})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const gy = y + Math.random() * ph;
      ctx.moveTo(0, gy);
      ctx.lineTo(size, gy + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, y, size, 2.5);
  }
  return setupTex(c, repeatX, repeatY, true);
}

export function createCityWindowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1d28';
  ctx.fillRect(0, 0, w, h);

  for (let y = 10; y < h - 10; y += 16) {
    for (let x = 8; x < w - 8; x += 14) {
      const lit = Math.random();
      if (lit > 0.72) {
        ctx.fillStyle = lit > 0.9 ? '#ffe8b5' : lit > 0.8 ? '#f5b041' : '#8cb8d9';
        ctx.fillRect(x, y, 7, 9);
      } else {
        ctx.fillStyle = '#252938';
        ctx.fillRect(x, y, 7, 9);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGodRayTexture(colorRgb = '255, 210, 130'): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const gradY = ctx.createLinearGradient(0, 0, 0, h);
  gradY.addColorStop(0, `rgba(${colorRgb}, 0.42)`);
  gradY.addColorStop(0.55, `rgba(${colorRgb}, 0.14)`);
  gradY.addColorStop(1, `rgba(${colorRgb}, 0)`);
  ctx.fillStyle = gradY;
  ctx.fillRect(0, 0, w, h);

  const mask = ctx.createLinearGradient(0, 0, w, 0);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.25, 'rgba(0,0,0,0)');
  mask.addColorStop(0.75, 'rgba(0,0,0,0)');
  mask.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture(topHex: string, midHex: string, horizonHex: string, sunColor?: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(0.62, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (sunColor) {
    const sg = ctx.createRadialGradient(w * 0.52, h * 0.54, 4, w * 0.52, h * 0.54, 96);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.18, sunColor);
    sg.addColorStop(0.55, 'rgba(255,170,90,0.22)');
    sg.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = 'rgba(255,245,230,0.16)';
  for (let i = 0; i < 14; i++) {
    const cx = Math.random() * w;
    const cy = h * (0.18 + Math.random() * 0.25);
    ctx.fillRect(cx, cy, 42 + Math.random() * 82, 4 + Math.random() * 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDistanceFloorTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(241, 243, 245, 0.85)';
  ctx.fillRect(0, 88, 512, 12);
  ctx.font = '700 66px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 46);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  const mainGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 88);
  mainGrad.addColorStop(0, 'rgba(84, 4, 6, 0.98)');
  mainGrad.addColorStop(0.55, 'rgba(134, 10, 12, 0.95)');
  mainGrad.addColorStop(0.88, 'rgba(68, 3, 5, 0.72)');
  mainGrad.addColorStop(1, 'rgba(40, 2, 2, 0)');

  ctx.fillStyle = mainGrad;
  ctx.beginPath();
  const lobes = 14;
  for (let i = 0; i <= lobes * 2; i++) {
    const ang = (i / (lobes * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? 46 + rand(i) * 48 : 26 + rand(i + 40) * 24;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 34; i++) {
    const ang = rand(i + 100) * Math.PI * 2;
    const dist = 42 + rand(i + 150) * 78;
    const rx = 2.5 + rand(i + 200) * 12;
    const ry = 2 + rand(i + 250) * 5;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
    ctx.rotate(ang);
    ctx.fillStyle = rand(i + 300) > 0.3 ? 'rgba(110, 6, 8, 0.92)' : 'rgba(165, 14, 16, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(210, 28, 28, 0.38)';
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy - 8, 20, 12, -0.4, 0, Math.PI * 2);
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
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
  grad.addColorStop(0, 'rgba(60, 2, 4, 0.99)');
  grad.addColorStop(0.58, 'rgba(112, 5, 8, 0.96)');
  grad.addColorStop(0.84, 'rgba(54, 2, 4, 0.88)');
  grad.addColorStop(1, 'rgba(30, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 82 + Math.sin(a * 5) * 16 + Math.cos(a * 3) * 11;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(200, 36, 36, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 6, 52, 0.4, 2.2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTargetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e5dfd1';
  ctx.fillRect(0, 0, 256, 384);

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
