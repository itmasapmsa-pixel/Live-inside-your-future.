import * as THREE from 'three';

export interface VillaTexturePack {
  marble: THREE.CanvasTexture;
  walnut: THREE.CanvasTexture;
  oakFloor: THREE.CanvasTexture;
  travertine: THREE.CanvasTexture;
  teakDeck: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  fabric: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createVillaTextures(renderer: THREE.WebGLRenderer): VillaTexturePack {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  // 1. Calacatta Marble Floor
  const [mCan, mCtx] = makeCanvas(512);
  mCtx.fillStyle = '#eceae4';
  mCtx.fillRect(0, 0, 512, 512);
  // Tile grid
  mCtx.strokeStyle = 'rgba(130, 126, 118, 0.22)';
  mCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 256) {
    mCtx.beginPath();
    mCtx.moveTo(i, 0);
    mCtx.lineTo(i, 512);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(0, i);
    mCtx.lineTo(512, i);
    mCtx.stroke();
  }
  // Subtle marble veining
  for (let v = 0; v < 18; v++) {
    mCtx.strokeStyle = v % 3 === 0 ? 'rgba(165, 148, 120, 0.16)' : 'rgba(110, 118, 130, 0.14)';
    mCtx.lineWidth = 1 + (v % 3) * 0.9;
    mCtx.beginPath();
    let x = (v * 91) % 512;
    let y = 0;
    mCtx.moveTo(x, y);
    while (y < 512) {
      y += 28;
      x += Math.sin(y * 0.02 + v) * 24 + (Math.random() - 0.5) * 14;
      mCtx.lineTo(x, y);
    }
    mCtx.stroke();
  }
  const marble = finalizeTexture(mCan, 6, 5, maxAniso);

  // 2. Fluted Walnut Wood Paneling
  const [wCan, wCtx] = makeCanvas(512);
  wCtx.fillStyle = '#4e3322';
  wCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    const grad = wCtx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#321e13');
    grad.addColorStop(0.25, '#5d3e29');
    grad.addColorStop(0.75, '#4b301f');
    grad.addColorStop(1, '#2a180e');
    wCtx.fillStyle = grad;
    wCtx.fillRect(x, 0, 16, 512);
  }
  for (let g = 0; g < 90; g++) {
    wCtx.fillStyle = `rgba(28, 14, 7, ${0.08 + Math.random() * 0.1})`;
    wCtx.fillRect(Math.random() * 512, 0, 1 + Math.random() * 2, 512);
  }
  const walnut = finalizeTexture(wCan, 2, 1.5, maxAniso);

  // 3. Warm Oak Plank Floor
  const [oCan, oCtx] = makeCanvas(512);
  oCtx.fillStyle = '#8b6848';
  oCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const tone = 128 + ((row * 17) % 24) - 12;
    oCtx.fillStyle = `rgb(${tone + 18}, ${tone - 12}, ${tone - 42})`;
    oCtx.fillRect(0, y, 512, 62);
    oCtx.fillStyle = 'rgba(40,24,10,0.28)';
    oCtx.fillRect(0, y + 62, 512, 2);
    const split = ((row * 173) % 400) + 56;
    oCtx.fillRect(split, y, 2, 64);
    for (let s = 0; s < 14; s++) {
      oCtx.strokeStyle = 'rgba(65, 38, 18, 0.12)';
      oCtx.beginPath();
      oCtx.moveTo(0, y + 4 + s * 4);
      oCtx.lineTo(512, y + 4 + s * 4 + (Math.random() - 0.5) * 3);
      oCtx.stroke();
    }
  }
  const oakFloor = finalizeTexture(oCan, 5, 5, maxAniso);

  // 4. Architectural Travertine Concrete Exterior
  const [tCan, tCtx] = makeCanvas(512);
  tCtx.fillStyle = '#cbc4b8';
  tCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    tCtx.fillStyle = `rgba(145, 136, 122, ${0.14 + (y % 128 === 0 ? 0.08 : 0)})`;
    tCtx.fillRect(0, y, 512, 2);
    for (let i = 0; i < 65; i++) {
      tCtx.fillStyle = `rgba(92, 85, 76, ${Math.random() * 0.06})`;
      tCtx.fillRect(Math.random() * 512, y + Math.random() * 64, 4 + Math.random() * 24, 1.5);
    }
  }
  const travertine = finalizeTexture(tCan, 3, 2, maxAniso);

  // 5. Teak Outdoor Decking
  const [dCan, dCtx] = makeCanvas(512);
  dCtx.fillStyle = '#735036';
  dCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    const shade = (y / 32) % 2 === 0 ? '#7f583a' : '#6c4930';
    dCtx.fillStyle = shade;
    dCtx.fillRect(0, y, 512, 29);
    dCtx.fillStyle = '#2c1c12';
    dCtx.fillRect(0, y + 29, 512, 3);
  }
  const teakDeck = finalizeTexture(dCan, 4, 3, maxAniso);

  // 6. Landscaped Lawn Grass
  const [gCan, gCtx] = makeCanvas(512);
  gCtx.fillStyle = '#2f4e2a';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const light = Math.random() > 0.5;
    gCtx.fillStyle = light ? 'rgba(72, 112, 56, 0.35)' : 'rgba(26, 48, 22, 0.35)';
    gCtx.fillRect(x, y, 3, 6);
  }
  const grass = finalizeTexture(gCan, 14, 14, maxAniso);

  // 7. Garage Polished Concrete
  const [cCan, cCtx] = makeCanvas(512);
  cCtx.fillStyle = '#333942';
  cCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 800; i++) {
    cCtx.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`;
    cCtx.fillRect(Math.random() * 512, Math.random() * 512, 8, 8);
  }
  cCtx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(2, 2, 252, 252);
  cCtx.strokeRect(256, 2, 254, 252);
  cCtx.strokeRect(2, 256, 252, 254);
  cCtx.strokeRect(256, 256, 254, 254);
  const concrete = finalizeTexture(cCan, 3, 3, maxAniso);

  // 8. Pool Mosaic Tile
  const [pCan, pCtx] = makeCanvas(256);
  pCtx.fillStyle = '#0c6078';
  pCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const v = Math.random() * 18;
      pCtx.fillStyle = `rgb(${10 + v}, ${95 + v * 2}, ${125 + v * 2})`;
      pCtx.fillRect(x + 2, y + 2, 28, 28);
    }
  }
  const poolTile = finalizeTexture(pCan, 6, 4, maxAniso);

  // 9. Asphalt Driveway
  const [aCan, aCtx] = makeCanvas(256);
  aCtx.fillStyle = '#1f252e';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const shade = 26 + Math.floor(Math.random() * 24);
    aCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 8})`;
    aCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphalt = finalizeTexture(aCan, 4, 8, maxAniso);

  // 10. Soft Linen Fabric (curtains & sofas)
  const [fCan, fCtx] = makeCanvas(256);
  fCtx.fillStyle = '#e6e1d7';
  fCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    fCtx.fillStyle = 'rgba(120, 112, 100, 0.08)';
    fCtx.fillRect(i, 0, 1, 256);
    fCtx.fillRect(0, i, 256, 1);
  }
  const fabric = finalizeTexture(fCan, 2, 3, maxAniso);

  return {
    marble,
    walnut,
    oakFloor,
    travertine,
    teakDeck,
    grass,
    concrete,
    poolTile,
    asphalt,
    fabric,
    dispose: () => {
      [marble, walnut, oakFloor, travertine, teakDeck, grass, concrete, poolTile, asphalt, fabric].forEach(
        (t) => t.dispose()
      );
    },
  };
}
