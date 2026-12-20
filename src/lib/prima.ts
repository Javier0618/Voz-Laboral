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
  valorPrima: number;
  norma: string;
  detalle: string;
  fechaLimitePago: string;
}

export function calcularPrima(d: DatosPrima, semestre: 'primer' | 'segundo' = 'primer', v: { salarioMinimo: number; auxilioTransporte: number } = VALORES_2026): ResultadoPrima {
  const dias = Math.max(0, Math.min(180, d.diasSemestre));
  // Con meses de 30 días, promedio mensual × días equivale a total × 30.
  // Conservamos el numerador para redondear únicamente la prima final.
  const variablesPonderadas = d.totalVariables === undefined
    ? d.promedioVariables * dias
    : d.totalVariables * 30;
  const promedioVariables = dias > 0 ? variablesPonderadas / dias : 0;
  const tieneDerechoAuxilio = d.incluyeAuxilioTransporte ?? (d.salarioBase <= 2 * v.salarioMinimo);
  const auxilio = tieneDerechoAuxilio ? v.auxilioTransporte : 0;
  const basePrima = d.salarioBase + promedioVariables + auxilio;

  const valorPrima = dias > 0 ? Math.round(((d.salarioBase + auxilio) * dias + variablesPonderadas) / 360) : 0;
  const fechaLimitePago = semestre === 'primer' ? '30 de junio' : '20 de diciembre';
  const factores = [d.salarioBase, promedioVariables, auxilio].filter(n => n > 0)
    .map(n => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })).join(' + ');

  return {
    basePrima,
    promedioVariables,
    auxilioTransporte: auxilio,
    diasCalculados: dias,
    valorPrima,
    norma: 'CST, arts. 127 y 306 (Ley 1788 de 2016)',
    detalle: `(${factores}) × ${dias} días ÷ 360`,
    fechaLimitePago,
  };
}
