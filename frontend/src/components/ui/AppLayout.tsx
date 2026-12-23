import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { History, LogOut, Package, PlusCircle } from 'lucide-react';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useLogoutMutation } from '../../features/auth/hooks/useLogoutMutation';
import { Button } from './Button';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user } = useAuth();
  const logoutMutation = useLogoutMutation();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink to="/labels/new" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                <Package className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-bold text-slate-900">
                  USPS Label Manager
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  Powered by EasyPost
                </div>
              </div>
            </NavLink>

            <nav className="flex items-center gap-1" aria-label="Primary">
              <NavLink to="/labels/new" className={navLinkClass}>
                <PlusCircle className="h-4 w-4" />
                <span>Create Label</span>
              </NavLink>
              <NavLink to="/labels" end className={navLinkClass}>
                <History className="h-4 w-4" />
                <span>Label History</span>
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden text-right sm:block">
                <div className="text-sm font-medium text-slate-900">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500">{user.email}</div>
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              loading={logoutMutation.isPending}
              icon={<LogOut className="h-3.5 w-3.5" />}
              onClick={() => logoutMutation.mutate()}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        {children}
      </main>
    </div>
  );
}
