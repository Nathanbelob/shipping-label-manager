import { useState, type FormEvent } from 'react';
import { LogIn } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useLoginMutation } from '../hooks/useLoginMutation';

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const loginMutation = useLoginMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setLocalErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};

    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setLocalErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    loginMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => {
          onSuccess?.();
        },
      },
    );
  };

  const apiFieldErrors = loginMutation.error?.fieldErrors ?? {};

  return (
    <div className="space-y-5">
      {loginMutation.error && (
        <Alert variant="error" title="Sign in failed">
          {loginMutation.error.message}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="demo@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError('email');
          }}
          error={localErrors.email ?? apiFieldErrors.email?.[0]}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError('password');
          }}
          error={localErrors.password ?? apiFieldErrors.password?.[0]}
        />

        <Button
          type="submit"
          size="lg"
          loading={loginMutation.isPending}
          icon={<LogIn className="h-4 w-4" />}
          className="w-full"
        >
          Sign in
        </Button>
      </form>
    </div>
  );
}
