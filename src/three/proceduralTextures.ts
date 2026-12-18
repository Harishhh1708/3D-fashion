import * as THREE from 'three';
import { FabricSpec } from '../types/atelier';

export interface FabricTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const textureCache = new Map<string, FabricTexturePair>();

function makeCacheKey(fabric: FabricSpec): string {
  return [
    fabric.id,
    fabric.baseColor,
    fabric.secondaryColor,
    fabric.weave,
    fabric.weaveScale,
    fabric.bumpDepth,
  ].join('|');
}

export function getFabricTextures(
  fabric: FabricSpec,
  maxAnisotropy: number,
): FabricTexturePair {
  const key = makeCacheKey(fabric);
  const cached = textureCache.get(key);
  if (cached) {
    return cached;
  }

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = fabric.baseColor;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const step = Math.max(8, Math.round(size / (fabric.weaveScale * 2)));

  switch (fabric.weave) {
    case 'carbon-twill': {
      for (let y = -size; y < size * 2; y += step) {
        cCtx.strokeStyle = fabric.secondaryColor;
        cCtx.lineWidth = Math.max(2, step * 0.42);
        cCtx.beginPath();
        cCtx.moveTo(0, y);
        cCtx.lineTo(size, y + size);
        cCtx.stroke();

        bCtx.strokeStyle = '#c8c8c8';
        bCtx.lineWidth = Math.max(2, step * 0.42);
        bCtx.beginPath();
        bCtx.moveTo(0, y);
        bCtx.lineTo(size, y + size);
        bCtx.stroke();
      }
      // Subtle cross fiber
      cCtx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let x = 0; x < size; x += step) {
        cCtx.fillRect(x, 0, 1, size);
      }
      break;
    }

    case 'herringbone': {
      cCtx.strokeStyle = fabric.secondaryColor;
      cCtx.lineWidth = Math.max(1.5, step * 0.3);
      bCtx.strokeStyle = '#d4d4d4';
      bCtx.lineWidth = Math.max(1.5, step * 0.3);

      const colW = step * 2;
      for (let x = 0; x < size; x += colW) {
        for (let y = -colW; y < size + colW; y += step) {
          cCtx.beginPath();
          cCtx.moveTo(x, y);
          cCtx.lineTo(x + colW * 0.5, y + step * 0.8);
          cCtx.lineTo(x + colW, y);
          cCtx.stroke();

          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x + colW * 0.5, y + step * 0.8);
          bCtx.lineTo(x + colW, y);
          bCtx.stroke();
        }
      }
      break;
    }

    case 'hex-grid': {
      const r = Math.max(8, step * 0.75);
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      cCtx.strokeStyle = fabric.secondaryColor;
      cCtx.lineWidth = 1.6;
      bCtx.strokeStyle = '#dcdcdc';
      bCtx.lineWidth = 2.2;

      for (let col = -1; col < size / dx + 2; col++) {
        for (let row = -1; row < size / dy + 2; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
          drawHex(cCtx, cx, cy, r * 0.92);
          drawHex(bCtx, cx, cy, r * 0.92);
        }
      }
      break;
    }

    case 'jacquard-damask': {
      cCtx.strokeStyle = fabric.secondaryColor;
      cCtx.fillStyle = fabric.secondaryColor;
      cCtx.globalAlpha = 0.55;
      bCtx.strokeStyle = '#e5e5e5';
      bCtx.lineWidth = 2;

      const cell = Math.max(24, step * 2.5);
      for (let y = 0; y < size + cell; y += cell) {
        for (let x = 0; x < size + cell; x += cell) {
          const ox = ((y / cell) % 2) * (cell / 2);
          const px = x + ox;
          cCtx.lineWidth = 1.8;
          cCtx.beginPath();
          cCtx.moveTo(px, y - cell * 0.4);
          cCtx.quadraticCurveTo(px + cell * 0.36, y, px, y + cell * 0.4);
          cCtx.quadraticCurveTo(px - cell * 0.36, y, px, y - cell * 0.4);
          cCtx.stroke();

          cCtx.beginPath();
          cCtx.arc(px, y, cell * 0.12, 0, Math.PI * 2);
          cCtx.fill();

          bCtx.beginPath();
          bCtx.moveTo(px, y - cell * 0.4);
          bCtx.quadraticCurveTo(px + cell * 0.36, y, px, y + cell * 0.4);
          bCtx.quadraticCurveTo(px - cell * 0.36, y, px, y - cell * 0.4);
          bCtx.stroke();
        }
      }
      cCtx.globalAlpha = 1;
      break;
    }

    case 'pinstripe': {
      const gap = Math.max(12, step * 1.6);
      cCtx.fillStyle = fabric.secondaryColor;
      bCtx.fillStyle = '#bcbcbc';
      for (let x = 0; x < size; x += gap) {
        cCtx.fillRect(x, 0, 2, size);
        bCtx.fillRect(x, 0, 2, size);
      }
      break;
    }

    case 'voronoi-mesh': {
      const cell = Math.max(14, step * 1.4);
      cCtx.strokeStyle = fabric.secondaryColor;
      cCtx.lineWidth = 1.4;
      bCtx.strokeStyle = '#cfcfcf';
      bCtx.lineWidth = 2;
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const jx = Math.sin(x * 0.21 + y * 0.13) * (cell * 0.22);
          const jy = Math.cos(x * 0.17 - y * 0.29) * (cell * 0.22);
          cCtx.beginPath();
          cCtx.arc(x + cell * 0.5 + jx, y + cell * 0.5 + jy, cell * 0.38, 0, Math.PI * 2);
          cCtx.stroke();
          bCtx.beginPath();
          bCtx.arc(x + cell * 0.5 + jx, y + cell * 0.5 + jy, cell * 0.38, 0, Math.PI * 2);
          bCtx.stroke();
        }
      }
      break;
    }

    case 'micro-pleat': {
      const pleatW = Math.max(6, Math.round(step * 0.8));
      for (let x = 0; x < size; x += pleatW) {
        const grad = cCtx.createLinearGradient(x, 0, x + pleatW, 0);
        grad.addColorStop(0, fabric.baseColor);
        grad.addColorStop(0.5, fabric.secondaryColor);
        grad.addColorStop(1, fabric.baseColor);
        cCtx.fillStyle = grad;
        cCtx.fillRect(x, 0, pleatW, size);

        const bGrad = bCtx.createLinearGradient(x, 0, x + pleatW, 0);
        bGrad.addColorStop(0, '#404040');
        bGrad.addColorStop(0.5, '#e8e8e8');
        bGrad.addColorStop(1, '#404040');
        bCtx.fillStyle = bGrad;
        bCtx.fillRect(x, 0, pleatW, size);
      }
      break;
    }

    case 'boucle': {
      for (let i = 0; i < 420; i++) {
        const x = ((i * 73) % size);
        const y = ((i * 137) % size);
        const r = 2 + (i % 4);
        cCtx.strokeStyle = i % 3 === 0 ? fabric.secondaryColor : 'rgba(255,255,255,0.08)';
        cCtx.lineWidth = 1.5;
        cCtx.beginPath();
        cCtx.arc(x, y, r, 0, Math.PI * 2);
        cCtx.stroke();

        bCtx.fillStyle = i % 2 === 0 ? '#b8b8b8' : '#585858';
        bCtx.beginPath();
        bCtx.arc(x, y, r, 0, Math.PI * 2);
        bCtx.fill();
      }
      break;
    }

    case 'circuit-foil': {
      const g = Math.max(16, step * 2);
      cCtx.strokeStyle = fabric.secondaryColor;
      cCtx.lineWidth = 1.8;
      bCtx.strokeStyle = '#dcdcdc';
      bCtx.lineWidth = 2;
      for (let y = 0; y < size; y += g) {
        for (let x = 0; x < size; x += g) {
          cCtx.beginPath();
          cCtx.moveTo(x, y + g * 0.5);
          cCtx.lineTo(x + g * 0.4, y + g * 0.5);
          cCtx.lineTo(x + g * 0.65, y + g * 0.25);
          cCtx.lineTo(x + g, y + g * 0.25);
          cCtx.stroke();

          cCtx.fillStyle = fabric.secondaryColor;
          cCtx.beginPath();
          cCtx.arc(x + g * 0.65, y + g * 0.25, 2.5, 0, Math.PI * 2);
          cCtx.fill();

          bCtx.beginPath();
          bCtx.moveTo(x, y + g * 0.5);
          bCtx.lineTo(x + g * 0.4, y + g * 0.5);
          bCtx.lineTo(x + g * 0.65, y + g * 0.25);
          bCtx.lineTo(x + g, y + g * 0.25);
          bCtx.stroke();
        }
      }
      break;
    }

    case 'solid':
    default: {
      // Subtle silk/velvet micro-grain
      for (let y = 0; y < size; y += 2) {
        cCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
        cCtx.fillRect(0, y, size, 1);
      }
      break;
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const pair = { map, bumpMap };
  textureCache.set(key, pair);
  return pair;
}

