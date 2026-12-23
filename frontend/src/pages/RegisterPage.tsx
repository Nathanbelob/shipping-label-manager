import { Link, useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { RegisterForm } from '../features/auth/components/RegisterForm';

export function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Start creating isolated USPS shipping labels in seconds.
          </p>
        </div>

        <Card>
          <CardContent>
            <RegisterForm
              onSuccess={() => navigate('/labels/new', { replace: true })}
            />
          </CardContent>
        </Card>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
