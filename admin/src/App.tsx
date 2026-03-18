import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import Layout from './components/Layout';
import Login from './pages/Login';

const Overview = lazy(() => import('./pages/Overview'));
const Items = lazy(() => import('./pages/Items'));
const ItemEdit = lazy(() => import('./pages/ItemEdit'));
const RawTelegram = lazy(() => import('./pages/RawTelegram'));
const Channels = lazy(() => import('./pages/Channels'));
const SyncLogs = lazy(() => import('./pages/SyncLogs'));
const Analytics = lazy(() => import('./pages/Analytics'));

const Loading = () => (
  <div className="flex items-center justify-center h-64">Loading...</div>
);

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route path="/" element={<Overview />} />
                  <Route path="/items" element={<Items />} />
                  <Route path="/items/:id" element={<ItemEdit />} />
                  <Route path="/raw" element={<RawTelegram />} />
                  <Route path="/channels" element={<Channels />} />
                  <Route path="/sync-logs" element={<SyncLogs />} />
                  <Route path="/analytics" element={<Analytics />} />
                </Routes>
              </Suspense>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
