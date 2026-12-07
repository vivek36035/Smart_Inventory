import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterAdminPage from './pages/auth/RegisterAdminPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ProductsPage from './pages/admin/ProductsPage';
import ProductFormPage from './pages/admin/ProductFormPage';
import CategoriesPage from './pages/admin/CategoriesPage';
import SuppliersPage from './pages/admin/SuppliersPage';
import PurchasesPage from './pages/admin/PurchasesPage';
import PurchaseFormPage from './pages/admin/PurchaseFormPage';
import ExpensesPage from './pages/admin/ExpensesPage';
import ReportsPage from './pages/admin/ReportsPage';
import StaffAccountsPage from './pages/admin/StaffAccountsPage';
import StaffDashboardPage from './pages/staff/StaffDashboardPage';
import StaffProductsPage from './pages/staff/StaffProductsPage';
import InventoryPage from './pages/shared/InventoryPage';
import BillingPOSPage from './pages/shared/BillingPOSPage';
import SalesHistoryPage from './pages/shared/SalesHistoryPage';
import ProfilePage from './pages/shared/ProfilePage';
import SetupStatusPage from './pages/SetupStatusPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Connectivity / System Status page */}
          <Route path="/status" element={<SetupStatusPage />} />

          {/* Public Auth Routes */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterAdminPage />} />
          </Route>

          {/* Admin-only Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/products" element={<ProductsPage />} />
              <Route path="/admin/products/new" element={<ProductFormPage />} />
              <Route path="/admin/products/:id/edit" element={<ProductFormPage />} />
              <Route path="/admin/categories" element={<CategoriesPage />} />
              <Route path="/admin/inventory" element={<InventoryPage />} />
              <Route path="/admin/suppliers" element={<SuppliersPage />} />
              <Route path="/admin/purchases" element={<PurchasesPage />} />
              <Route path="/admin/purchases/new" element={<PurchaseFormPage />} />
              <Route path="/admin/billing" element={<BillingPOSPage />} />
              <Route path="/admin/sales" element={<SalesHistoryPage />} />
              <Route path="/admin/expenses" element={<ExpensesPage />} />
              <Route path="/admin/reports" element={<ReportsPage />} />
              <Route path="/admin/staff" element={<StaffAccountsPage />} />
              <Route path="/admin/profile" element={<ProfilePage />} />
              <Route path="/admin/settings" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Staff-only Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['STAFF']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
              <Route path="/staff/billing" element={<BillingPOSPage />} />
              <Route path="/staff/products" element={<StaffProductsPage />} />
              <Route path="/staff/inventory" element={<InventoryPage />} />
              <Route path="/staff/sales" element={<SalesHistoryPage />} />
              <Route path="/staff/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Default & Fallback redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
