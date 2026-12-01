# Diagnóstico de hojas: papa, tomate y pimiento

Página estática (sin servidor, sin build) que ejecuta el clasificador EfficientNetB0 del proyecto en el navegador con onnxruntime-web. La foto no sale del dispositivo.

## Estructura
- `index.html`, `css/`, `js/`: interfaz y preprocesamiento (recorte cuadrado → 256 → filtro bilateral 5/40/40 → 224, valores 0–255).
- `vendor/ort/`: onnxruntime-web 1.31.1 (wasm, un solo hilo; no requiere cabeceras COOP/COEP).
- `model/etiquetas.json`: orden de clases del entrenamiento. `model/modelo.onnx`: modelo v2 (16 clases) ya incluido, exportado de `modelo_v2.keras`.
- `herramientas/exportar_onnx.py`: convierte `modelo_final.keras` a ONNX y verifica contra Keras.
- `vercel.json`: caché y cabeceras.

## Pasos
1. **Exportar el modelo (en Colab)**: monta Drive y ejecuta
   `!pip -q install tf2onnx onnxruntime` y luego
   `!python herramientas/exportar_onnx.py /content/drive/MyDrive/ProyectoML_modelos/modelo_final.keras /content/modelo.onnx`
   (sube antes el script a Colab). Debe imprimir `diferencia máxima Keras vs ONNX` menor que 1e-4 y ~16.6 MB. Descarga `modelo.onnx`.
2. Copia el archivo a `model/modelo.onnx`.
3. Prueba local: `python -m http.server 8000` y abre http://localhost:8000 (no abras index.html con doble clic: el navegador bloquea los módulos).
4. Sube a GitHub (el modelo de 16.6 MB entra sin Git LFS).
5. En vercel.com → Add New Project → importa el repositorio. Framework: *Other*, sin comando de build, directorio de salida vacío (raíz). Deploy.
6. Verifica en el celular: foto de una hoja, resultado y tiempo. Toma captura para la Figura 9.1 del informe.

## Qué no hace
No indica tratamientos ni dosis. No está validado con fotos de campo.
