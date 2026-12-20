import { useState } from 'react';
import { calcularPrima, type DatosPrima, type ResultadoPrima } from '../../lib/prima';
import { ULTIMO_ANIO, valoresDe } from '../../lib/liquidacion';
import { SelectorAnio } from '../../components/SelectorAnio';
import { Alert, Field, PageHeader } from '../../components/ui';
import { CalcSharePrompt } from '../../components/CalcSharePrompt';
import { PrintButton } from '../../components/PrintButton';
import { CalculatorGuideLinks } from '../../components/CalculatorGuideLinks';
import { ComoSeCalcula } from '../../components/ComoSeCalcula';
import { AyudaLaboral } from '../../components/AyudaLaboral';

const pesos = (n: number) => '$' + n.toLocaleString('es-CO', {
  minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
});
const soloDigitos = (s: string) => s.replace(/\D/g, '');
const conMiles = (s: string) => (s ? Number(s).toLocaleString('es-CO') : '');
const meses = {
  primer: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'],
  segundo: ['Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
};
const modos = { promedio: 'Promedio mensual', total: 'Total del período', meses: 'Mes a mes' } as const;
type Modo = keyof typeof modos;

// El promedio puede venir con centavos. Nunca convertir «123,50» en «12.350».
function leerPromedio(valor: string) {
  const limpio = valor.trim().replace(/^\$\s*/, '');
  if (!limpio) return 0;
  if (/^\d+\.\d{1,2}$/.test(limpio)) return Number(limpio);
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(limpio)) return NaN;
  return Number(limpio.replaceAll('.', '').replace(',', '.'));
}

