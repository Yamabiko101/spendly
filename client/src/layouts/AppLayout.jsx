import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { TransactionModal } from '../features/transactions/TransactionModal.jsx';

const NAV = [
  { group: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: '◐', end: true }] },
  {
    group: 'Money',
    items: [
      { to: '/transactions', label: 'Transactions', icon: '≡' },
      { to: '/budgets', label: 'Budgets', icon: '◔' },
      { to: '/recurring', label: 'Recurring', icon: '↻' },
    ],
  },
  {
    group: 'Plan',
    items: [
      { to: '/goals', label: 'Goals', icon: '◎' },
      { to: '/groups', label: 'Split bills', icon: '⚇' },
    ],
  },
  {
    group: 'Account',
    items: [
      { to: '/categories', label: 'Categories', icon: '⬡' },
      { to: '/settings', label: 'Settings', icon: '⚙' },
    ],
  },
];

const TITLES = {
  '/': 'Dashboard',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/recurring': 'Recurring',
  '/goals': 'Goals',
  '/groups': 'Split bills',
  '/categories': 'Categories',
  '/settings': 'Settings',
};

/**
 * The frame of every logged-in page: floating glass sidebar + top bar + the page (Outlet).
 * It also owns the "quick add" modal (button or the N key), and a `dataVersion`
 * number that pages use to reload after a quick add.
 */
export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  const bumpData = useCallback(() => setDataVersion((v) => v + 1), []);
  const openQuickAdd = useCallback(() => setQuickAdd(true), []);

  // Close the mobile menu after navigating.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Keyboard shortcut: N opens "new transaction" (not while typing in an input).
  useEffect(() => {
    function handleKey(event) {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (event.key.toLowerCase() === 'n' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setQuickAdd(true);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const section = '/' + location.pathname.split('/')[1];
  const title = TITLES[section] ?? 'Spendly';

  return (
    <div className={`app-shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside id="sidebar" className="glass-static" aria-label="Main menu">
        <div className="brand">
          <strong>Spendly</strong>
          <span>Know where your money goes</span>
        </div>
        <nav>
          {NAV.map((group) => (
            <div key={group.group} className="nav-group">
              <p>{group.group}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                      <span className="nav-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="avatar" aria-hidden="true">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="sidebar-user">
            <span>{user?.name}</span>
            <span className="muted">{user?.email}</span>
          </div>
          <button type="button" className="link-button" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <header id="topbar" className="glass">
        <button type="button" id="menu-button" className="icon-button" aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)}>
          ☰
        </button>
        <span className="crumb">
          Spendly / <b>{title}</b>
        </span>
        <Button variant="primary" size="sm" onClick={openQuickAdd} title="New transaction (N)">
          + New
        </Button>
      </header>

      {menuOpen && <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />}

      <main id="main">
        <Outlet context={{ dataVersion, bumpData, openQuickAdd }} />
      </main>

      {quickAdd && (
        <TransactionModal
          onClose={() => setQuickAdd(false)}
          onSaved={() => {
            setQuickAdd(false);
            bumpData();
          }}
        />
      )}
    </div>
  );
}
