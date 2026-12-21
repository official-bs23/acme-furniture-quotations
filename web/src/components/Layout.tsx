import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';

/** Header with the screens this person may use, and the page below it. */
export function Layout() {
  const { me, signOut } = useAuth();
  const director = me?.role === 'sales_director';
  return (
    <>
      <header className="top">
        <strong className="brand">Acme Furniture quotations</strong>
        <nav aria-label="Main">
          <NavLink to="/deals">Deals</NavLink>
          <NavLink to="/products">Price list</NavLink>
          {director && <NavLink to="/approvals">Approvals</NavLink>}
          {director && <NavLink to="/reports">Monthly numbers</NavLink>}
        </nav>
        <span className="who">{me?.full_name}</span>
        <button type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
