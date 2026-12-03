# Revisión editorial: cesantías y festivos del calendario laboral 2027

Propuesta para revisión humana antes de actualizar las guías vigentes en Moderación. No cambia los slugs ni las fechas de publicación originales.

## Fuentes oficiales

- [Superintendencia Financiera, Circular Externa 14 de 2022, numeral 1.4.2](https://cancilleria.gov.co/normograma/compilacion/docs/circular_superfinanciera_0014_2022.htm). Regla del plazo de consignación anual al fondo cuando el 14 de febrero no es hábil. [Preguntas frecuentes de la SFC](https://www.superfinanciera.gov.co/preguntas-frecuentes/19/19-pensiones-cesantias-y-fiduciarias/).
- [Ley 2578 de 2026, artículo 6](https://lector.ramajudicial.gov.co/SIDN/NORMATIVA/TEXTOS_COMPLETOS/7_LEYES/LEYES%202026/Ley%202578%20de%202026.pdf). El festivo de Nuestra Señora del Rosario de Chiquinquirá se observa el lunes siguiente cuando el 9 de julio no es lunes. El Banco de la República confirma el [12 de julio de 2027](https://www.banrep.gov.co/es/feriado-bancario/virgen-chiquinquira-2027) y [el 13 de julio de 2026](https://www.banrep.gov.co/sites/default/files/reglamentacion/archivos/0203-2026-GE.pdf).

## Calendario laboral 2027 (`calendario-laboral-del-ano`)

**Resumen:** Calendario laboral 2027 en Colombia: cesantías hasta el 15 de febrero, fechas de prima y dotación, y los 19 festivos nacionales.

**Entradilla:** El lunes 15 de febrero de 2027 vence el plazo para que tu empleador consigne en el fondo las cesantías de 2026, si estás en el régimen anualizado. La fecha habitual es el 14, pero este año cae domingo y la Superintendencia Financiera indica que el plazo pasa al siguiente día hábil. Los intereses son un pago aparte: te los paga directamente tu empleador en enero.

**Encabezado:** «15 de febrero: último día para consignar tus cesantías». En el cuerpo, conserva la referencia al artículo 99 de la Ley 50 de 1990 y enlaza el numeral 1.4.2 de la circular al explicar el traslado. Cambia «Si en febrero las cesantías no aparecen» por «Si pasa el plazo y las cesantías no aparecen en tu fondo, pide a tu empleador el comprobante de consignación». Si se menciona la sanción, no presentarla como automática.

**Fechas de un vistazo:** No dejar la infografía actual con la fecha anterior. Sustituirla por una lista que se pueda leer y copiar, o cargar un gráfico actualizado con el mismo texto alternativo:

- 31 de enero: intereses de cesantías, pagados directamente al trabajador.
- Lunes 15 de febrero: consignación anual de cesantías al fondo.
- 30 de abril: primera entrega de dotación.
- 30 de junio: prima del primer semestre.
- 1 de julio: último incremento previsto del recargo por trabajar en día de descanso obligatorio o festivo.
- Lunes 12 de julio: festivo de Nuestra Señora del Rosario de Chiquinquirá.
- 31 de agosto: segunda entrega de dotación.
- 20 de diciembre: prima del segundo semestre y tercera entrega de dotación.

**Festivos:** Cambiar 18 por **19** en el resumen, el cuerpo y la respuesta a «¿Cuántos festivos hay en Colombia en 2027?». En julio: lunes 5 (San Pedro y San Pablo), lunes 12 (Nuestra Señora del Rosario de Chiquinquirá, trasladado del viernes 9) y martes 20 (Independencia). Los tres festivos de sábado no cambian.

**FAQ:** «Las cesantías de 2026 se consignan al fondo hasta el lunes 15 de febrero de 2027 bajo el régimen anualizado. Como el 14 cae domingo, el plazo pasa al siguiente día hábil. Los intereses son un pago directo del empleador durante enero».

## Cesantías e intereses (`cesantias-e-intereses`)

**Resumen:** Las cesantías de 2026 se consignan al fondo hasta el lunes 15 de febrero de 2027 bajo el régimen anualizado. Los intereses se pagan directamente al trabajador en enero.

**Entradilla:** Si tu contrato sigue vigente y estás en el régimen anualizado, tu empleador tiene hasta el lunes 15 de febrero de 2027 para consignar en tu fondo las cesantías de 2026. El 14 cae domingo, así que el plazo se corre al siguiente día hábil. Los intereses no van al fondo: te los paga directamente tu empleador en enero.

- En «Qué dice la ley», distinguir la liquidación del 31 de diciembre de la consignación anual el año siguiente.
- En «Cuándo pagan las cesantías en 2027» y en la FAQ, poner «lunes 15 de febrero de 2027» y enlazar el numeral 1.4.2 de la circular. Mantener la fecha de intereses aparte. No aplicar este plazo a los saldos que se pagan al terminar el contrato.
- En «Qué pasa si no te consignan las cesantías», hablar de la consignación «fuera del plazo aplicable», no de un corte fijo «antes del 15» cuando hay traslado. Mantener el párrafo que distingue reclamar la sanción de un pago automático.
- En «Qué puedes hacer», cambiar «Revisa tu fondo después del 14 de febrero» por «Revisa tu fondo una vez vencido el plazo». No confundir la fecha límite de la consignación con la fecha en que la app del fondo muestra el abono.

## Comprobaciones después del despliegue

- En el calendario interactivo, elegir 2027: lunes 15 de febrero para el depósito y lunes 12 de julio para Chiquinquirá, sin eventos incorrectos el 14 de febrero o el 9 de julio.
- Comprobar el archivo `.ics` y el enlace de Google Calendar: evento de día completo de cesantías el 15, Chiquinquirá el 12. Verificar también julio de 2026 en el cálculo de turnos.
- Revisar el resumen que se muestra en la guía y en prerender/JSON-LD, el texto de la calculadora, el diagnóstico y el quiz. Comprobar que las fechas que el usuario descarga coincidan con las dos guías.
