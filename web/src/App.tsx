import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { Layout } from './components/Layout';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { DealPage } from './pages/DealPage';
import { DealsPage } from './pages/DealsPage';
import { LoginPage } from './pages/LoginPage';
import { ProductsPage } from './pages/ProductsPage';
import { QuotationPage } from './pages/QuotationPage';
import { ReportsPage } from './pages/ReportsPage';

export function App() {
  const { me, loading } = useAuth();
  if (loading) return <p className="loading">Loading…</p>;
  if (!me) return <LoginPage />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/quotations/:id" element={<QuotationPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/approvals" element={<ApprovalsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="*" element={<Navigate to="/deals" replace />} />
      </Route>
    </Routes>
  );
}
