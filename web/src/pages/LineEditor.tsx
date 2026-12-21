import { useState } from 'react';
import { formatTaka } from '../format';
import { Product, QuotationLine } from '../types';

interface Row {
  product_id: string;
  quantity: string;
}

interface Props {
  initial: QuotationLine[];
  products: Product[];
  busy: boolean;
  onSave(lines: { product_id: string; quantity: number }[]): void;
}

/** Lines of a draft: pick products from the price list and quantities; the server prices and totals them. */
export function LineEditor({ initial, products, busy, onSave }: Props) {
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((line) => ({ product_id: line.product_id, quantity: String(line.quantity) })),
  );
  const priceOf = (id: string) => products.find((p) => p.id === id)?.unit_price ?? null;
  const update = (index: number, change: Partial<Row>) =>
    setRows(rows.map((row, n) => (n === index ? { ...row, ...change } : row)));

  return (
    <form
      aria-label="Quotation lines"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(rows.map((row) => ({ product_id: row.product_id, quantity: Number(row.quantity) })));
      }}
    >
      <table>
        <caption>Lines</caption>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Price list price</th>
            <th scope="col">Quantity</th>
            <th scope="col">Remove</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td>
                <select
                  aria-label={`Product for line ${index + 1}`}
                  value={row.product_id}
                  onChange={(e) => update(index, { product_id: e.target.value })}
                  required
                >
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </td>
              <td className="money">{formatTaka(priceOf(row.product_id))}</td>
              <td>
                <input
                  aria-label={`Quantity for line ${index + 1}`}
                  inputMode="numeric"
                  value={row.quantity}
                  onChange={(e) => update(index, { quantity: e.target.value })}
                />
              </td>
              <td>
                <button type="button" onClick={() => setRows(rows.filter((_, n) => n !== index))}>
                  Remove line {index + 1}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={() => setRows([...rows, { product_id: '', quantity: '1' }])}>
        Add line
      </button>
      <button type="submit" disabled={busy}>
        Save lines
      </button>
    </form>
  );
}
