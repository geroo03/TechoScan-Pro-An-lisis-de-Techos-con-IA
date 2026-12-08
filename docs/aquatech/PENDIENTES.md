# Pendientes: lo que necesita datos de Martín o de Sebastián

Actualizado al terminar la Etapa 1 (3/12/2026). Cada punto dice quién lo tiene que definir.

## Para confirmar con Martín

- [ ] **A qué sistema corresponde cada precio publicado.** La web publicó el 27/11/2026: pintura $10.000, pintura y geotextil $15.000, membranas asfálticas $17.000 y membrana asfáltica con geotextil y pintura $20.000 por m² (mano de obra, techos vírgenes). En la app quedaron así: "Membranas asfálticas" → *Membrana asfáltica con aluminio* (garantía 5 años) y "con geotextil y pintura" → *Membrana con geotextil* (10 años). Confirmar.
- [ ] **Garantía de "Pintura y geotextil".** No está en el catálogo de garantías: hoy dice "Según el sistema".
- [ ] **Precios de los sistemas sin precio:** membrana cementicia flexible, inyección de capa aisladora y piletas. Y si la capa aisladora se cobra por metro lineal en lugar de m² (hoy todo se calcula por m²).
- [ ] **Techos que no son vírgenes** (con membrana vieja para retirar): ¿precio aparte por m² o se presupuesta a mano?
- [ ] **Tipo y estado del techo** (losa, chapa, teja; bueno, malo) hoy no cambian el precio. Si cobra distinto, ¿cuánto?
- [ ] **Validez del presupuesto:** el modelo en papel dice 7 días y el panel de la web usa 30. Unificar.
- [ ] Alto de babeta habitual, tolerancia de m² antes de reajustar el precio y forma de pago estándar (ya listados en `01-contexto-negocio.md`, se necesitan para las etapas 2 y 3).
- [ ] 3 trabajos ya hechos con sus m² reales, para comparar con el medidor de la etapa 2.

## Para el contador

- [ ] **Condición fiscal y si corresponde discriminar IVA.** En Configuración quedaron vacíos: sin porcentaje, el presupuesto no suma IVA.

## Para Sebastián

- [ ] **`01-contexto-negocio.md` dice "Precios por m²: NO hay"**, pero desde el 27/11/2026 están los 4 de arriba. Actualizarlo.
- [ ] **Notificaciones por email y push en Configuración:** son interruptores sin nada detrás (no se mandan mails ni avisos). Decidir si se sacan.
- [ ] **Estados del proyecto:** hoy son pendiente, en proceso y completado. La etapa 3 los cambia a borrador, enviado, aceptado y rechazado (`04-presupuesto-y-contrato.md`).
- [ ] **Fotos en localStorage:** aunque se comprimen, unas 30 o 40 fotos llenan el espacio del navegador. Evaluar IndexedDB cuando se sumen fotos por sector.
- [ ] **Finales de línea:** todo el repo usa CRLF. Conviene un `.gitattributes` para que npm y los editores no los cambien.

## Mapa del medidor (Etapa 2)

- [ ] **La ortofoto de IDECOR es de febrero de 2021** y cubre solo el Gran Córdoba. Construcciones posteriores no aparecen: en esos casos, modo manual o capa satelital de Esri. Revisar si IDECOR publica un vuelo más nuevo.
- [ ] **Esri World Imagery está programado pero apagado:** falta crear la cuenta en ArcGIS Location Platform (Sebastián), generar una clave restringida por dominio (referrer) y cargarla como `VITE_ESRI_API_KEY` en Netlify. Confirmar que el volumen de AquaTech entra en el cupo gratis y la atribución que piden.
- [ ] **Nominatim público no da garantías:** es un servicio comunitario, sin SLA, máximo 1 pedido por segundo y prohibido el autocompletado (la app lo respeta). Si se usa mucho o empieza a fallar, pasar a otro proveedor (Georef del Estado argentino, Google, etc.): la URL está en `src/services/geocodificador.js`. Si no encuentra, el usuario mueve el mapa a mano.
- [ ] **Parcelas de IDECOR:** se dibujan desde zoom 15. Licencia CC BY-SA 4.0 (atribución visible en el mapa). Cuando la vista del mapa vaya al PDF (etapa 3), la atribución tiene que ir también ahí.
- [ ] **Probar en obra con Martín:** dibujar 3 techos ya medidos con cinta y comparar los m².
