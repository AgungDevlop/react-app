import * as THREE from "three";

function seededNoise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export interface RoomTexturePack {
  plasterAlbedo: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  geometricDadoAlbedo: THREE.CanvasTexture;
  geometricDadoBump: THREE.CanvasTexture;
  flutedAlbedo: THREE.CanvasTexture;
  flutedBump: THREE.CanvasTexture;
  floorTileAlbedo: THREE.CanvasTexture;
  floorTileRoughness: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bedFabricAlbedo: THREE.CanvasTexture;
  bedFabricBump: THREE.CanvasTexture;
  deskMatAlbedo: THREE.CanvasTexture;
  keyboardAlbedo: THREE.CanvasTexture;
  certificateAlbedo: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates warm ochre/mustard plaster wall texture matching the video room walls.
 */
function createPlasterTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cA = document.createElement("canvas");
  cA.width = size;
  cA.height = size;
  const ctxA = cA.getContext("2d")!;

  const cB = document.createElement("canvas");
  cB.width = size;
  cB.height = size;
  const ctxB = cB.getContext("2d")!;

  // Base warm mustard-ochre paint
  ctxA.fillStyle = "#DCBA66";
  ctxA.fillRect(0, 0, size, size);

  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, size, size);

  // Soft plaster mottling clouds
  for (let i = 0; i < 160; i++) {
    const x = seededNoise(i, 1.3) * size;
    const y = seededNoise(i, 4.7) * size;
    const r = 24 + seededNoise(i, 9.1) * 75;
    const light = seededNoise(i, 2.2) > 0.5;
    const grad = ctxA.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, light ? "rgba(244, 217, 138, 0.085)" : "rgba(182, 141, 56, 0.08)");
    grad.addColorStop(1, "rgba(220, 186, 102, 0)");
    ctxA.fillStyle = grad;
    ctxA.fillRect(x - r, y - r, r * 2, r * 2);

    const bGrad = ctxB.createRadialGradient(x, y, 2, x, y, r);
    bGrad.addColorStop(0, light ? "rgba(165,165,165,0.12)" : "rgba(95,95,95,0.12)");
    bGrad.addColorStop(1, "rgba(128,128,128,0)");
    ctxB.fillStyle = bGrad;
    ctxB.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine sand-grain plaster speckle
  const imgA = ctxA.getImageData(0, 0, size, size);
  const imgB = ctxB.getImageData(0, 0, size, size);
  for (let i = 0; i < imgA.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const grain = (seededNoise(px * 0.7, py * 0.7) - 0.5) * 10;
    imgA.data[i] = Math.max(0, Math.min(255, imgA.data[i] + grain));
    imgA.data[i + 1] = Math.max(0, Math.min(255, imgA.data[i + 1] + grain * 0.9));
    imgA.data[i + 2] = Math.max(0, Math.min(255, imgA.data[i + 2] + grain * 0.6));

    const bGrain = 128 + grain * 2.5;
    imgB.data[i] = Math.max(0, Math.min(255, (imgB.data[i] + bGrain) * 0.5));
    imgB.data[i + 1] = imgB.data[i];
    imgB.data[i + 2] = imgB.data[i];
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2.5, 2.0);
  albedo.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2.5, 2.0);

  return { albedo, bump };
}

/**
 * Recreates the exact black geometric 3D star/origami diamond wallpaper along the lower dado of the room.
 */
function createGeometricDadoTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cA = document.createElement("canvas");
  cA.width = size;
  cA.height = size;
  const ctx = cA.getContext("2d")!;

  const cB = document.createElement("canvas");
  cB.width = size;
  cB.height = size;
  const ctxB = cB.getContext("2d")!;

  // Matte deep obsidian base
  ctx.fillStyle = "#111318";
  ctx.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#686868";
  ctxB.fillRect(0, 0, size, size);

  const step = 128;
  const drawPattern = (context: CanvasRenderingContext2D, isBump: boolean) => {
    for (let gy = -1; gy <= 5; gy++) {
      for (let gx = -1; gx <= 5; gx++) {
        const cx = gx * step + (gy % 2 === 0 ? 0 : step * 0.5);
        const cy = gy * step * 0.866;
        const r = step * 0.5;

        // Faceted triangles with subtle 3D tonal shading
        for (let k = 0; k < 6; k++) {
          const a0 = (k * Math.PI) / 3;
          const a1 = ((k + 1) * Math.PI) / 3;
          const x1 = cx + Math.cos(a0) * r;
          const y1 = cy + Math.sin(a0) * r;
          const x2 = cx + Math.cos(a1) * r;
          const y2 = cy + Math.sin(a1) * r;

          context.beginPath();
          context.moveTo(cx, cy);
          context.lineTo(x1, y1);
          context.lineTo(x2, y2);
          context.closePath();

          if (isBump) {
            const shade = k % 2 === 0 ? 155 : 95;
            context.fillStyle = `rgb(${shade},${shade},${shade})`;
          } else {
            const shade = k % 3 === 0 ? "#181B22" : k % 3 === 1 ? "#12151B" : "#0E1015";
            context.fillStyle = shade;
          }
          context.fill();

          // Crisp silver-white geometric star facets (exact motif in video frames 00:03-00:15)
          context.strokeStyle = isBump ? "#E5E5E5" : "rgba(218, 226, 238, 0.52)";
          context.lineWidth = isBump ? 2.4 : 1.6;
          context.stroke();

          // Secondary inner star ray
          const mx = (x1 + x2) * 0.5;
          const my = (y1 + y2) * 0.5;
          context.beginPath();
          context.moveTo(cx, cy);
          context.lineTo(mx, my);
          context.strokeStyle = isBump ? "#B5B5B5" : "rgba(180, 194, 212, 0.25)";
          context.lineWidth = 1.0;
          context.stroke();
        }
      }
    }
  };

  drawPattern(ctx, false);
  drawPattern(ctxB, true);

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  return { albedo, bump };
}

/**
 * Creates crisp light-grey/off-white fluted WPC wall panel slat textures.
 */
function createFlutedPanelTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const cA = document.createElement("canvas");
  cA.width = w;
  cA.height = h;
  const ctxA = cA.getContext("2d")!;

  const cB = document.createElement("canvas");
  cB.width = w;
  cB.height = h;
  const ctxB = cB.getContext("2d")!;

  const slats = 16;
  const slatW = w / slats;

  for (let i = 0; i < slats; i++) {
    const x = i * slatW;
    // Groove shadow + raised slat highlight
    const grad = ctxA.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0.0, "#A9A69E");
    grad.addColorStop(0.14, "#D7D4CC");
    grad.addColorStop(0.24, "#ECEAE4");
    grad.addColorStop(0.76, "#E3E0D8");
    grad.addColorStop(0.88, "#C6C2B9");
    grad.addColorStop(1.0, "#9E9B93");
    ctxA.fillStyle = grad;
    ctxA.fillRect(x, 0, slatW, h);

    const bGrad = ctxB.createLinearGradient(x, 0, x + slatW, 0);
    bGrad.addColorStop(0.0, "#242424");
    bGrad.addColorStop(0.18, "#E8E8E8");
    bGrad.addColorStop(0.82, "#F2F2F2");
    bGrad.addColorStop(1.0, "#242424");
    ctxB.fillStyle = bGrad;
    ctxB.fillRect(x, 0, slatW, h);
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  return { albedo, bump };
}

/**
 * Creates warm cream/beige ceramic tile floor textures matching the bedroom tiles.
 */
