import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/stores/auth';
import { TID } from '@/lib/testIds';
import {
  LayoutDashboard, Package, Tags, Building2, Truck, Warehouse, Store,
  ArrowLeftRight, ShoppingBag, ScanBarcode, Receipt, BarChart3, Users, ShieldCheck, LogOut,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', slug: 'dashboard' },
  { to: '/products', icon: Package, label: 'Products', slug: 'products' },
  { to: '/categories', icon: Tags, label: 'Categories', slug: 'categories' },
  { to: '/brands', icon: Building2, label: 'Brands', slug: 'brands' },
  { to: '/suppliers', icon: Truck, label: 'Suppliers', slug: 'suppliers' },
  { to: '/warehouse', icon: Warehouse, label: 'Warehouse', slug: 'warehouse' },
  { to: '/store-inventory', icon: Store, label: 'Store Inventory', slug: 'store-inventory' },
  { to: '/transfers', icon: ArrowLeftRight, label: 'Transfers', slug: 'transfers' },
  { to: '/purchases', icon: ShoppingBag, label: 'Purchases', slug: 'purchases' },
  { to: '/pos', icon: ScanBarcode, label: 'POS', slug: 'pos' },
  { to: '/sales', icon: Receipt, label: 'Sales', slug: 'sales' },
  { to: '/reports', icon: BarChart3, label: 'Reports', slug: 'reports' },
  { to: '/users', icon: Users, label: 'Users', slug: 'users' },
  { to: '/audit', icon: ShieldCheck, label: 'Audit Logs', slug: 'audit' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-50">
      <aside className="hidden md:flex w-60 h-full bg-zinc-950 text-zinc-300 flex-col border-r border-zinc-900">
        <div className="px-5 py-5 border-b border-zinc-900 flex items-center gap-2" data-testid={TID.sidebarLogo}>
          <div className="size-7 rounded-md bg-white text-zinc-950 flex items-center justify-center font-bold text-sm">G</div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">Garments OS</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Inventory Control</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              data-testid={TID.sidebarNav(item.slug)}
              className={({ isActive }) =>
                `mx-2 flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`
              }
            >
              <item.icon size={18} strokeWidth={1.75} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-zinc-900 p-3">
          <div className="flex items-center gap-2.5 px-2 py-2" data-testid={TID.topbarUser}>
            <div className="size-8 rounded-full bg-zinc-800 text-white flex items-center justify-center text-xs font-semibold">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white truncate">{user?.name}</div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">{user?.role?.replace('_', ' ')}</div>
            </div>
            <button
              onClick={onLogout}
              data-testid={TID.topbarLogout}
              className="text-zinc-500 hover:text-white p-1.5 rounded hover:bg-zinc-900 transition-colors"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={window.location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="min-h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
