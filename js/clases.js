// Nombres legibles para cada clase del modelo (las claves son las del archivo etiquetas.json).
export const NOMBRES = {
  'Pepper__bell___Bacterial_spot': { cultivo: 'Pimiento', estado: 'mancha bacteriana', sana: false },
  'Pepper__bell___healthy': { cultivo: 'Pimiento', estado: 'hoja sana', sana: true },
  'Potato___Early_blight': { cultivo: 'Papa', estado: 'tizón temprano', sana: false },
  'Potato___Late_blight': { cultivo: 'Papa', estado: 'tizón tardío', sana: false },
  'Potato___healthy': { cultivo: 'Papa', estado: 'hoja sana', sana: true },
  'Tomato_Bacterial_spot': { cultivo: 'Tomate', estado: 'mancha bacteriana', sana: false },
  'Tomato_Early_blight': { cultivo: 'Tomate', estado: 'tizón temprano', sana: false },
  'Tomato_Late_blight': { cultivo: 'Tomate', estado: 'tizón tardío', sana: false },
  'Tomato_Leaf_Mold': { cultivo: 'Tomate', estado: 'moho de la hoja', sana: false },
  'Tomato_Septoria_leaf_spot': { cultivo: 'Tomate', estado: 'mancha por Septoria', sana: false },
  'Tomato_Spider_mites_Two_spotted_spider_mite': { cultivo: 'Tomate', estado: 'ácaros (araña roja)', sana: false },
  'Tomato__Target_Spot': { cultivo: 'Tomate', estado: 'mancha concéntrica (Target spot)', sana: false },
  'Tomato__Tomato_YellowLeaf__Curl_Virus': { cultivo: 'Tomate', estado: 'virus del enrollamiento amarillo', sana: false },
  'Tomato__Tomato_mosaic_virus': { cultivo: 'Tomate', estado: 'virus del mosaico', sana: false },
  'Tomato_healthy': { cultivo: 'Tomate', estado: 'hoja sana', sana: true },
  'Otro_cultivo': { cultivo: 'Otro', estado: 'no es papa, tomate ni pimiento', sana: false, otro: true },
};
// Umbrales de decisión (sección 9.3 del informe), fijados antes de ver la prueba.
export const U_ACEPTA = 0.90;
export const U_RECHAZA = 0.70;
