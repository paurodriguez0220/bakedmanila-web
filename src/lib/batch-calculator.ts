export function batchesNeeded(pieces: number, yieldPerBatch: number): number {
  return Math.ceil(pieces / yieldPerBatch);
}

export function formatQuantity(quantity: number): string {
  return String(Number(quantity.toFixed(2)));
}
