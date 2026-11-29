import { AppError } from './errors.ts';
import { http } from './http.ts';
import { log } from './log.ts';
import { retry } from './retry.ts';

interface Product {
  sku: string;
  stock: number;
}

/** Pushes every product's stock to the warehouse; one failure must not stop the rest. */
export async function syncStock(products: Product[]): Promise<number> {
  const results = await Promise.allSettled(
    products.map(product =>
      retry(
        () =>
          http(`https://warehouse.example/stock/${product.sku}`, {
            method: 'PUT',
            body: JSON.stringify({ stock: product.stock }),
          }),
        3,
      ),
    ),
  );
  const failed = results.filter(result => result.status === 'rejected');
  for (const failure of failed) log.warn('stock push failed', { reason: String(failure.reason) });
  return products.length - failed.length;
}

/** The warehouse's stock for one product. */
export async function loadStock(sku: string): Promise<number> {
  try {
    const body = await http<{ stock: number }>(
      `https://warehouse.example/stock/${encodeURIComponent(sku)}`,
    );
    return body.stock;
  } catch (err) {
    throw new AppError('stock-load', (err as Error).message);
  }
}
