import * as THREE from "three";

export type AvatarExpression =
  | "neutral"
  | "happy"
  | "sleeping"
  | "eating"
  | "angry"
  | "birthday"
  | "talk_mid"
  | "talk_open"
  | "angry_talk";

/**
 * Generates an UNDISTORTED 2:1 equirectangular (1024 x 512) head/face CanvasTexture
 * matching the exact proportions & charming illustration style of Avatar/113598 & 113601,
 * now including dynamic lip-sync speaking mouth frames (talk_mid, talk_open, angry_talk)!
 */
export function createAvatarFaceTexture(expression: AvatarExpression): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const cx = 512;
  const isAngry = expression === "angry" || expression === "angry_talk";

  // 1. Warm golden-peach skin tone matching Avatar/113598
  ctx.fillStyle = "#E7A762";
  ctx.fillRect(0, 0, w, h);

  const faceGrad = ctx.createRadialGradient(cx, 252, 24, cx, 260, 175);
  faceGrad.addColorStop(0.0, "#F2B976");
  faceGrad.addColorStop(0.55, "#E6A45D");
  faceGrad.addColorStop(1.0, "#C98241");
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Smooth High-Fade Haircut Gradient on sides & back
  const topCrown = ctx.createLinearGradient(0, 68, 0, 198);
  topCrown.addColorStop(0.0, "#141418");
  topCrown.addColorStop(0.55, "#19181D");
  topCrown.addColorStop(0.82, "rgba(42, 31, 25, 0.52)");
  topCrown.addColorStop(1.0, "rgba(231, 167, 98, 0)");
  ctx.fillStyle = topCrown;
  ctx.fillRect(0, 0, w, 210);

  const leftFade = ctx.createLinearGradient(345, 0, 425, 0);
  leftFade.addColorStop(0.0, "#1A181D");
  leftFade.addColorStop(0.45, "rgba(56, 40, 30, 0.65)");
  leftFade.addColorStop(1.0, "rgba(231, 167, 98, 0)");
  ctx.fillStyle = leftFade;
  ctx.fillRect(0, 115, 430, 215);

  const rightFade = ctx.createLinearGradient(679, 0, 599, 0);
  rightFade.addColorStop(0.0, "#1A181D");
  rightFade.addColorStop(0.45, "rgba(56, 40, 30, 0.65)");
  rightFade.addColorStop(1.0, "rgba(231, 167, 98, 0)");
  ctx.fillStyle = rightFade;
  ctx.fillRect(594, 115, 430, 215);

  const napeFade = ctx.createLinearGradient(0, 290, 0, 370);
  napeFade.addColorStop(0.0, "rgba(231, 167, 98, 0)");
  napeFade.addColorStop(1.0, "#CE8948");
  ctx.fillStyle = napeFade;
  ctx.fillRect(0, 290, 360, 120);
  ctx.fillRect(664, 290, 360, 120);

  // Subtle cheek blush
  const blushAlpha = isAngry ? 0.34 : expression === "birthday" || expression === "happy" ? 0.22 : 0.14;
  const blushRGB = isAngry ? "215, 58, 52" : "220, 108, 72";
  [cx - 58, cx + 58].forEach((bx) => {
    const bg = ctx.createRadialGradient(bx, 286, 4, bx, 286, 30);
    bg.addColorStop(0, `rgba(${blushRGB}, ${blushAlpha})`);
    bg.addColorStop(1, `rgba(${blushRGB}, 0)`);
    ctx.fillStyle = bg;
    ctx.fillRect(bx - 32, 254, 64, 64);
  });

  // 3. Tapered Eyebrows
  const drawTaperedBrow = (x0: number, y0: number, qx: number, qy: number, x1: number, y1: number) => {
    ctx.fillStyle = "#22150E";
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 2);
    ctx.quadraticCurveTo(qx, qy - 6, x1, y1 - 1);
    ctx.quadraticCurveTo(qx, qy + 4, x0, y0 + 5);
    ctx.closePath();
    ctx.fill();
  };

  if (isAngry) {
    drawTaperedBrow(cx - 64, 214, cx - 39, 219, cx - 16, 232);
    drawTaperedBrow(cx + 64, 214, cx + 39, 219, cx + 16, 232);
  } else if (expression === "sleeping") {
    drawTaperedBrow(cx - 62, 224, cx - 38, 217, cx - 16, 224);
    drawTaperedBrow(cx + 62, 224, cx + 38, 217, cx + 16, 224);
  } else {
    drawTaperedBrow(cx - 66, 225, cx - 40, 212, cx - 15, 221);
    drawTaperedBrow(cx + 66, 225, cx + 40, 212, cx + 15, 221);
  }

  // 4. Expressive Eyes
  const drawAvatarEye = (ex: number, ey: number, side: -1 | 1, angry: boolean) => {
    ctx.save();
    ctx.translate(ex, ey);

    ctx.strokeStyle = "rgba(130, 74, 34, 0.52)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -3, 21, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 12.5, side * -0.05, 0, Math.PI * 2);
    ctx.fill();

    const irisGrad = ctx.createRadialGradient(0, -1, 2, 0, 1, 10.5);
    irisGrad.addColorStop(0.0, "#5C311B");
    irisGrad.addColorStop(0.7, "#3B1E10");
    irisGrad.addColorStop(1.0, "#1E0E07");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0.5, 10.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#110805";
    ctx.beginPath();
    ctx.arc(0, 0.5, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-3.8, -3.4, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3.6, 3.0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1A0F0A";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20.5, 12.8, side * -0.05, Math.PI * 1.04, Math.PI * 1.96);
    ctx.stroke();

    ctx.strokeStyle = "rgba(74, 40, 20, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 11, 0, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();

    if (angry) {
      ctx.fillStyle = "#E6A45D";
      ctx.beginPath();
      ctx.moveTo(-24, -18);
      ctx.lineTo(24, -18);
      ctx.lineTo(24, side === -1 ? -1 : -11);
      ctx.lineTo(-24, side === -1 ? -11 : -1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#1A0F0A";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-21, side === -1 ? -10 : -1);
      ctx.lineTo(21, side === -1 ? -1 : -10);
      ctx.stroke();
    }

    ctx.restore();
  };

  if (expression === "sleeping") {
    ctx.strokeStyle = "#24140C";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    [cx - 39, cx + 39].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 18, 250);
      ctx.quadraticCurveTo(ex, 260, ex + 18, 250);
      ctx.stroke();
    });
  } else if (expression === "eating") {
    ctx.strokeStyle = "#24140C";
    ctx.lineWidth = 4.4;
    ctx.lineCap = "round";
    [cx - 39, cx + 39].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 18, 253);
      ctx.quadraticCurveTo(ex, 239, ex + 18, 253);
      ctx.stroke();
    });
  } else {
    drawAvatarEye(cx - 39, 250, -1, isAngry);
    drawAvatarEye(cx + 39, 250, 1, isAngry);

    if (isAngry) {
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + 68, 200);
      ctx.quadraticCurveTo(cx + 74, 206, cx + 68, 212);
      ctx.moveTo(cx + 81, 200);
      ctx.quadraticCurveTo(cx + 75, 206, cx + 81, 212);
      ctx.stroke();
    }
  }

  // 5. Soft Illustrated Nose
  const noseShadow = ctx.createRadialGradient(cx, 281, 2, cx, 281, 15);
  noseShadow.addColorStop(0, "rgba(182, 112, 54, 0.36)");
  noseShadow.addColorStop(1, "rgba(182, 112, 54, 0)");
  ctx.fillStyle = noseShadow;
  ctx.fillRect(cx - 18, 266, 36, 30);

  ctx.strokeStyle = "rgba(128, 72, 34, 0.62)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 11, 282);
  ctx.quadraticCurveTo(cx, 289, cx + 11, 282);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 224, 184, 0.38)";
  ctx.beginPath();
  ctx.ellipse(cx, 273, 4.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. Signature Neat Thin Mustache
  ctx.strokeStyle = "rgba(72, 42, 24, 0.72)";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 26, 300);
  ctx.quadraticCurveTo(cx - 12, 294, cx, 296);
  ctx.quadraticCurveTo(cx + 12, 294, cx + 26, 300);
  ctx.stroke();

  // 7. EXPRESSIVE MOUTH + REAL-TIME LIP-SYNC FRAMES
  if (expression === "sleeping") {
    ctx.strokeStyle = "#7D4224";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 315);
    ctx.quadraticCurveTo(cx, 319, cx + 14, 315);
    ctx.stroke();
  } else if (expression === "talk_open") {
    // Open speaking vowel ("A / O") with visible upper teeth & warm tongue
    ctx.fillStyle = "#7B2424";
    ctx.beginPath();
    ctx.ellipse(cx, 319, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(cx, 310, 14, 4.2, 0, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = "#E47B78";
    ctx.beginPath();
    ctx.ellipse(cx, 326, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#5B2618";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, 319, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === "talk_mid") {
    // Half-open conversational syllable ("E / I")
    ctx.fillStyle = "#7B2424";
    ctx.beginPath();
    ctx.ellipse(cx, 317, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(cx - 14, 310, 28, 4.2);

    ctx.strokeStyle = "#5B2618";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, 317, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === "angry_talk") {
    // Expressive angry speaking mouth!
    ctx.fillStyle = "#7B1D1D";
    ctx.beginPath();
    ctx.moveTo(cx - 22, 322);
    ctx.quadraticCurveTo(cx, 304, cx + 22, 322);
    ctx.quadraticCurveTo(cx, 336, cx - 22, 322);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(cx - 17, 316);
    ctx.quadraticCurveTo(cx, 309, cx + 17, 316);
    ctx.lineTo(cx + 15, 320);
    ctx.quadraticCurveTo(cx, 315, cx - 15, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#5B2618";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 322);
    ctx.quadraticCurveTo(cx, 304, cx + 22, 322);
    ctx.quadraticCurveTo(cx, 336, cx - 22, 322);
    ctx.stroke();
  } else if (expression === "angry") {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#5B281A";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 23, 320);
    ctx.quadraticCurveTo(cx, 308, cx + 23, 320);
    ctx.quadraticCurveTo(cx, 326, cx - 23, 320);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === "eating") {
    ctx.fillStyle = "#8C2C2A";
    ctx.beginPath();
    ctx.ellipse(cx, 316, 13, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#E87D7B";
    ctx.beginPath();
    ctx.ellipse(cx, 320, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const smileW = expression === "birthday" || expression === "happy" ? 29 : 24;
    const smileDrop = expression === "birthday" || expression === "happy" ? 334 : 327;

    ctx.fillStyle = "#8B2F2D";
    ctx.beginPath();
    ctx.moveTo(cx - smileW, 309);
    ctx.quadraticCurveTo(cx, 313, cx + smileW, 309);
    ctx.quadraticCurveTo(cx, smileDrop, cx - smileW, 309);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(cx - (smileW - 3), 310);
    ctx.quadraticCurveTo(cx, 313, cx + (smileW - 3), 310);
    ctx.lineTo(cx + (smileW - 6), 318);
    ctx.quadraticCurveTo(cx, 321, cx - (smileW - 6), 318);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#5E2B1A";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - smileW, 309);
    ctx.quadraticCurveTo(cx, smileDrop, cx + smileW, 309);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createNeonWallWashTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  grad.addColorStop(0.32, "rgba(255, 255, 255, 0.34)");
  grad.addColorStop(0.68, "rgba(255, 255, 255, 0.08)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
