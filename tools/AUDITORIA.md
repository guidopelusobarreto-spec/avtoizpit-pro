# Auditoría del proyecto — Авто Изпит PRO (2026-12-25, versión 5.6)

Se repite con `node tools/auditoria.js`. Aquí se apunta TODO lo que falta, aunque nadie lo haya pedido. Actualizar en cada sesión.

## Comprobado y completo
- 1440 preguntas, igual que el banco oficial del 01.12.2026, todas con traducción y explicación.
- Tipo y ley: 1440 de 1440 (41 tipos, 50 leyes, 24 casos). Antes de la 5.5, solo 200 tenían familia.
- Imágenes propias: 863 de 863. Fotogramas de vídeo: 58 de 58.
- Botones, pantallas y archivos sin conexión: ninguno roto.
- Una sola traducción por pregunta en todas las copias.

## Falta
1. **Leer a mano 974 preguntas.** Solo han pasado controles automáticos.
   - 209 de 1 punto con la explicación en un solo párrafo: primero estas, son las que más fallan.
   - 765 con explicación ya estructurada: empezar por las de 3 puntos.
2. **Explicaciones sin el apartado «EN BÚLGARO» (palabras clave traducidas):** 972. Se añade al leerlas.
3. **Vídeos:** 58 se piden a avtoizpit.com. Sin conexión se ve el fotograma, no el vídeo.
4. **Leyes con cifras del banco antiguo:** «El semáforo léxico», «Cuántas casillas» y «Dónde están los puntos» se midieron con 1487 preguntas. Hay que volver a medir con 1440.
5. **Leyes antiguas:** los 21 temas primeros no se han vuelto a contrastar artículo por artículo con la ley vigente. Los 29 nuevos, sí, donde citan artículo.
6. **Agentes encadenados** (Coach → Detector → Predictor → Adaptador): no están encadenados de verdad.
7. **Indicador de confianza:** los botones Seguro, Inseguro y Difícil necesitan revisión.
8. **Sin probar en el móvil de Guido:** la versión 5.6, la voz y la descarga de imágenes.
9. **Archivos que ya no usa la app:** data-mrest.js (1,4 MB) e icon512.png.

## No comprobado en esta auditoría
- Léxico (data-lex.js), glosario, vocabulario y cifras: solo que las palabras sigan en el banco, no su traducción.
- Que el plan del Profesor sea el mejor posible.
