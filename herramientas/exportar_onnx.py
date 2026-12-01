# Exporta modelo_final.keras a ONNX para el navegador y verifica que da lo mismo que Keras.
import sys, json, numpy as np
RUTA_MODELO = sys.argv[1] if len(sys.argv) > 1 else '/content/drive/MyDrive/ProyectoML_modelos/modelo_final.keras'
RUTA_SALIDA = sys.argv[2] if len(sys.argv) > 2 else '/content/modelo.onnx'
import tensorflow as tf, tf2onnx
from tensorflow.python.framework.convert_to_constants import convert_variables_to_constants_v2
modelo = tf.keras.models.load_model(RUTA_MODELO)
@tf.function(input_signature=[tf.TensorSpec([1, 224, 224, 3], tf.float32, name='input')])
def f(x): return modelo(x, training=False)
g = convert_variables_to_constants_v2(f.get_concrete_function()).graph.as_graph_def()
tf2onnx.convert.from_graph_def(g, input_names=['input:0'], output_names=['Identity:0'], opset=17, output_path=RUTA_SALIDA)
import onnxruntime as ort
s = ort.InferenceSession(RUTA_SALIDA)
x = np.random.default_rng(0).uniform(0, 255, (1, 224, 224, 3)).astype('float32')
a = modelo.predict(x, verbose=0)[0]; b = s.run(None, {s.get_inputs()[0].name: x})[0][0]
print('entradas:', [(i.name, i.shape) for i in s.get_inputs()], '| salidas:', [o.name for o in s.get_outputs()])
print('diferencia máxima Keras vs ONNX:', float(np.abs(a - b).max()), '| clase igual:', int(a.argmax()) == int(b.argmax()))
assert np.abs(a - b).max() < 1e-4, 'La conversión no coincide con Keras'
import os; print('tamaño MB:', round(os.path.getsize(RUTA_SALIDA) / 1e6, 1))