function drawHex(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

export function createFabricMaterial(
  fabric: FabricSpec,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): THREE.MeshPhysicalMaterial {
  const { map, bumpMap } = getFabricTextures(fabric, maxAnisotropy);
  const isTranslucent = fabric.opacity < 0.99;

  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map,
    bumpMap,
    bumpScale: fabric.bumpDepth * 0.015,
    roughness: fabric.roughness,
    metalness: fabric.metalness,
    sheen: fabric.sheen,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(fabric.sheenColor),
    iridescence: isSoftwareGl ? fabric.iridescence * 0.5 : fabric.iridescence,
    iridescenceIOR: 1.35,
    clearcoat: fabric.clearcoat,
    clearcoatRoughness: 0.25,
    transparent: isTranslucent,
    opacity: fabric.opacity,
    side: THREE.DoubleSide,
    depthWrite: !isTranslucent,
  });
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.3)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createRunwayFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0D1018';
  ctx.fillRect(0, 0, size, size);

  // Architectural precision grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle cross ticks
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.16)';
  for (let x = 0; x <= size; x += step * 2) {
    for (let y = 0; y <= size; y += step * 2) {
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function disposeAllCachedFabricTextures(): void {
  for (const pair of textureCache.values()) {
    pair.map.dispose();
    pair.bumpMap.dispose();
  }
  textureCache.clear();
}
