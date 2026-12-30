import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Students from '@/pages/Students';
import Attendance from '@/pages/Attendance';
import Marks from '@/pages/Marks';
import Courses from '@/pages/Courses';
import Reports from '@/pages/Reports';
import { Spinner } from '@/components/ui';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spinner label="Checking your session..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          {['/students', '/attendance', '/marks', '/courses', '/reports'].map((path) => {
            const page =
              path === '/students' ? (
                <Students />
              ) : path === '/attendance' ? (
                <Attendance />
              ) : path === '/marks' ? (
                <Marks />
              ) : path === '/courses' ? (
                <Courses />
              ) : (
                <Reports />
              );
            return (
              <Route
                key={path}
                path={path}
                element={
                  <ProtectedRoute>
                    <Layout>{page}</Layout>
                  </ProtectedRoute>
                }
              />
            );
          })}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
