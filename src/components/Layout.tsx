import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  BookOpen,
  FileText,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Database,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isDemoMode } from '@/lib/db';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/marks', label: 'Marks', icon: ClipboardList },
  { to: '/courses', label: 'Courses', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: FileText },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  const { user, signOut } = useAuth();

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-blue-800/50">
        <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0">
          <GraduationCap className="w-6 h-6 text-blue-700" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold leading-tight">SMS College</p>
          <p className="text-blue-200 text-xs">Admin Portal</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-blue-100 hover:bg-blue-800 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {isDemoMode && (
        <div className="mx-3 mb-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
          <Database className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-800">
            <span className="font-semibold">Demo Mode</span> — data is stored locally in this
            browser, not in a database.
          </p>
        </div>
      )}

      <div className="border-t border-blue-800/50 p-4">
        <p className="text-blue-100 text-xs truncate">{user?.email}</p>
        <button
          onClick={() => signOut()}
          className="mt-2 flex items-center gap-2 text-sm text-blue-100 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const current = navItems.find(
    ({ to }) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to))
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-blue-800 print:hidden">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 print:hidden">
          <div className="absolute inset-0 bg-gray-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-blue-800 shadow-xl">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-blue-800 text-white flex items-center gap-3 px-4 py-3 print:hidden">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu">
            {mobileOpen ? <Menu className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <GraduationCap className="w-6 h-6" />
          <span className="font-semibold">{current?.label ?? 'SMS College'}</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}
