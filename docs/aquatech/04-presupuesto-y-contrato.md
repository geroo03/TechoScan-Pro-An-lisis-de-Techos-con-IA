# 04. Presupuesto, croquis y contrato

## Objetivo

Del medidor sale un PDF que Martín manda al cliente. Ese PDF tiene el **presupuesto** con el mismo
formato que el modelo en papel (`assets/Presupuesto-modelo-actual.pdf`) y, en otra hoja, el
**croquis del área a tratar**. Si el cliente acepta, el croquis firmado va como anexo del contrato.
El croquis deja claro qué sectores entran, que es lo que evita discusiones de "esto también entraba".

## Hoja 1: Presupuesto

Respetar las secciones de `01-contexto-negocio.md` → "Presupuesto actual":

- Encabezado con logo negro, "Presupuesto de trabajo", N° correlativo, fecha y "Válido por 7 días".
- Cliente, teléfono, dirección de la obra, "Cliente del Plan" sí/no y número de vivienda.
- Trabajo a realizar: generado de los sectores incluidos ("Sector 1 - Losa principal: membrana con geotextil").
- **Mano de obra**: una fila por sector incluido con cantidad = m² con margen, precio unitario del sistema y subtotal.
- Descuento Plan de Mantenimiento 50%: solo si el cliente es del plan, solo sobre impermeabilización y pintura exterior. Texto: "Descuento Plan de Mantenimiento 50% (solo impermeabilización y pintura exterior, Cláusula 12)".
- **Materiales**: tabla aparte. Cantidad y precio editables. No calcular material automático si no hay rendimiento cargado.
- Total, plazo estimado, garantía (del sistema elegido, en años), forma de pago, inicio estimado.
- Texto legal fijo y pie con firma, tal cual el modelo.
- Si falta un precio, el PDF no se genera: la app avisa qué falta.

## Hoja 2: Croquis del área a tratar

- Imagen del mapa con los sectores numerados y coloreados. Los incluidos van con relleno y los excluidos rayados o grises, con leyenda.
- Tabla: N° y nombre del sector, incluido sí/no, m² en planta, inclinación, babeta, m² con margen.
- Dirección, fecha y atribuciones: "Fuente parcelas: IDECOR (CC BY-SA 4.0)" e "Imágenes © proveedor".
- Leyenda, con el porcentaje que corresponda: "Los m² son estimados con un margen de 20% a favor. El trabajo comprende solo los sectores marcados como incluidos. Si la medición final en obra difiere más de __% se ajusta el precio de común acuerdo." El % queda en blanco hasta que Martín lo defina.
- Espacio para firma y aclaración del cliente y de Martín.
- Debe imprimirse bien en A4 blanco y negro: diferenciar sectores también por número y trama, no solo por color.

## Envío

- Botón "Enviar por WhatsApp": usar la Web Share API para compartir el PDF si el celular lo permite. Si no, descargarlo y abrir `https://wa.me/<telefono del cliente>?text=...` con un texto corto.
- Estado del presupuesto: borrador, enviado, aceptado o rechazado, con fecha. Mostrar en el Dashboard cuántos se aceptaron en el mes.

## Contrato

La app no genera el contrato. El contrato del Plan de Mantenimiento y sus anexos ya existen aparte.
Lo que sí hace es que el croquis (hoja 2) pueda imprimirse solo, como "Anexo: croquis del área a tratar".
La cláusula del contrato que lo referencia la revisa un abogado: **no redactes cláusulas legales**.

## Criterios de aceptación

- [ ] Con 2 sectores (uno incluido y otro no), el PDF muestra los dos en el croquis y cobra solo el incluido.
- [ ] Con "Cliente del Plan = sí", el descuento del 50% se aplica solo a la mano de obra de impermeabilización y pintura exterior.
- [ ] Sin precio cargado, no se genera el PDF y se indica el campo faltante.
- [ ] El PDF abre bien en Android (Chrome y visor de PDF) y se puede compartir por WhatsApp.
