import { FormEvent, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction, useLoad } from '../components/useLoad';
import { formatTaka } from '../format';
import { Page, Product } from '../types';

export function ProductsPage() {
  const { me } = useAuth();
  const products = useLoad(() => api.get<Page<Product>>('/api/v1/products?per_page=100'), 'products');
  const director = me?.role === 'sales_director';

  return (
    <section>
      <h1>Price list</h1>
      <ErrorMessage error={products.error} />
      <table>
        <caption>Products and today&apos;s prices</caption>
        <thead>
          <tr>
            <th scope="col">SKU</th>
            <th scope="col">Product</th>
            <th scope="col">Price</th>
            <th scope="col">Available</th>
            {director && <th scope="col">New price</th>}
          </tr>
        </thead>
        <tbody>
          {products.data?.data.map((product) => (
            <tr key={product.id}>
              <td>{product.sku}</td>
              <td>
                {product.name}
                {product.name_bn && <span lang="bn"> ({product.name_bn})</span>}
              </td>
              <td className="money">{formatTaka(product.unit_price)}</td>
              <td>{product.is_active ? 'Yes' : 'No'}</td>
              {director && (
                <td>
                  <PriceChange product={product} onDone={products.reload} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {director && <NewProduct onDone={products.reload} />}
    </section>
  );
}

function PriceChange({ product, onDone }: { product: Product; onDone(): void }) {
  const [price, setPrice] = useState('');
  const { error, busy, run } = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => api.patch(`/api/v1/products/${product.id}`, { unit_price: price })).then((done) => done && onDone());
  };
  return (
    <form onSubmit={submit} className="inline" aria-label={`Change price of ${product.name}`}>
      <input aria-label={`New price for ${product.name}`} value={price} onChange={(e) => setPrice(e.target.value)} />
      <button type="submit" disabled={busy}>
        Save price
      </button>
      <ErrorMessage error={error} />
    </form>
  );
}

function NewProduct({ onDone }: { onDone(): void }) {
  const [form, setForm] = useState({ sku: '', name: '', unit_price: '' });
  const { error, busy, run } = useAction();
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [field]: e.target.value });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => api.post('/api/v1/products', form)).then((done) => done && onDone());
  };
  return (
    <form onSubmit={submit} aria-label="Add product" className="card form-grid">
      <h2>Add a product</h2>
      <label>
        SKU
        <input value={form.sku} onChange={set('sku')} required />
      </label>
      <label>
        Name
        <input value={form.name} onChange={set('name')} required />
      </label>
      <label>
        Price (৳)
        <input value={form.unit_price} onChange={set('unit_price')} inputMode="decimal" required />
      </label>
      <ErrorMessage error={error} />
      <button type="submit" disabled={busy}>
        Add product
      </button>
    </form>
  );
}
