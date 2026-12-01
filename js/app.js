import { prepararEntrada, leerImagen } from './preproceso.js';
import { NOMBRES, U_ACEPTA, U_RECHAZA } from './clases.js';

const $ = (id) => document.getElementById(id);
let sesion = null;
let etiquetas = [];

function nombre(clave) {
  const n = NOMBRES[clave];
  return n ? `${n.cultivo}: ${n.estado}` : clave;
}
const pct = (p) => (p * 100).toFixed(1).replace('.', ',') + ' %';

async function cargarModelo() {
  const aviso = $('estado-modelo');
  try {
    const mapa = await (await fetch('model/etiquetas.json')).json();
    etiquetas = Array.isArray(mapa) ? mapa : Object.entries(mapa).sort((a, b) => a[1] - b[1]).map(([k]) => k);
    ort.env.wasm.wasmPaths = new URL('vendor/ort/', location.href).href;
    ort.env.wasm.numThreads = 1;
    const resp = await fetch('model/modelo.onnx');
    if (!resp.ok) throw new Error('sin-modelo');
    const buf = await resp.arrayBuffer();
    sesion = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    aviso.textContent = 'Modelo listo. Funciona sin conexión una vez cargado.';
  } catch (e) {
    aviso.classList.add('error');
    aviso.textContent = e.message === 'sin-modelo'
      ? 'Falta el archivo model/modelo.onnx. Expórtalo desde Colab y colócalo en esa carpeta.'
      : 'No se pudo cargar el modelo: ' + e.message;
  }
}

function softmaxSiHaceFalta(v) {
  const suma = v.reduce((a, b) => a + b, 0);
  if (Math.abs(suma - 1) < 1e-3 && v.every((x) => x >= 0)) return Array.from(v);
  const m = Math.max(...v);
  const e = Array.from(v, (x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

export async function clasificar(bitmap) {
  const t0 = performance.now();
  const entrada = prepararEntrada(bitmap);
  const t1 = performance.now();
  const tensor = new ort.Tensor('float32', entrada, [1, 224, 224, 3]);
  const salida = await sesion.run({ [sesion.inputNames[0]]: tensor });
  const probs = softmaxSiHaceFalta(salida[sesion.outputNames[0]].data);
  const t2 = performance.now();
  const orden = probs.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]);
  return { probs, orden, msPre: t1 - t0, msModelo: t2 - t1 };
}

function esOtroTexto(n) {
  return n && n.otro
    ? 'La imagen no parece una hoja de papa, tomate o pimiento. Toma la foto de cerca, con una sola hoja.'
    : 'La imagen no se parece lo bastante a ninguna de las clases conocidas. Revisa que sea una hoja de papa, tomate o pimiento.';
}

function estadoDe(p) {
  if (p >= U_ACEPTA) return 'alta';
  if (p >= U_RECHAZA) return 'baja';
  return 'no';
}

function mostrar(r, urlFoto) {
  const [p1, i1] = r.orden[0];
  const clave = etiquetas[i1];
  const est = (NOMBRES[clave] && NOMBRES[clave].otro) ? 'no' : estadoDe(p1);
  const n = NOMBRES[clave];
  const lam = $('resultado');
  lam.hidden = false;
  lam.dataset.estado = est === 'alta' ? 'alta' : est;
  $('vista').src = urlFoto;
  $('tiempo').textContent = `Procesada en ${Math.round(r.msPre + r.msModelo)} ms en este dispositivo.`;

  const textos = {
    alta: ['Diagnóstico sugerido', nombre(clave),
      n && n.sana ? 'El modelo no ve signos de enfermedad en esta hoja. Si la planta se ve mal, consulta a un especialista. Si la imagen no es una hoja de papa, tomate o pimiento, ignora este resultado.'
                  : 'El modelo reconoce esta enfermedad con confianza alta. Confírmalo con un especialista antes de actuar. Si la imagen no es una hoja de papa, tomate o pimiento, ignora este resultado.'],
    baja: ['Baja confianza', 'Posible: ' + nombre(clave),
      'El modelo duda. Toma otra foto más cerca y con mejor luz, o consulta a un especialista.'],
    no: ['No reconocido', 'No se pudo clasificar',
      esOtroTexto(n)],
  };
  const [e, t, x] = textos[est];
  $('estado-texto').textContent = e;
  $('clase-texto').textContent = t;
  $('explica-texto').textContent = x;
  const ul = $('otras');
  ul.replaceChildren(...r.orden.slice(0, 3).map(([p, i]) => {
    const li = document.createElement('li');
    const a = document.createElement('span'); a.textContent = nombre(etiquetas[i]);
    const b = document.createElement('span'); b.textContent = pct(p);
    li.append(a, b); return li;
  }));
  const esOtro = !!(n && n.otro);
  $('relleno').style.height = esOtro ? '0%' : (p1 * 100) + '%';
  const lec = $('lectura');
  lec.textContent = esOtro ? 'Sin lectura' : 'Confianza ' + pct(p1);
  $('medidor').setAttribute('aria-label', esOtro ? 'Sin lectura: la imagen no parece una hoja de estos cultivos' : `Confianza del modelo: ${pct(p1)}`);
  lam.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function alElegir(ev) {
  const f = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  const aviso = $('estado-modelo');
  if (!sesion) { aviso.textContent = 'El modelo aún no está disponible.'; return; }
  try {
    aviso.classList.remove('error');
    aviso.textContent = 'Analizando…';
    const bmp = await leerImagen(f);
    const r = await clasificar(bmp);
    mostrar(r, URL.createObjectURL(f));
    aviso.textContent = 'Modelo listo.';
  } catch (e) {
    aviso.classList.add('error');
    aviso.textContent = 'No se pudo leer la imagen: ' + e.message + '. Prueba con otra foto (JPG o PNG).';
  }
}

$('foto-camara').addEventListener('change', alElegir);
$('foto-galeria').addEventListener('change', alElegir);

cargarModelo();

if (new URLSearchParams(location.search).has('debug')) {
  window.__debug = { prepararEntrada, clasificar, leerImagen, listo: () => !!sesion };
}
