# Pendientes: lo que necesita datos de Martín o de Sebastián

Actualizado al terminar la Etapa 4 (8/12/2026). Cada punto dice quién lo tiene que definir.

## Para confirmar con Martín

- [ ] **A qué sistema corresponde cada precio publicado.** La web publicó el 27/11/2026: pintura $10.000, pintura y geotextil $15.000, membranas asfálticas $17.000 y membrana asfáltica con geotextil y pintura $20.000 por m² (mano de obra, techos vírgenes). En la app quedaron así: "Membranas asfálticas" → *Membrana asfáltica con aluminio* (garantía 5 años) y "con geotextil y pintura" → *Membrana con geotextil* (10 años). Confirmar.
- [ ] **Garantía de "Pintura y geotextil".** No está en el catálogo de garantías: hoy dice "Según el sistema".
- [ ] **Precios de los sistemas sin precio:** membrana cementicia flexible, inyección de capa aisladora y piletas. Y si la capa aisladora se cobra por metro lineal en lugar de m² (hoy todo se calcula por m²).
- [ ] **Techos que no son vírgenes** (con membrana vieja para retirar): ¿precio aparte por m² o se presupuesta a mano?
- [ ] **Tipo y estado del techo** (losa, chapa, teja; bueno, malo) hoy no cambian el precio. Si cobra distinto, ¿cuánto?
- [ ] **Validez del presupuesto:** el modelo en papel dice 7 días y el panel de la web usa 30. La app usa 7 (editable en Configuración → Presupuesto). Unificar.
- [ ] Alto de babeta habitual, tolerancia de m² antes de reajustar el precio y forma de pago estándar. Se cargan en Configuración; mientras la tolerancia esté vacía, el croquis dice "difiere más de __%".
- [ ] **Descuento del Plan (Cláusula 12) y la capa aisladora:** la app aplica el 50% a todos los sistemas menos la inyección de capa aisladora (es humedad de cimientos, no impermeabilización ni pintura exterior). Confirmar, y si las piletas entran.
- [ ] **Una fila por sector en la mano de obra:** cada sector se redondea a 0,5 m² por separado. Confirmar que Martín prefiere ver el detalle por sector y no una sola fila por sistema.
- [ ] 3 trabajos ya hechos con sus m² reales, para comparar con el medidor de la etapa 2.

## Para el contador

- [ ] **Condición fiscal y si corresponde discriminar IVA.** En Configuración quedaron vacíos: sin porcentaje, el presupuesto no suma IVA.

## Para Sebastián

- [ ] **Medidor → panel de AquaTech (15/12/2026):** "Pasar al panel" manda la medición al panel de la web. El descuento del Plan no se pasa como descuento (el panel lo aplica a toda la mano de obra y el plan excluye la capa aisladora): va como nota para que Martín lo ajuste. IVA tampoco se pasa. Confirmar con Martín si prefiere mandar el presupuesto desde el medidor o desde el panel, para no tener dos PDF distintos.
- [ ] **`01-contexto-negocio.md` dice "Precios por m²: NO hay"**, pero desde el 27/11/2026 están los 4 de arriba. Actualizarlo.
- [ ] **Notificaciones por email y push en Configuración:** son interruptores sin nada detrás (no se mandan mails ni avisos). Decidir si se sacan.
- [x] **Estados del proyecto:** ahora son borrador, enviado, aceptado y rechazado, con fecha. Los proyectos viejos se pasan solos (pendiente → borrador; en proceso y completado → aceptado, sin fecha de aceptado, así que no suman a "aceptados del mes").
- [ ] **Fotos en localStorage:** aunque se comprimen, unas 30 o 40 fotos llenan el espacio del navegador (y el borrador en carga también usa ese espacio). Evaluar IndexedDB cuando se sumen fotos por sector.
- [ ] **Finales de línea:** todo el repo usa CRLF. Conviene un `.gitattributes` para que npm y los editores no los cambien.

## Mapa del medidor (Etapa 2)

- [ ] **La ortofoto de IDECOR es de febrero de 2021** y cubre solo el Gran Córdoba. Construcciones posteriores no aparecen: en esos casos, modo manual o capa satelital de Esri. Revisar si IDECOR publica un vuelo más nuevo.
- [ ] **Esri World Imagery está programado pero apagado:** falta crear la cuenta en ArcGIS Location Platform (Sebastián), generar una clave restringida por dominio (referrer) y cargarla como `VITE_ESRI_API_KEY` en Netlify. Confirmar que el volumen de AquaTech entra en el cupo gratis y la atribución que piden.
- [ ] **Nominatim público no da garantías:** es un servicio comunitario, sin SLA, máximo 1 pedido por segundo y prohibido el autocompletado (la app lo respeta). Si se usa mucho o empieza a fallar, pasar a otro proveedor (Georef del Estado argentino, Google, etc.): la URL está en `src/services/geocodificador.js`. Si no encuentra, el usuario mueve el mapa a mano.
- [ ] **Parcelas de IDECOR:** se dibujan desde zoom 15. Licencia CC BY-SA 4.0 (atribución visible en el mapa). El croquis del PDF usa solo la ortofoto (sin parcelas) y lleva su atribución debajo de la imagen.
- [ ] **Probar en obra con Martín:** dibujar 3 techos ya medidos con cinta y comparar los m².

## Presupuesto y envío (Etapa 3)

- [ ] **Probar en un Android real:** que "Enviar por WhatsApp" abra la hoja de compartir con el PDF adjunto y que el PDF abra bien en Chrome y en el visor. En la compu se probó la alternativa (descarga + wa.me).
- [ ] **Imprimir el croquis en blanco y negro** y confirmar que se distinguen los sectores (número, relleno y rayado).
- [ ] **El PDF pesa ~200-400 KB** por la foto del croquis. Si WhatsApp o los clientes se quejan, bajar la calidad del JPEG en `src/services/croquis.js`.
- [ ] **El croquis llega hasta zoom 21:** en techos chicos la casa ocupa una parte de la foto. Más cerca, la ortofoto de 2021 se ve borrosa.
- [ ] **Teléfonos sin característica** (solo 7 dígitos) no arman el link de wa.me: se abre WhatsApp para elegir el contacto.

## App instalable (Etapa 4)

- [ ] **Instalarla en el celular de Martín** desde Chrome y probar en la obra: abrir sin señal, cargar un presupuesto, sacar una foto (que vuelva con lo cargado) y mandar el PDF.
- [ ] **El ícono es la "A" del logo en PNG ampliada** (el logo original mide 759 × 294 px). Si se ve borrosa en el celular, pedir el logo en SVG o en alta resolución.
- [ ] **Netlify:** confirmar que el deploy toma `public/_headers` (`sw.js` sin caché). Si no, las versiones nuevas tardan en llegar.
- [ ] **Play Store:** no por ahora (ver `05-instalable-android.md`). Si se decide, hace falta cuenta de Google Play, dominio propio y 12 testers durante 14 días.
- [ ] **Mapa sin señal:** solo anda en las zonas que ya se miraron con señal. Si hace falta, sumar un botón "Guardar mapa de esta zona" (revisar antes los términos de IDECOR).
