import { formatPeso } from './money';

it.each([
  [28000, '₱280.00'],
  [91000, '₱910.00'],
  [123456789, '₱1,234,567.89'],
  [5, '₱0.05'],
])('formats %i centavos as %s', (centavos, expected) => {
  expect(formatPeso(centavos)).toBe(expected);
});
