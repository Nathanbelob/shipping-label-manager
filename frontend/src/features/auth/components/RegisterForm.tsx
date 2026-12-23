import { useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useRegisterMutation } from '../hooks/useRegisterMutation';

interface RegisterFormProps {
  onSuccess?: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const registerMutation = useRegisterMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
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

    if (!name.trim()) {
      nextErrors.name = 'Name is required.';
    }

    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = 'Password confirmation does not match.';
    }

    setLocalErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    registerMutation.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      },
      {
        onSuccess: () => {
          onSuccess?.();
        },
      },
    );
  };

  const apiFieldErrors = registerMutation.error?.fieldErrors ?? {};

  return (
    <div className="space-y-5">
      {registerMutation.error && (
        <Alert variant="error" title="Registration failed">
          {registerMutation.error.message}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          name="name"
          type="text"
          autoComplete="name"
          required
          placeholder="Jane Doe"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError('name');
          }}
          error={localErrors.name ?? apiFieldErrors.name?.[0]}
        />

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="jane@example.com"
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
          autoComplete="new-password"
          required
          helperText="At least 8 characters."
          placeholder="••••••••"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError('password');
          }}
          error={localErrors.password ?? apiFieldErrors.password?.[0]}
        />

        <Input
          label="Confirm password"
          name="password_confirmation"
          type="password"
          autoComplete="new-password"
          required
          placeholder="••••••••"
          value={passwordConfirmation}
          onChange={(event) => {
            setPasswordConfirmation(event.target.value);
            clearFieldError('password_confirmation');
          }}
          error={
            localErrors.password_confirmation ??
            apiFieldErrors.password_confirmation?.[0]
          }
        />

        <Button
          type="submit"
          size="lg"
          loading={registerMutation.isPending}
          icon={<UserPlus className="h-4 w-4" />}
          className="w-full"
        >
          Create account
        </Button>
      </form>
    </div>
  );
}
