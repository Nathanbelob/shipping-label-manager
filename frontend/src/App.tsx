import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GuestRoute } from './features/auth/components/GuestRoute';
import { ProtectedRoute } from './features/auth/components/ProtectedRoute';
import { AuthProvider } from './features/auth/context/AuthContext';
import { CreateLabelPage } from './pages/CreateLabelPage';
import { LabelDetailPage } from './pages/LabelDetailPage';
import { LabelHistoryPage } from './pages/LabelHistoryPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: {
      retry: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/labels/new" element={<CreateLabelPage />} />
              <Route path="/labels" element={<LabelHistoryPage />} />
              <Route path="/labels/:id" element={<LabelDetailPage />} />
            </Route>

            <Route path="/" element={<Navigate to="/labels/new" replace />} />
            <Route path="*" element={<Navigate to="/labels/new" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
