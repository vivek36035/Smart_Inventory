import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCircle,
  LogOut,
  Menu,
  X,
  Store,
  ShieldCheck,
  Package,
  Tags,
  Boxes,
  Search,
  Truck,
  ClipboardList,
  Receipt,
  ShoppingCart,
  Wallet,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  // Role-based sidebar items (expanded progressively across phases)
  const navItems = isAdmin
    ? [
        { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/admin/products', label: 'Products', icon: Package },
        { to: '/admin/categories', label: 'Categories', icon: Tags },
        { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
        { to: '/admin/suppliers', label: 'Suppliers', icon: Truck },
        { to: '/admin/purchases', label: 'Purchases', icon: ClipboardList },
        { to: '/admin/billing', label: 'Billing / POS', icon: ShoppingCart },
        { to: '/admin/sales', label: 'Sales', icon: Receipt },
        { to: '/admin/expenses', label: 'Expenses', icon: Wallet },
        { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
        { to: '/admin/staff', label: 'Staff Accounts', icon: Users },
        { to: '/admin/profile', label: 'Profile & Settings', icon: UserCircle },
      ]
    : [
        { to: '/staff/dashboard', label: 'Staff Dashboard', icon: LayoutDashboard },
        { to: '/staff/billing', label: 'Billing / POS', icon: ShoppingCart },
        { to: '/staff/products', label: 'Product Search', icon: Search },
        { to: '/staff/inventory', label: 'Inventory View', icon: Boxes },
        { to: '/staff/sales', label: 'Sales History', icon: Receipt },
        { to: '/staff/profile', label: 'My Profile', icon: UserCircle },
      ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600 text-white">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 leading-tight">Smart Inventory</p>
              <p className="text-xs text-slate-500">Business Suite</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 mb-3">
            <p className="text-xs font-semibold text-slate-900 truncate">{user?.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            <span
              className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isAdmin
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 truncate">
              {isAdmin ? user?.businessName || 'Admin Workspace' : 'Staff POS & Inventory Workspace'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs text-slate-500">
              Signed in as <strong className="text-slate-700">{user?.fullName}</strong>
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                isAdmin ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'
              }`}
            >
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
