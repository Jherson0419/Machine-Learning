// Preprocesamiento idéntico al del entrenamiento (cuaderno, sección 4.1):
// recorte cuadrado central -> 256x256 (área) -> filtro bilateral (d=5, 40, 40) -> 224x224 (área).
// La normalización la hace la propia EfficientNet dentro del modelo: aquí los valores van de 0 a 255.

const LADO_MAX = 1024; // fotos de celular muy grandes se reducen antes para no gastar memoria

export async function leerImagen(archivo) {
  // imageOrientation corrige la rotación guardada por el celular; el bitmap ya no lleva GPS ni metadatos
  return createImageBitmap(archivo, { imageOrientation: 'from-image' });
}

export function cuadradoCentral(bitmap) {
  const lado = Math.min(bitmap.width, bitmap.height);
  const sx = Math.floor((bitmap.width - lado) / 2);
  const sy = Math.floor((bitmap.height - lado) / 2);
  const destino = Math.min(lado, LADO_MAX);
  const canvas = document.createElement('canvas');
  canvas.width = destino; canvas.height = destino;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, sx, sy, lado, lado, 0, 0, destino, destino);
  const rgba = ctx.getImageData(0, 0, destino, destino).data;
  const rgb = new Uint8Array(destino * destino * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) { rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2]; }
  return { rgb, lado: destino };
}

// Reducción por promedio de áreas (equivale a cv2.INTER_AREA al reducir); bilineal al ampliar.
export function redimensionar(src, sw, sh, dw, dh) {
  if (sw === dw && sh === dh) return Uint8Array.from(src);
  const pesos = (sn, dn) => {
    const escala = sn / dn, tabla = [];
    for (let i = 0; i < dn; i++) {
      if (escala >= 1) {
        const ini = i * escala, fin = (i + 1) * escala, idx = [], w = [];
        for (let k = Math.floor(ini); k < Math.min(sn, Math.ceil(fin)); k++) {
          idx.push(k); w.push((Math.min(fin, k + 1) - Math.max(ini, k)) / escala);
        }
        tabla.push({ idx, w });
      } else {
        const c = (i + 0.5) * escala - 0.5, k0 = Math.floor(c), f = c - k0;
        const a = Math.min(Math.max(k0, 0), sn - 1), b = Math.min(Math.max(k0 + 1, 0), sn - 1);
        tabla.push({ idx: [a, b], w: [1 - f, f] });
      }
    }
    return tabla;
  };
  const tx = pesos(sw, dw), ty = pesos(sh, dh);
  const tmp = new Float32Array(dw * sh * 3);
  for (let y = 0; y < sh; y++) for (let x = 0; x < dw; x++) for (let c = 0; c < 3; c++) {
    const { idx, w } = tx[x]; let s = 0;
    for (let n = 0; n < idx.length; n++) s += src[(y * sw + idx[n]) * 3 + c] * w[n];
    tmp[(y * dw + x) * 3 + c] = s;
  }
  const out = new Uint8Array(dw * dh * 3);
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) for (let c = 0; c < 3; c++) {
    const { idx, w } = ty[y]; let s = 0;
    for (let n = 0; n < idx.length; n++) s += tmp[(idx[n] * dw + x) * 3 + c] * w[n];
    out[(y * dw + x) * 3 + c] = Math.min(255, Math.max(0, Math.round(s)));
  }
  return out;
}

// Filtro bilateral como en OpenCV para 3 canales: distancia de color = suma de |diferencias| (norma L1),
// ventana de radio d/2, bordes por reflexión (BORDER_REFLECT_101).
export function bilateral(src, w, h, d = 5, sigmaColor = 40, sigmaEspacio = 40) {
  const r = Math.floor(d / 2);
  const cEsp = -0.5 / (sigmaEspacio * sigmaEspacio), cCol = -0.5 / (sigmaColor * sigmaColor);
  const tablaColor = new Float32Array(766);
  for (let k = 0; k < 766; k++) tablaColor[k] = Math.exp(k * k * cCol);
  const offs = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) offs.push([dy, dx, Math.exp((dy * dy + dx * dx) * cEsp)]);
  const refl = (i, n) => { if (i < 0) i = -i; if (i >= n) i = 2 * (n - 1) - i; return i; };
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 3, r0 = src[p], g0 = src[p + 1], b0 = src[p + 2];
    let sr = 0, sg = 0, sb = 0, sw = 0;
    for (const [dy, dx, we] of offs) {
      const q = (refl(y + dy, h) * w + refl(x + dx, w)) * 3;
      const k = Math.abs(src[q] - r0) + Math.abs(src[q + 1] - g0) + Math.abs(src[q + 2] - b0);
      const wt = we * tablaColor[k];
      sr += src[q] * wt; sg += src[q + 1] * wt; sb += src[q + 2] * wt; sw += wt;
    }
    out[p] = Math.round(sr / sw); out[p + 1] = Math.round(sg / sw); out[p + 2] = Math.round(sb / sw);
  }
  return out;
}

export function prepararEntrada(bitmap) {
  const { rgb, lado } = cuadradoCentral(bitmap);
  const a = redimensionar(rgb, lado, lado, 256, 256);
  const b = bilateral(a, 256, 256, 5, 40, 40);
  const c = redimensionar(b, 256, 256, 224, 224);
  const f = new Float32Array(c.length);
  for (let i = 0; i < c.length; i++) f[i] = c[i];
  return f; // forma [1, 224, 224, 3], NHWC, valores 0..255
}