function createFloorTileTextures(): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cA = document.createElement("canvas");
  cA.width = size;
  cA.height = size;
  const ctxA = cA.getContext("2d")!;

  const cR = document.createElement("canvas");
  cR.width = size;
  cR.height = size;
  const ctxR = cR.getContext("2d")!;

  // Grout background
  ctxA.fillStyle = "#B4A68E";
  ctxA.fillRect(0, 0, size, size);
  ctxR.fillStyle = "#D8D8D8";
  ctxR.fillRect(0, 0, size, size);

  const tiles = 2;
  const tileSize = size / tiles;
  const grout = 4;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x = tx * tileSize + grout;
      const y = ty * tileSize + grout;
      const tw = tileSize - grout * 2;
      const th = tileSize - grout * 2;

      const grad = ctxA.createLinearGradient(x, y, x + tw, y + th);
      grad.addColorStop(0, "#E4D8C1");
      grad.addColorStop(0.5, "#DDD0B8");
      grad.addColorStop(1, "#D5C6AB");
      ctxA.fillStyle = grad;
      ctxA.fillRect(x, y, tw, th);

      // Subtle porcelain veining
      for (let v = 0; v < 8; v++) {
        ctxA.beginPath();
        const sx = x + seededNoise(tx * 11 + v, ty * 7) * tw;
        const sy = y + seededNoise(tx * 3 + v, ty * 19) * th;
        ctxA.moveTo(sx, sy);
        ctxA.bezierCurveTo(
          sx + 30,
          sy - 20,
          sx + 60,
          sy + 30,
          Math.min(x + tw, sx + 90),
          Math.min(y + th, sy + 15)
        );
        ctxA.strokeStyle = "rgba(182, 166, 140, 0.16)";
        ctxA.lineWidth = 2;
        ctxA.stroke();
      }

      // Glossy satin tile face in roughness map (darker = smoother/shinier)
      ctxR.fillStyle = "#484848";
      ctxR.fillRect(x, y, tw, th);
    }
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(4, 4.2);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const roughness = new THREE.CanvasTexture(cR);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(4, 4.2);

  return { albedo, roughness };
}

/**
 * Warm teak/walnut wood grain for the door, door frame, and ceiling crown molding.
 */
function createWoodTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cA = document.createElement("canvas");
  cA.width = size;
  cA.height = size;
  const ctxA = cA.getContext("2d")!;

  const cB = document.createElement("canvas");
  cB.width = size;
  cB.height = size;
  const ctxB = cB.getContext("2d")!;

  ctxA.fillStyle = "#6F4325";
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = (i / 180) * size;
    const width = 1 + seededNoise(i, 3.3) * 4;
    const dark = seededNoise(i, 8.7) > 0.45;
    ctxA.fillStyle = dark ? "rgba(58, 30, 14, 0.25)" : "rgba(150, 96, 52, 0.18)";
    ctxA.fillRect(x, 0, width, size);

    ctxB.fillStyle = dark ? "rgba(95,95,95,0.3)" : "rgba(155,155,155,0.25)";
    ctxB.fillRect(x, 0, width, size);
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  return { albedo, bump };
}

/**
 * Deep charcoal-slate woven cotton texture for the bed mattress and pillow.
 */
function createBedFabricTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cA = document.createElement("canvas");
  cA.width = size;
  cA.height = size;
  const ctxA = cA.getContext("2d")!;

  const cB = document.createElement("canvas");
  cB.width = size;
  cB.height = size;
  const ctxB = cB.getContext("2d")!;

  ctxA.fillStyle = "#464348";
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, size, size);

  // Subtle fabric creases
  for (let i = 0; i < 24; i++) {
    const x0 = seededNoise(i, 1.1) * size;
    const y0 = seededNoise(i, 2.7) * size;
    const x1 = x0 + (seededNoise(i, 5.2) - 0.5) * 260;
    const y1 = y0 + (seededNoise(i, 8.9) - 0.5) * 260;
    ctxA.beginPath();
    ctxA.moveTo(x0, y0);
    ctxA.lineTo(x1, y1);
    ctxA.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.12)";
    ctxA.lineWidth = 10 + seededNoise(i, 3.9) * 16;
    ctxA.lineCap = "round";
    ctxA.stroke();

    ctxB.beginPath();
    ctxB.moveTo(x0, y0);
    ctxB.lineTo(x1, y1);
    ctxB.strokeStyle = i % 2 === 0 ? "rgba(185,185,185,0.22)" : "rgba(70,70,70,0.22)";
    ctxB.lineWidth = 12;
    ctxB.lineCap = "round";
    ctxB.stroke();
  }

  // Woven micro-threads
  ctxA.fillStyle = "rgba(255,255,255,0.02)";
  for (let y = 0; y < size; y += 4) {
    ctxA.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 4) {
    ctxA.fillRect(x, 0, 1, size);
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2, 2.5);
  albedo.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2.5);

  return { albedo, bump };
}

