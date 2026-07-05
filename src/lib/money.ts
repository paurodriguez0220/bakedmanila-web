const pesoFormat = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
});

export function formatPeso(centavos: number): string {
  return pesoFormat.format(centavos / 100);
}
