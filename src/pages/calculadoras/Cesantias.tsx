import { plazoFondo, diaInhabil } from '../../lib/ayudaLaboral.mjs';
import { AyudaLaboral } from '../../components/AyudaLaboral';
import { useState } from 'react';
import { calcularCesantias, type DatosCesantias, type ResultadoCesantias } from '../../lib/cesantias';
import { ULTIMO_ANIO, valoresDe } from '../../lib/liquidacion';
import { SelectorAnio } from '../../components/SelectorAnio';
import { Alert, Field, PageHeader } from '../../components/ui';
import { CalcSharePrompt } from '../../components/CalcSharePrompt';
import { PrintButton } from '../../components/PrintButton';
import { CalculatorGuideLinks } from '../../components/CalculatorGuideLinks';
import { ComoSeCalcula } from '../../components/ComoSeCalcula';

const pesos = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;
const soloDigitos = (s: string) => s.replace(/\D/g, '');
const conMiles = (s: string) => (s ? Number(s).toLocaleString('es-CO') : '');

export default function CesantiasPage() {
  const [salario, setSalario] = useState('');
  const [variables, setVariables] = useState('');
  const [dias, setDias] = useState('360');
  const [auxilio, setAuxilio] = useState<'auto' | 'si' | 'no'>('auto');
  const [anio, setAnio] = useState<number>(ULTIMO_ANIO);
  const [resultado, setResultado] = useState<ResultadoCesantias | null>(null);

  function calcular(e: React.FormEvent) {
    e.preventDefault();
    const datos: DatosCesantias = {
      salarioBase: Number(salario || 0),
      promedioVariables: Number(variables || 0),
      diasTrabajadosAnio: Number(dias),
      incluyeAuxilioTransporte: auxilio === 'auto' ? undefined : auxilio === 'si',
    };
    if (datos.salarioBase <= 0 || !Number.isInteger(datos.diasTrabajadosAnio) || datos.diasTrabajadosAnio < 1 || datos.diasTrabajadosAnio > 360) return;
    setResultado(calcularCesantias(datos, valoresDe(anio)));
  }

  return (
    <div className="page py-10">
      <PageHeader title="Calculadora de Cesantías e Intereses de Cesantías" sharePath="/calculadoras/cesantias/">
        {plazoFondo} {diaInhabil}
      </PageHeader>
      <p className="mt-4 max-w-prose text-sm leading-6 text-slate">
        Esta estimación supone un contrato que continúa y pago anual de intereses. Si acordaste por escrito recibirlos cada mes,
        comprueba los abonos de nómina antes de comparar. <a className="btn-link" href="#ejemplo-cesantias">Ver ejemplo y fuentes</a>
      </p>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form onSubmit={calcular} className="min-w-0 space-y-6" aria-label="Datos para el cálculo de cesantías">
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

          <Field
            label="Promedio mensual de horas extra, recargos y comisiones en el año"
            optional
            hint="Promedio de ingresos variables recibidos durante el año."
          >
            {(p) => (
              <input
                {...p}
                inputMode="numeric"
                className="input"
                placeholder="$ 0"
                value={conMiles(variables)}
                onChange={(e) => {
                  setVariables(soloDigitos(e.target.value));
                  setResultado(null);
                }}
              />
            )}
          </Field>

          <Field
            label="¿Te corresponde auxilio de transporte?"
            hint="El cálculo automático supone que corresponde si el salario básico no supera dos mínimos. Puedes modificarlo cuando tengas información de tu caso."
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
            label="Días laborados en el año (hasta 360)"
            hint="360 días para el año completo; si ingresaste durante el año, ingresa los días proporcionales."
          >
            {(p) => (
              <input
                {...p}
                type="number"
                min="1"
                max="360"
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

          <button type="submit" className="btn-primary px-6">Calcular cesantías</button>
        </form>

        <section id="resultado" tabIndex={-1} aria-live="polite" className="focus:outline-none">
          {resultado ? (
            <div className="folio p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4 text-sm text-slate">
                <div className="flex items-center gap-3">
                  <span>Cesantías e Intereses</span>
                  <PrintButton />
                </div>
                <span>Días calculados: {resultado.diasTrabajados}</span>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex justify-between gap-4 text-sm border-b border-line pb-2">
                  <span className="text-slate">Base de liquidación</span>
                  <span className="tabular-nums font-semibold">{pesos(resultado.baseCalculo)}</span>
                </div>

                <div className="rounded-lg bg-mist p-4 space-y-3">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="font-semibold text-ink">Cesantías al fondo</p>
                      <span className="font-serif text-2xl font-semibold tabular-nums text-navy">{pesos(resultado.cesantias)}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate">{resultado.fechaLimiteFondo}</p>
                  </div>

                  <div className="border-t border-line pt-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="font-semibold text-ink">Intereses en nómina</p>
                      <span className="font-serif text-2xl font-semibold tabular-nums text-teal-strong">{pesos(resultado.interesesCesantias)}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate">{resultado.fechaLimiteIntereses}</p>
                  </div>
                </div>

                <dl className="border-t-2 border-ink pt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <dt className="font-serif text-xl">Suma de ambos conceptos</dt>
                  <dd className="font-serif text-3xl font-semibold tabular-nums">{pesos(resultado.total)}</dd>
                </dl>
              </div>

              <div className="mt-6 space-y-3">
                <p className="text-sm text-slate">Compara el primer importe con el extracto del fondo y el segundo con tu nómina. Si recibes intereses mensuales, comprueba los abonos antes de interpretar el total.</p>
                <Alert tone="info" title="Si no aparece la consignación">
                  Pide el comprobante y verifica con el fondo cuándo se recibió. El artículo 99 contempla una indemnización por mora.
                  Una diferencia entre la fecha de consignación y la de registro en el extracto no basta para concluir que hubo retraso.
                </Alert>
                <CalcSharePrompt
                  categoria="salario-y-pagos"
                  motivo="¿Tu empresa no te consignó las cesantías o no te pagó los intereses?"
                  mensaje="Si quieres, comparte tu experiencia. Evita publicar datos personales."
                />
              </div>
            </div>
          ) : (
            <div className="rounded-md bg-mist px-6 py-10 sm:px-8">
              <p className="font-serif text-2xl">Tu resultado aparecerá aquí</p>
              <p className="mt-2 max-w-prose text-slate">
                Ingresa el salario y los días del periodo para estimar por separado las cesantías y los intereses anuales.
              </p>
            </div>
          )}
        </section>
      </div>

      <div id="ejemplo-cesantias" className="scroll-mt-6"><AyudaLaboral path="/calculadoras/cesantias" /></div>
      <ComoSeCalcula>
        <p>
          Las cesantías equivalen a un mes de salario por cada año trabajado (art. 249 del CST). Sobre ellas, el empleador te debe intereses
          del 12 % anual (Ley 52 de 1975).
        </p>
        <h3>Las fórmulas</h3>
        <p><strong>Cesantías = base × días trabajados en el año ÷ 360</strong></p>
        <p><strong>Intereses = cesantías × días trabajados × 12 % ÷ 360</strong></p>
        <ul>
          <li><strong>Base:</strong> salario y pagos variables salariales; el auxilio se incluye cuando legalmente corresponde. Si el modo automático no refleja tu caso, cambia la selección.</li>
          <li><strong>Días:</strong> hasta 360 por año. Si no trabajaste el año completo, el cálculo es proporcional.</li>
        </ul>
        <h3>Fechas</h3>
        <ul>
          <li>Con pago anual y contrato vigente, revisa los intereses en la nómina de enero del año siguiente.</li>
          <li>{plazoFondo} (Ley 50 de 1990, art. 99.3). {diaInhabil}</li>
        </ul>
        <h3>Ejemplo</h3>
        <p>
          Con una base ilustrativa de $2.000.000 y el año completo, el resultado es de cesantías de $2.000.000 e
          intereses de $2.000.000 × 360 × 12 % ÷ 360 = $240.000.
        </p>
      </ComoSeCalcula>

      <CalculatorGuideLinks path="/calculadoras/cesantias" />
    </div>
  );
}
