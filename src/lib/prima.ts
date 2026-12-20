// Motor de cálculo de Prima de Servicios (CST, art. 306).
import { VALORES_2026 } from './liquidacion';

export type DatosPrima = {
  salarioBase: number;
  diasSemestre: number;
  incluyeAuxilioTransporte?: boolean;
} & (
  | { totalVariables: number; promedioVariables?: never }
  | { promedioVariables: number; totalVariables?: never }
);

export interface ResultadoPrima {
  basePrima: number;
  promedioVariables: number;
  auxilioTransporte: number;
  diasCalculados: number;
  valorSinRedondear: number;
  valorPrima: number;
  norma: string;
  detalle: string;
  fechaLimitePago: string;
}

export function calcularPrima(d: DatosPrima, semestre: 'primer' | 'segundo' = 'primer', v: { salarioMinimo: number; auxilioTransporte: number } = VALORES_2026): ResultadoPrima {
  const dias = Math.max(0, Math.min(180, d.diasSemestre));
  // Un promedio mensual ya está listo para sumarse al básico. Solo se
  // convierte el acumulado del período, con meses de 30 días.
  const promedioVariables = d.totalVariables === undefined
    ? d.promedioVariables
    : dias > 0 ? d.totalVariables * 30 / dias : 0;
  const tieneDerechoAuxilio = d.incluyeAuxilioTransporte ?? (d.salarioBase <= 2 * v.salarioMinimo);
  const auxilio = tieneDerechoAuxilio ? v.auxilioTransporte : 0;
  const basePrima = d.salarioBase + promedioVariables + auxilio;

  // Mantener la precisión del total original al prorratear meses parciales.
  const variablesPonderadas = d.totalVariables === undefined ? promedioVariables * dias : d.totalVariables * 30;
  const valorSinRedondear = dias > 0 ? ((d.salarioBase + auxilio) * dias + variablesPonderadas) / 360 : 0;
  const fechaLimitePago = semestre === 'primer' ? '30 de junio' : '20 de diciembre';
  const factores = [d.salarioBase, promedioVariables, auxilio].filter(n => n > 0)
    .map(n => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })).join(' + ');

  return {
    basePrima,
    promedioVariables,
    auxilioTransporte: auxilio,
    diasCalculados: dias,
    valorSinRedondear,
    valorPrima: Math.round(valorSinRedondear),
    norma: 'CST, arts. 127, 128 y 306',
    detalle: `(${factores}) × ${dias} días ÷ 360`,
    fechaLimitePago,
  };
}
