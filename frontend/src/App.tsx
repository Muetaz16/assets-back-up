import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/layout/Sidebar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SearchProvider } from './context/SearchContext';

// Pages
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Assets from './pages/Assets';
import Employees from './pages/Employees';
import Assignments from './pages/Assignments';
import Reports from './pages/Reports';
import Requests from './pages/Requests';
import AssetDetailPublic from './pages/AssetDetailPublic';

const ProtectedLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen bg-slate-50 pl-64">
      <Sidebar />
      {children}
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <SearchProvider>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
          <Route path="/assets" element={<ProtectedLayout><Assets /></ProtectedLayout>} />
          <Route path="/employees" element={<ProtectedLayout><Employees /></ProtectedLayout>} />
          <Route path="/assignments" element={<ProtectedLayout><Assignments /></ProtectedLayout>} />
          <Route path="/reports" element={<ProtectedLayout><Reports /></ProtectedLayout>} />
          <Route path="/requests" element={<ProtectedLayout><Requests /></ProtectedLayout>} />
          <Route path="/public/asset/:id" element={<AssetDetailPublic />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SearchProvider>
    </AuthProvider>
  );
};

export default App;
