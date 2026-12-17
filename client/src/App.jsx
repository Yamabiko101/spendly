import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { usePointerLight } from './hooks/usePointerLight.js';
import { AppLayout } from './layouts/AppLayout.jsx';
import { RedirectIfAuthenticated, RequireAuth } from './layouts/RequireAuth.jsx';
import { BudgetsPage } from './pages/BudgetsPage.jsx';
import { CategoriesPage } from './pages/CategoriesPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { GoalsPage } from './pages/GoalsPage.jsx';
import { GroupDetailPage } from './pages/GroupDetailPage.jsx';
import { GroupsPage } from './pages/GroupsPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { RecurringPage } from './pages/RecurringPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { TransactionsPage } from './pages/TransactionsPage.jsx';

export function App() {
  usePointerLight();

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<RedirectIfAuthenticated><LoginPage /></RedirectIfAuthenticated>} />
            <Route path="/register" element={<RedirectIfAuthenticated><RegisterPage /></RedirectIfAuthenticated>} />

            <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
              <Route index element={<DashboardPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="budgets" element={<BudgetsPage />} />
              <Route path="recurring" element={<RecurringPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="groups" element={<GroupsPage />} />
              <Route path="groups/:groupId" element={<GroupDetailPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
