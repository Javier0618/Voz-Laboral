// Contenido común a React y al HTML que se puede leer antes de descargar la aplicación.
export const plazoFondo = 'En el régimen anualizado, las cesantías se consignan en el fondo antes del 15 de febrero del año siguiente.';
export const diaInhabil = 'La Superintendencia Financiera indica que, si el 14 cae en sábado, domingo o festivo, el plazo se traslada al siguiente día hábil. Confirma el calendario de recepción con tu fondo.';
export const alcancePensional = 'La sentencia C-264 de 2026 fijó el 1 de abril de 2027 para las disposiciones declaradas exequibles en el resolutivo primero. Las devueltas en el segundo dependen del trámite de subsanación.';

// La fecha de verificación es un día colombiano. La de edición es un instante.
const calendarioCO = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
export function etiquetaVerificacion({ updated_at, last_verified_at }) {
  const instante = Date.parse(updated_at);
  const edicion = updated_at?.length === 10 ? updated_at
    : Number.isFinite(instante) ? calendarioCO.format(instante) : '';
  return last_verified_at && edicion > last_verified_at.slice(0, 10)
    ? 'Verificación anterior a esta edición' : 'Última verificación registrada';
}

export const ayudas = {
  '/calculadoras/prima': {
    titulo: '¿Cómo obtengo mi promedio mensual?',
    textos: [
      'Suma los pagos salariales variables de ambas quincenas de cada mes. Incluye horas extra, recargos, comisiones y bonificaciones que remuneran tu trabajo. El básico y el auxilio de transporte se calculan aparte.',
      'Consulta con nómina cuáles bonificaciones constituyen salario y hasta qué fecha se incluyeron los pagos. Las bonificaciones ocasionales por mera liberalidad se excluyen. Si ya incluiste un pago en el promedio, cuéntalo una sola vez.',
      'Si acumulaste $600.000 en 180 días, el promedio es $100.000 al mes. Si acumulaste los mismos $600.000 en 90 días, el promedio es $200.000. En ambos casos esos pagos aportan $50.000 a la prima.',
    ],
    enlaces: [
      ['Código Sustantivo del Trabajo · artículos 127, 128 y 306', 'https://normograma.mintic.gov.co/mintic/compilacion/docs/codigo_sustantivo_trabajo.htm'],
      ['Ministerio de Justicia · salario base y cálculo proporcional', 'https://www.minjusticia.gov.co/programas-co/LegalApp/Paginas/Como-liquidar-un-contrato-de-trabajo.aspx'],
    ],
  },
  '/calculadoras/cesantias': {
    titulo: '¿Por qué los intereses cambian tanto si trabajaste medio año?',
    textos: [
      'En el cálculo anual, multiplica la base mensual por los días y divide entre 360. Luego multiplica esas cesantías por el 12 % y por la fracción del año trabajada.',
      'Ejemplo con base fija de $4.000.000, sin auxilio ni variables. En 360 días resultan $4.000.000 de cesantías y $480.000 de intereses. En 180 días son $2.000.000 y $120.000. Al reducirse a la mitad tanto el saldo como el tiempo, los intereses quedan en una cuarta parte.',
      'Si pactaste por escrito intereses mensuales, revisa el 1 % de la base mensual aplicable, incluido el auxilio cuando corresponda. En un mes completo del ejemplo son $40.000. La estimación anual no descuenta pagos previos. Evita sumar ambas modalidades.',
      diaInhabil,
    ],
    enlaces: [
      ['Ley 50 de 1990, artículo 99', 'https://apps.procuraduria.gov.co/Normograma/compilacion/docs/ley_0050_1990.htm'],
      ['Superintendencia Financiera · plazo de consignación', 'https://www.superfinanciera.gov.co/preguntas-frecuentes/19/19-pensiones-cesantias-y-fiduciarias/'],
      ['Ministerio de Justicia · cálculo proporcional', 'https://www.minjusticia.gov.co/programas-co/LegalApp/Paginas/Como-liquidar-un-contrato-de-trabajo.aspx'],
      ['Ley 2466 de 2025, artículo 64 · intereses mensuales (PDF)', 'https://dapre.presidencia.gov.co/normativa/normativa/LEY%202466%20DEL%2025%20DE%20JUNIO%20DE%202025.pdf#page=39'],
    ],
  },
  '/calculadoras/vigilantes': {
    titulo: 'Un turno que termina en festivo',
    textos: [
      'Compara dos turnos de 18:00 a 06:00 en diciembre de 2026. Usa el mismo salario y descanso semanal el domingo, sin pausas descontables en este ejemplo.',
      'Del lunes 7 al martes 8 transcurren seis horas antes de medianoche y seis durante el festivo del 8 de diciembre. Del lunes 14 al martes 15 también transcurren doce horas, pero ninguna corresponde al festivo.',
      'Comprueba primero las fechas de entrada y salida. Después compara las horas nocturnas, festivas y extra del desglose con tu desprendible. La distribución por fecha por sí sola no determina el importe del pago.',
    ],
    enlaces: [
      ['Banco de la República · 8 de diciembre de 2026', 'https://www.banrep.gov.co/es/feriado-bancario/inmaculada-concepcion-2026'],
      ['Guía de jornada, horas extra y recargos', '/derechos/jornada-horas-extra-y-recargos/'],
    ],
  },
  '/calculadoras/por-dias': {
    titulo: '¿Marco días calendario o jornadas trabajadas?',
    textos: [
      'Si trabajaste el lunes 7, el miércoles 9 y el viernes 11 de diciembre de 2026, selecciona esas tres fechas. Los cinco días que van del lunes al viernes no equivalen a cinco jornadas trabajadas.',
      'Con un valor acordado de $90.000 por jornada, la cuenta básica es 3 × $90.000 = $270.000. Es una referencia para comprobar el importe base, antes de otros conceptos. Revisa por separado el transporte, los recargos y las deducciones.',
      'Si recibes un pago semanal, verifica qué días y conceptos incluye antes de escribirlo en la casilla del valor diario.',
    ],
    enlaces: [['Consultar las reglas del pago del salario', '/derechos/pago-del-salario/']],
  },
  '/herramientas/cartas/solicitud-de-vacaciones': {
    titulo: 'Modelo breve de solicitud de vacaciones',
    textos: [
      'Estimado equipo de Talento Humano,',
      'Solicito programar mis vacaciones desde el [fecha de inicio] hasta el [último día solicitado]. Según mi turno, propongo reintegrarme el [fecha de regreso]. Agradezco que me confirmen por escrito las fechas aprobadas, los días que se descontarán y el saldo restante.',
      'Gracias, [nombre y área].',
      'Antes de enviar, comprueba tu próximo turno y sustituye los campos entre corchetes. Evita incluir datos personales innecesarios. Guarda una copia de la solicitud y la respuesta.',
    ],
    enlaces: [['Qué revisar antes de pedir vacaciones', '/derechos/vacaciones/']],
  },
  '/compartir': {
    titulo: 'Antes de contar tu experiencia',
    textos: [
      'Describe lo que viviste de primera mano. Indica el periodo aproximado, qué ocurrió y cómo se resolvió. Evita nombres de compañeros, identificaciones, teléfonos y datos que permitan reconocer a otras personas.',
      'La moderación revisa el cumplimiento de las reglas. Si compartes sin crear una cuenta, conserva el enlace privado de seguimiento para consultar el estado de tu aporte.',
    ],
    enlaces: [['Reglas de publicación', '/politicas/reglas/'], ['Consultar las guías laborales', '/derechos/']],
  },
};
