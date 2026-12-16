# 01. Contexto del negocio (datos reales de AquaTech)

Todo lo que está acá fue confirmado por sebastian, que lleva el marketing y la web de AquaTech.
**Si un dato no está en este archivo, no existe todavía: dejalo vacío y configurable.**

## Empresa

| Dato | Valor |
| --- | --- |
| Nombre | AquaTech Solutions |
| Lema | "Impermeabilizaciones que perduran" |
| Dueño / quien firma | Martín Emiliano Nieto |
| Rubro | Impermeabilización de techos, terrazas, humedad de cimientos, filtraciones, tanques y piletas. También pintura y mantenimiento general. |
| Zona | Córdoba Capital y alrededores (Argentina). Trabaja a domicilio, no tiene local. **No mostrar dirección.** |
| WhatsApp | 351 613-4658 · link `https://wa.me/5493516134658` |
| Instagram | @aqua.tech.solutions |
| Web | https://aquatechsolutions.com.ar/ |
| Experiencia | Trabaja desde 2008, más de 15.000 m² hechos |
| Logo | `assets/logo-negro.png` (fondo claro) y `assets/logo-blanco.png` (fondo oscuro). Negro/gris. |

## Sistemas y garantías escritas (catálogo real)

Reemplazan por completo el catálogo actual de `calculations.js`.

| Sistema | Garantía escrita |
| --- | --- |
| Pintura | 2 años |
| Membrana con aluminio | 5 años |
| Membrana con geotextil | 10 años (extensión de garantía haciendo mantenimiento) |
| Membrana cementicia flexible | 15 a 25 años |
| Inyección de capa aisladora (humedad de cimientos) | 10 a 15 años |
| Impermeabilización cementicia de piletas | 25 años |

- Cuando hay un rango ("15 a 25"), el valor exacto lo elige Martín en cada presupuesto.
- **Precios por m²: NO hay.** Campo editable en Configuración, vacío por defecto. La app no puede calcular un total si falta el precio: tiene que pedirlo.
- Rendimientos de material por m²: no confirmados. Campo opcional editable.

## Presupuesto actual (papel)

Modelo en `assets/Presupuesto-modelo-actual.pdf`. Estructura que hay que respetar:

- N° de presupuesto, fecha, **válido por 7 días**.
- Cliente, teléfono, dirección de la obra, "Cliente del Plan: Sí (vivienda N°) / No".
- Trabajo a realizar (texto).
- **Mano de obra**: detalle, cantidad (m² o unidades), precio unitario, subtotal.
- Descuento Plan de Mantenimiento 50% (solo impermeabilización y pintura exterior, Cláusula 12 del contrato del plan). Se aplica solo si el cliente es del plan.
- **Materiales**: detalle, cantidad, precio unitario, subtotal. Van separados de la mano de obra.
- Total del presupuesto, plazo estimado, garantía (años o días según el sistema), forma de pago, inicio estimado.
- Texto fijo: "El trabajo se hace solo con la aprobación por escrito del Cliente (firma abajo, WhatsApp o email). Los materiales pasan a ser del Cliente cuando se pagan. Precios con factura, para la condición fiscal actual del Prestador."
- Pie: "Martín Emiliano Nieto · AquaTech Solutions · WhatsApp 351 613-4658" y firma del cliente.

## Pendiente de confirmar (no inventar)

- Condición fiscal (probablemente monotributo) y si corresponde discriminar IVA: lo define el contador.
- Precio por m² de cada sistema y forma de cobrar materiales.
- Alto de babeta habitual sobre parapetos (la especificación usa 0,30 m como valor editable).
- Tolerancia de diferencia entre m² estimados y medidos en obra antes de reajustar precio.
- Forma de pago estándar.

## Métricas que importan

Consultas por WhatsApp y trabajos cerrados. Por eso el estado del presupuesto (enviado / aceptado / rechazado) es útil.
