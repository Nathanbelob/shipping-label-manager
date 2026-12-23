import { useEffect, useState } from 'react';

interface HealthStatus {
  status: string;
  database: string;
  timestamp: string;
}

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetch(`${apiUrl}/health`, {
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`);
        }
        return (await response.json()) as HealthStatus;
      })
      .then((data) => {
        if (active) {
          setHealth(data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to reach API');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          USPS via EasyPost
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          USPS Shipping Label Manager
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Environment scaffold is up and running. Verifying connectivity to the Laravel API and MySQL database.
        </p>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Backend Health Check
          </div>

          {loading && (
            <p className="mt-2 text-sm text-slate-600">Checking {apiUrl}/health...</p>
          )}

          {!loading && error && (
            <p className="mt-2 text-sm font-medium text-red-600">
              Connection failed: {error}
            </p>
          )}

          {!loading && health && (
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">API Status</dt>
                <dd className="font-semibold text-emerald-700">{health.status}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Database</dt>
                <dd className="font-semibold text-emerald-700">{health.database}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Checked At</dt>
                <dd className="font-mono text-xs text-slate-700">{health.timestamp}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </main>
  );
}
