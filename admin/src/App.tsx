import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Overview from './pages/Overview';
import Items from './pages/Items';
import ItemEdit from './pages/ItemEdit';
import RawTelegram from './pages/RawTelegram';
import Channels from './pages/Channels';
import SyncLogs from './pages/SyncLogs';
import Analytics from './pages/Analytics';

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
              <Routes>
                <Route path="/" element={<Overview />} />
                <Route path="/items" element={<Items />} />
                <Route path="/items/:id" element={<ItemEdit />} />
                <Route path="/raw" element={<RawTelegram />} />
                <Route path="/channels" element={<Channels />} />
                <Route path="/sync-logs" element={<SyncLogs />} />
                <Route path="/analytics" element={<Analytics />} />
              </Routes>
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
