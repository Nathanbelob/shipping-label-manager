import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { LoginForm } from '../features/auth/components/LoginForm';

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as LocationState | null)?.from?.pathname || '/labels/new';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Sign in to USPS Label Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Generate, store, and print domestic USPS shipping labels.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5">
            <LoginForm onSuccess={() => navigate(from, { replace: true })} />

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Demo accounts:</span>{' '}
              <code className="font-mono">demo@example.com</code> or{' '}
              <code className="font-mono">alice@example.com</code> · password{' '}
              <code className="font-mono">password123</code>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
