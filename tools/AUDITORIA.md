# Auditoría del proyecto — Авто Изпит PRO (2026-12-25, versión 6.5)

Se repite con `node tools/auditoria.js`. Aquí se apunta TODO lo que falta, aunque nadie lo haya pedido. Actualizar en cada sesión.

## Comprobado y completo
- 1440 preguntas, igual que el banco oficial del 01.12.2026, todas con traducción y explicación.
- Tipo y ley: 1440 de 1440 (41 tipos, 50 leyes, 24 casos). Antes de la 5.5, solo 200 tenían familia.
- Imágenes propias: 863 de 863. Fotogramas de vídeo: 58 de 58.
- Botones, pantallas y archivos sin conexión: ninguno roto.
- Una sola traducción por pregunta en todas las copias.

- Explicaciones en un solo párrafo: 0 (quedaban 298; acabadas en la 5.7).

- Glosario, vocabulario y léxico: revisados enteros en la 5.8.

## Falta
1. **Leer a mano las 1440 preguntas con su imagen o vídeo:** HECHO en la 6.5 (0 pendientes). Una sola lectura: puede quedar algún fallo suelto. Regla clave por familias: tools/reglas.js (22 comprobaciones automáticas; las señaladas se leyeron y 9 se completaron).
2. **Explicaciones sin «EN BÚLGARO»:** HECHO en la 5.8 (0 pendientes). En 765 preguntas las palabras las eligió tools/bulgaro.py con un diccionario escrito a mano (tools/dic_bg.txt); al leer cada una, mejorarlas si hace falta.
3. **Vídeos:** 58 se piden a avtoizpit.com. Sin conexión se ve el fotograma, no el vídeo.
4. **Leyes con cifras del banco antiguo:** HECHO en la 5.7 (tools/medir.py). «Dónde están los puntos» sale de 200 exámenes, no del banco, y no se ha vuelto a medir.
5. **Leyes antiguas:** los 21 temas primeros no se han vuelto a contrastar artículo por artículo con la ley vigente. Los 29 nuevos, sí, donde citan artículo.
6. **Agentes encadenados** (Coach → Detector → Predictor → Adaptador): no están encadenados de verdad.
7. **Indicador de confianza:** los botones Seguro, Inseguro y Difícil necesitan revisión.
8. **Sin probar en el móvil de Guido:** la versión 6.5, la voz, la descarga de imágenes y la renovación de los 8 fotogramas cambiados.
9. **Leyes (data-leyes.js):** 92 tildes corregidas en la 6.0 (tools/tildes_leyes.py); puede quedar alguna suelta. Falta comprobar con su imagen lo que dice cada caso de sus preguntas.
10. **Archivos que ya no usa la app:** data-mrest.js (1,4 MB) e icon512.png.

## No comprobado en esta auditoría
- Cifras (data-cifras.js): leídas, coinciden con el banco. No contrastadas con la ley.
- Que el plan del Profesor sea el mejor posible.
