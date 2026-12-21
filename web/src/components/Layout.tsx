import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';

/** Header with the screens this person may use, and the page below it. */
export function Layout() {
  const { me, signOut } = useAuth();
  const director = me?.role === 'sales_director';
  return (
    <>
      <header className="top">
        <strong className="brand">
          <span className="brand-mark" aria-hidden="true">
            AF
          </span>
          Acme Furniture quotations
        </strong>
        <nav aria-label="Main">
          <NavLink to="/deals">Deals</NavLink>
          <NavLink to="/products">Price list</NavLink>
          {director && <NavLink to="/approvals">Approvals</NavLink>}
          {director && <NavLink to="/reports">Monthly numbers</NavLink>}
        </nav>
        <span className="who">
          <span className="avatar" aria-hidden="true">
            {initials(me?.full_name)}
          </span>
          {me?.full_name}
        </span>
        <button type="button" className="ghost" onClick={() => void signOut()}>
          Sign out
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

/** Two letters for the round name badge, such as "TA" for Tanvir Ahmed. */
function initials(name = ''): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}