/**
 * Dark stitched full-size gaming desk mat texture.
 */
function createDeskMatTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#14171E";
  ctx.fillRect(0, 0, w, h);

  // Subtle topographic wave accents
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 30 + i * 28);
    ctx.bezierCurveTo(160, 10 + i * 24, 340, 65 + i * 24, w, 25 + i * 26);
    ctx.stroke();
  }

  // Stitched border
  ctx.strokeStyle = "#2A3140";
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 5]);
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Detailed 65% mechanical RGB keyboard top plate texture.
 */
function createKeyboardTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#12151C";
  ctx.fillRect(0, 0, w, h);

  // RGB backplate glow gradient
  const rgb = ctx.createLinearGradient(0, 0, w, 0);
  rgb.addColorStop(0.0, "#FF3B30");
  rgb.addColorStop(0.25, "#FF9F0A");
  rgb.addColorStop(0.5, "#34D399");
  rgb.addColorStop(0.75, "#38BDF8");
  rgb.addColorStop(1.0, "#A855F7");
  ctx.fillStyle = rgb;
  ctx.fillRect(10, 10, w - 20, h - 20);

  // Draw mechanical keycaps with tiny glowing gaps
  const rows = 5;
  const padX = 14;
  const padY = 14;
  const rowH = (h - padY * 2) / rows;
  const cols = [15, 15, 14, 13, 8];

  for (let r = 0; r < rows; r++) {
    const count = cols[r];
    const keyW = (w - padX * 2) / count;
    for (let c = 0; c < count; c++) {
      const kx = padX + c * keyW + 2.5;
      const ky = padY + r * rowH + 2.5;
      const kw = keyW - 5;
      const kh = rowH - 5;

      // Accent red Esc and Enter keys
      const isAccent = (r === 0 && c === 0) || (r === 2 && c === count - 1);
      ctx.fillStyle = isAccent ? "#991B1B" : "#1E222D";
      ctx.fillRect(kx, ky, kw, kh);

      // Subtle legend glow
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(kx + kw * 0.35, ky + kh * 0.38, kw * 0.3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Framed maroon-and-gold achievement/graduation plaque ("WISUDA") visible on the East wall.
 */
function createCertificateTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Rich maroon velvet background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#6E1320");
  grad.addColorStop(0.5, "#8B1A2B");
  grad.addColorStop(1, "#550E18");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold double decorative frame border
  ctx.strokeStyle = "#EAB308";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = "#FDE047";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Gold crest circle
  ctx.beginPath();
  ctx.arc(105, 170, 44, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(234, 179, 8, 0.22)";
  ctx.fill();
  ctx.strokeStyle = "#FACC15";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#FDE047";
  ctx.font = "bold 28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("★", 105, 180);

  // Title text
  ctx.textAlign = "left";
  ctx.fillStyle = "#FDE68A";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("PENGHARGAAN & STUDI", 174, 118);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 42px Georgia, serif";
  ctx.fillText("WISUDA", 174, 172);

  ctx.fillStyle = "#FCD34D";
  ctx.font = "600 18px monospace";
  ctx.fillText("INSTIKI · TEKNOLOGI INFORMASI", 174, 212);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "500 15px sans-serif";
  ctx.fillText("Agung Putra — Fullstack & Android Dev", 174, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial ground contact shadow texture (zero-cost ambient occlusion under furniture).
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.58)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates Agung's signature black t-shirt print ("AGUNG DEV") matching the Avatar reference.
 */
export function createAvatarShirtTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#141518";
  ctx.fillRect(0, 0, w, h);

  // Subtle cotton fabric grain
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  // Bold white chest typography ("AGUNG / DEV") matching Avatar PNG
  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 92px Geist, system-ui, sans-serif";
  ctx.fillText("AGUNG", w / 2, h * 0.43);
  ctx.font = "900 88px Geist, system-ui, sans-serif";
  ctx.fillText("DEV", w / 2, h * 0.61);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Draws the Windows 11 style desktop texture onto the 3D monitor mesh so it looks crisp even from across the room.
 */
export function drawMonitorDesktopCanvas(
  canvas: HTMLCanvasElement,
  accentColor: string,
  timeString: string
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Windows 11 Dark Bloom wallpaper gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#051126");
  bg.addColorStop(0.5, "#081C3E");
  bg.addColorStop(1, "#040A18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Signature Windows 11 glowing blue layered bloom ribbons in center
  const bloom1 = ctx.createRadialGradient(w * 0.54, h * 0.46, 20, w * 0.54, h * 0.46, 260);
  bloom1.addColorStop(0, "rgba(56, 189, 248, 0.72)");
  bloom1.addColorStop(0.45, "rgba(37, 99, 235, 0.45)");
  bloom1.addColorStop(1, "rgba(5, 17, 38, 0)");
  ctx.fillStyle = bloom1;
  ctx.fillRect(0, 0, w, h);

  const bloom2 = ctx.createRadialGradient(w * 0.44, h * 0.52, 10, w * 0.44, h * 0.52, 210);
  bloom2.addColorStop(0, "rgba(99, 102, 241, 0.5)");
  bloom2.addColorStop(0.6, accentColor + "28");
  bloom2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bloom2;
  ctx.fillRect(0, 0, w, h);

  // Desktop shortcut icons (left column)
  const icons = [
    { label: "This PC", col: "#38BDF8" },
    { label: "Projects", col: "#FBBF24" },
    { label: "VS Code", col: "#0EA5E9" },
    { label: "Terminal", col: "#34D399" },
    { label: "Edge", col: "#60A5FA" },
  ];
  icons.forEach((ic, idx) => {
    const y = 30 + idx * 84;
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(28, y, 52, 46);
    ctx.fillStyle = ic.col;
    ctx.fillRect(38, y + 10, 32, 26);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "600 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ic.label, 54, y + 66);
  });

  // Subtle translucent open VS Code preview window on right
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(12, 18, 32, 0.86)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 2;
  ctx.fillRect(320, 74, 590, 340);
  ctx.strokeRect(320, 74, 590, 340);

  ctx.fillStyle = "#111A2E";
  ctx.fillRect(320, 74, 590, 32);
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "600 13px monospace";
  ctx.fillText("Visual Studio Code — AgungDev Portfolio", 338, 95);

  const lines = [
    { c: "#C084FC", t: "export const AgungWorkstation = () => {" },
    { c: "#38BDF8", t: "  const status = 'Online · Bali, Indonesia';" },
    { c: "#34D399", t: "  const flagship = 'Game Reaper (com.gamereaper.id)';" },
    { c: "#FBBF24", t: "  // Klik monitor untuk buka YouTube, Google & Windows" },
    { c: "#E2E8F0", t: "  return <WindowsDesktop interactive />;" },
    { c: "#C084FC", t: "};" },
  ];
  ctx.font = "15px monospace";
  lines.forEach((l, i) => {
    ctx.fillStyle = l.c;
    ctx.fillText(l.t, 342, 146 + i * 34);
  });

  // Windows 11 Frosted Bottom Taskbar
  ctx.fillStyle = "rgba(14, 21, 37, 0.92)";
  ctx.fillRect(0, h - 52, w, 52);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, h - 52, w, 1.5);

  // Centered Windows 11 Start Logo (4 blue tiles) + pinned icons
  const sx = w / 2 - 110;
  const sy = h - 38;
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(sx, sy, 11, 11);
  ctx.fillRect(sx + 13, sy, 11, 11);
  ctx.fillRect(sx, sy + 13, 11, 11);
  ctx.fillRect(sx + 13, sy + 13, 11, 11);

  const taskCols = ["#FBBF24", "#0EA5E9", "#34D399", "#60A5FA", "#F472B6"];
  taskCols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(sx + 48 + i * 38, sy + 1, 22, 22);
  });

  // System Tray Clock
  ctx.fillStyle = "#F1F5F9";
  ctx.font = "600 14px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${timeString} WITA`, w - 22, h - 22);
  ctx.textAlign = "left";
}

/**
 * Powered-off / standby monitor glass when Agung is sleeping and PC is not in use.
 */
export function drawMonitorOffCanvas(canvas: HTMLCanvasElement): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#05070c");
  bg.addColorStop(0.5, "#090c14");
  bg.addColorStop(1, "#040508");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle matte OLED diagonal glass sheen
  const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.65);
  sheen.addColorStop(0, "rgba(255,255,255,0.035)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0.008)");
  sheen.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Animated Windows 11 boot / loading screen rendered on the 3D monitor surface while starting up.
 */
export function drawMonitorBootCanvas(
  canvas: HTMLCanvasElement,
  progress: number,
  elapsedSec: number
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#040710";
  ctx.fillRect(0, 0, w, h);

  // Soft blue boot radial glow
  const glow = ctx.createRadialGradient(w / 2, h * 0.42, 8, w / 2, h * 0.42, 180);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.22)");
  glow.addColorStop(1, "rgba(4, 7, 16, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Crisp Windows 11 4-pane logo
  const tile = 32;
  const gap = 5;
  const startX = w / 2 - tile - gap / 2;
  const startY = h * 0.34 - tile;
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(startX, startY, tile, tile);
  ctx.fillStyle = "#60A5FA";
  ctx.fillRect(startX + tile + gap, startY, tile, tile);
  ctx.fillStyle = "#0EA5E9";
  ctx.fillRect(startX, startY + tile + gap, tile, tile);
  ctx.fillStyle = "#2563EB";
  ctx.fillRect(startX + tile + gap, startY + tile + gap, tile, tile);

  // Smooth spinning Windows 11 ring loader
  const cx = w / 2;
  const cy = h * 0.64;
  const r = 18;
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const a0 = elapsedSec * 4.8;
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a0 + Math.PI * 0.95);
  ctx.stroke();

  // Subtle boot progress bar & status caption
  const barW = 190;
  const barX = w / 2 - barW / 2;
  const barY = h * 0.78;
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(barX, barY, barW, 4);
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(barX, barY, barW * Math.max(0.05, Math.min(1, progress)), 4);

  ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
  ctx.font = "500 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(progress < 0.65 ? "Starting Windows 11..." : "Welcome, AgungDev", w / 2, barY + 26);
  ctx.textAlign = "left";
}