export default function PrimaPage() {
  const [salario, setSalario] = useState('');
  const [totalVariables, setTotalVariables] = useState('');
  const [promedioVariables, setPromedioVariables] = useState('');
  const [modo, setModo] = useState<Modo>('promedio');
  const [pagos, setPagos] = useState<Record<string, string>>({});
  const [dias, setDias] = useState('180');
  const [auxilio, setAuxilio] = useState<'auto' | 'si' | 'no'>('auto');
  const [semestre, setSemestre] = useState<'primer' | 'segundo'>('primer');
  const [anio, setAnio] = useState<number>(ULTIMO_ANIO);
  const [resultado, setResultado] = useState<ResultadoPrima | null>(null);
  const promedio = leerPromedio(promedioVariables);
  const filas = meses[semestre].map(mes => {
    const clave = `${anio}-${mes}`;
    return { mes, extras: clave + '-extras', bonos: clave + '-bonos' };
  });
  const totalMeses = filas.reduce((suma, f) => suma + Number(pagos[f.extras] || 0) + Number(pagos[f.bonos] || 0), 0);
  const acumulado = modo === 'meses' ? totalMeses : Number(totalVariables);
  const incompleto = modo === 'meses' && dias === '180' && filas.some(f => !pagos[f.extras] && !pagos[f.bonos]);

  function calcular(e: React.FormEvent) {
    e.preventDefault();
    if (modo === 'promedio' && !Number.isFinite(promedio)) return;
    const datos: DatosPrima = {
      salarioBase: Number(salario || 0),
      ...(modo === 'promedio' ? { promedioVariables: promedio } : { totalVariables: acumulado }),
      diasSemestre: Number(dias),
      incluyeAuxilioTransporte: auxilio === 'auto' ? undefined : auxilio === 'si',
    };
    if (datos.salarioBase <= 0 || !Number.isInteger(datos.diasSemestre) || datos.diasSemestre < 1 || datos.diasSemestre > 180) return;
    setResultado(calcularPrima(datos, semestre, valoresDe(anio)));
  }

  return (
    <div className="page py-10">
      <PageHeader title="Calculadora de Prima de Servicios" sharePath="/calculadoras/prima/">
        Estima tu prima de junio o diciembre con tu salario básico y el promedio mensual de pagos variables. Si solo tienes tus comprobantes, puedes sumar los valores mes a mes.
      </PageHeader>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form onSubmit={calcular} className="min-w-0 space-y-6" aria-label="Datos para el cálculo de prima">
          <fieldset>
            <legend className="label">Semestre a calcular</legend>
            <div className="mt-2 flex flex-wrap gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="semestre"
                  className="h-4 w-4 accent-teal"
                  checked={semestre === 'primer'}
                  onChange={() => { setSemestre('primer'); setResultado(null); }}
                />
                Primer semestre (enero a junio, se paga hasta el 30 de junio)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="semestre"
                  className="h-4 w-4 accent-teal"
                  checked={semestre === 'segundo'}
                  onChange={() => { setSemestre('segundo'); setResultado(null); }}
                />
                Segundo semestre (julio a diciembre, se paga hasta el 20 de diciembre)
              </label>
            </div>
          </fieldset>

          <SelectorAnio anio={anio} onChange={(a) => { setAnio(a); setResultado(null); }} />

          <Field
            label="Salario básico mensual (sin auxilio de transporte)"
            hint={`El mínimo de ${anio} es ${pesos(valoresDe(anio).salarioMinimo)}.`}
          >
            {(p) => (
              <input
                {...p}
                inputMode="numeric"
                required
                className="input"
                placeholder="$"
                value={conMiles(salario)}
                onChange={(e) => {
                  setSalario(soloDigitos(e.target.value));
                  setResultado(null);
                }}
              />
            )}
          </Field>

          <fieldset className="min-w-0">
            <legend className="label">¿Cómo quieres ingresar los pagos variables?</legend>
            <div className="mb-4 mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {(Object.keys(modos) as Modo[]).map(opcion => (
                <label key={opcion} className="flex items-center gap-2">
                  <input type="radio" name="modoVariables" className="h-4 w-4 accent-teal"
                    checked={modo === opcion} onChange={() => { setModo(opcion); setResultado(null); }} />
                  {modos[opcion]}
                </label>
              ))}
            </div>
            {modo === 'meses' ? (
              <div className="rounded-lg border border-line bg-mist p-3 sm:p-4">
                <p className="text-sm text-slate">Suma las dos quincenas de cada mes. Incluye en la primera columna las horas extra, los recargos y las comisiones. En la segunda, solo las bonificaciones salariales.</p>
                <div className="mt-3 grid grid-cols-[auto_1fr_1fr] items-center gap-2 text-xs sm:text-sm">
                  <strong>Mes</strong><strong>Extras y otros</strong><strong>Bonificaciones</strong>
                  {filas.map(f => (
                    <div key={f.mes} className="contents">
                      <span>{f.mes}</span>
                      {[f.extras, f.bonos].map(clave => (
                        <input key={clave} className="input min-w-0 px-2 text-right tabular-nums" inputMode="numeric"
                          aria-label={`${f.mes} · ${clave === f.extras ? 'Horas extra, recargos y comisiones' : 'Bonificaciones salariales'}`}
                          placeholder="$ 0" value={conMiles(pagos[clave])}
                          onChange={e => {
                            setPagos({ ...pagos, [clave]: soloDigitos(e.target.value) });
                            setResultado(null);
                          }} />
                      ))}
                    </div>
                  ))}
                </div>
                <p className="mt-3 flex justify-between gap-2 border-t border-line pt-3 text-sm font-semibold">
                  <span>Total del período</span><span>{pesos(totalMeses)}</span>
                </p>
                <p className="hint">Las casillas vacías cuentan como cero. Comprueba el corte de la última quincena con nómina.</p>
              </div>
            ) : (
              <Field
                label={modo === 'promedio' ? 'Promedio mensual de pagos variables' : 'Valor total de pagos variables del período'}
                optional
                hint={modo === 'promedio' ? 'Escribe el promedio de un mes. Se suma una sola vez a la base mensual.' : 'Suma los pagos variables de todos los días que vas a liquidar. Calcularemos el promedio mensual.'}
                error={modo === 'promedio' && !Number.isFinite(promedio) ? 'Escribe un importe en pesos, por ejemplo 250.000,50.' : undefined}
              >
                {p => (
                  <input {...p} key={modo} inputMode={modo === 'promedio' ? 'decimal' : 'numeric'}
                    className="input" placeholder="$ 0" maxLength={20}
                    value={modo === 'promedio' ? promedioVariables : conMiles(totalVariables)}
                    onChange={e => {
                      if (modo === 'promedio') setPromedioVariables(e.target.value);
                      else setTotalVariables(soloDigitos(e.target.value));
                      setResultado(null);
                    }}
                    onBlur={() => {
                      if (modo === 'promedio' && promedioVariables && Number.isFinite(promedio)) {
                        setPromedioVariables(promedio.toLocaleString('es-CO', { maximumFractionDigits: 2 }));
                      }
                    }} />
                )}
              </Field>
            )}
            <p className="hint">
              {modo !== 'meses' && 'Incluye horas extra, recargos, comisiones y bonificaciones que constituyan salario. '}
              El básico y el auxilio de transporte van aparte.
            </p>
          </fieldset>

          <Field
            label="¿Te corresponde auxilio de transporte?"
            hint="El modo automático usa el salario básico y el límite de dos salarios mínimos. Ajusta la opción si conoces tu situación real; no todos los trabajadores reciben este auxilio."
          >
            {(props) => (
              <select {...props} className="input" value={auxilio} onChange={(ev) => { setAuxilio(ev.target.value as 'auto' | 'si' | 'no'); setResultado(null); }}>
                <option value="auto">Calcular automáticamente según salario</option>
                <option value="si">Sí, incluir auxilio</option>
                <option value="no">No, excluir auxilio</option>
              </select>
            )}
          </Field>

          <Field
            label="Días laborados en el semestre"
            hint="180 días si trabajaste el semestre completo. Si ingresaste a mitad de período, pon los días proporcionales."
          >
            {(p) => (
              <input
                {...p}
                type="number"
                min="1"
                max="180"
                step="1"
                required
                className="input"
                value={dias}
                onChange={(e) => {
                  setDias(e.target.value);
                  setResultado(null);
                }}
              />
            )}
          </Field>

          <button type="submit" className="btn-primary px-6">Calcular prima</button>
        </form>

        <section id="resultado" tabIndex={-1} aria-live="polite" className="focus:outline-none">
          {resultado ? (
            <div className="folio p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4 text-sm text-slate">
                <div className="flex items-center gap-3">
                  <span>Prima estimada ({semestre === 'primer' ? '1.ᵉʳ semestre' : '2.º semestre'})</span>
                  <PrintButton />
                </div>
                <span>Límite de pago: {resultado.fechaLimitePago}</span>
              </div>

              <dl className="mt-6 space-y-3">
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-slate">Salario básico mensual</dt>
                  <dd className="tabular-nums">{pesos(Number(salario))}</dd>
                </div>
                {resultado.promedioVariables > 0 && (
                  <div className="flex justify-between gap-4 text-sm">
                    <dt className="text-slate">
                      Promedio mensual de pagos variables
                      {modo !== 'promedio' && (
                        <span className="mt-1 block text-xs">{pesos(acumulado)} del período × 30 ÷ {resultado.diasCalculados} días</span>
                      )}
                    </dt>
                    <dd className="tabular-nums">+{pesos(resultado.promedioVariables)}</dd>
                  </div>
                )}
                {resultado.auxilioTransporte > 0 && (
                  <div className="flex justify-between gap-4 text-sm">
                    <dt className="text-slate">Auxilio de transporte</dt>
                    <dd className="tabular-nums">+{pesos(resultado.auxilioTransporte)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 border-t border-line pt-3 text-sm">
                  <dt className="font-semibold">Base mensual para liquidar</dt>
                  <dd className="tabular-nums font-semibold">{pesos(resultado.basePrima)}</dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-slate">Días tenidos en cuenta</dt>
                  <dd className="tabular-nums">{resultado.diasCalculados} de 180 días</dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-2 border-ink pt-4">
                  <dt className="font-serif text-xl">Valor total de la prima</dt>
                  <dd className="font-serif text-3xl font-semibold tabular-nums text-teal-strong">{pesos(resultado.valorSinRedondear)}</dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                <p className="text-xs text-slate">Cálculo de la prima · {resultado.detalle}. {resultado.norma}.</p>
                {!Number.isInteger(resultado.valorSinRedondear) && (
                  <p className="text-sm text-slate">Al peso más cercano, <strong>{pesos(resultado.valorPrima)}</strong>. La prima se calcula sin redondear el promedio mensual.</p>
                )}
                {incompleto && (
                  <p className="text-sm text-slate">Hay meses sin importes. El cálculo de 180 días divide el acumulado entre seis aunque falten pagos por registrar.</p>
                )}
                <Alert tone="info" title="Plazo y obligatoriedad legal">
                  La prima de servicios equivale a un mes de salario por año trabajado (o proporcional) y no constituye salario.
                  Debe pagarse a más tardar el {resultado.fechaLimitePago}. Los trabajadores de servicio doméstico también tienen derecho (Ley 1788 de 2016).
                </Alert>
                <CalcSharePrompt
                  categoria="salario-y-pagos"
                  motivo="¿Tu empresa no te paga la prima a tiempo o no incluye los recargos?"
                  mensaje="Cuéntalo con un alias y ayuda a que otras personas conozcan el comportamiento de la empresa."
                />
              </div>
            </div>
          ) : (
            <div className="rounded-md bg-mist px-6 py-10 sm:px-8">
              <p className="font-serif text-2xl">Tu prima calculada aparecerá aquí</p>
              <p className="mt-2 max-w-prose text-slate">
                Ingresa tu salario y pulsa «Calcular prima». Verás una estimación y la fecha límite de pago; compárala con tu caso y los soportes de nómina.
              </p>
            </div>
          )}
        </section>
      </div>

      <AyudaLaboral path="/calculadoras/prima" />
      <ComoSeCalcula>
        <p>
          La prima de servicios equivale a un mes de salario por cada año trabajado y se paga en dos partes: la primera a más tardar el 30
          de junio y la segunda a más tardar el 20 de diciembre (art. 306 del CST). Esta calculadora estima la prima de un semestre.
        </p>
        <h3>La fórmula</h3>
        <p><strong>Prima = base × días trabajados en el semestre ÷ 360</strong></p>
        <ul>
          <li><strong>Base mensual.</strong> Suma el salario básico, el promedio mensual de pagos variables salariales y el auxilio de transporte cuando corresponda.</li>
          <li><strong>Pagos variables.</strong> Usa directamente el promedio mensual. Si ingresas totales, se multiplican por 30 y se dividen entre los días liquidados. Para 180 días equivale a dividir el total entre seis.</li>
          <li><strong>Días.</strong> Usa 180 por semestre completo. Si trabajaste una fracción, incluye solo los pagos y los días de esa fracción.</li>
          <li><strong>Auxilio de transporte.</strong> Revisa si te corresponde y ajusta la selección según tus comprobantes.</li>
        </ul>
        <h3>Ejemplo</h3>
        <p>
          Con el salario mínimo de 2026 ($1.750.905) y el auxilio de transporte ($249.095), la base es $2.000.000. Por un semestre completo:
          $2.000.000 × 180 ÷ 360 = $1.000.000.
        </p>
      </ComoSeCalcula>

      <CalculatorGuideLinks path="/calculadoras/prima" />
    </div>
  );
}