export function createRoomTexturePack(): RoomTexturePack {
  const plaster = createPlasterTextures();
  const dado = createGeometricDadoTextures();
  const fluted = createFlutedPanelTextures();
  const floor = createFloorTileTextures();
  const wood = createWoodTextures();
  const bed = createBedFabricTextures();
  const deskMatAlbedo = createDeskMatTexture();
  const keyboardAlbedo = createKeyboardTexture();
  const certificateAlbedo = createCertificateTexture();

  const all: THREE.Texture[] = [
    plaster.albedo,
    plaster.bump,
    dado.albedo,
    dado.bump,
    fluted.albedo,
    fluted.bump,
    floor.albedo,
    floor.roughness,
    wood.albedo,
    wood.bump,
    bed.albedo,
    bed.bump,
    deskMatAlbedo,
    keyboardAlbedo,
    certificateAlbedo,
  ];

  return {
    plasterAlbedo: plaster.albedo,
    plasterBump: plaster.bump,
    geometricDadoAlbedo: dado.albedo,
    geometricDadoBump: dado.bump,
    flutedAlbedo: fluted.albedo,
    flutedBump: fluted.bump,
    floorTileAlbedo: floor.albedo,
    floorTileRoughness: floor.roughness,
    woodAlbedo: wood.albedo,
    woodBump: wood.bump,
    bedFabricAlbedo: bed.albedo,
    bedFabricBump: bed.bump,
    deskMatAlbedo,
    keyboardAlbedo,
    certificateAlbedo,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
