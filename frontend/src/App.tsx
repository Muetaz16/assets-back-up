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
import UserManagement from './pages/UserManagement';
import OrganizationManagement from './pages/OrganizationManagement';
import AssetDetailPublic from './pages/AssetDetailPublic';
import Archive from './pages/Archive';
import Store from './pages/Store';
import Vehicles from './pages/Vehicles';

import { useTranslation } from 'react-i18next';

const ProtectedLayout = ({ children, roleRequired, permissionRequired }: { children: React.ReactNode, roleRequired?: string[], permissionRequired?: string }) => {
  const { user, loading } = useAuth();
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const hasPermission = permissionRequired ? (user as any)[permissionRequired] : true;
  const hasRole = roleRequired ? roleRequired.includes(user.role) : true;

  if (user.role !== 'ADMIN' && !hasPermission && !hasRole) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className={`flex min-h-screen bg-[#F8FAFC] ${isRtl ? 'pr-72' : 'pl-72'}`}>
      <Sidebar />
      {children}
    </div>
  );
};

const App = () => {
  const { i18n } = useTranslation();

  React.useEffect(() => {
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  React.useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }, []);


  return (
    <AuthProvider>
      <SearchProvider>
        <Toaster position="top-right" />
        

        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
          <Route path="/assets" element={<ProtectedLayout permissionRequired="canViewAssets"><Assets /></ProtectedLayout>} />
          <Route path="/employees" element={<ProtectedLayout permissionRequired="canViewEmployees"><Employees /></ProtectedLayout>} />
          <Route path="/assignments" element={<ProtectedLayout permissionRequired="canViewAssignments"><Assignments /></ProtectedLayout>} />
          <Route path="/reports" element={<ProtectedLayout permissionRequired="canViewReports"><Reports /></ProtectedLayout>} />
          <Route path="/requests" element={<ProtectedLayout><Requests /></ProtectedLayout>} />
          <Route path="/store" element={<ProtectedLayout permissionRequired="canViewStore"><Store /></ProtectedLayout>} />
          <Route path="/organization" element={<ProtectedLayout roleRequired={['ADMIN', 'SUPER_ADMIN']} permissionRequired="canManageOrganization"><OrganizationManagement /></ProtectedLayout>} />
          <Route path="/users" element={<ProtectedLayout permissionRequired="canManageUsers"><UserManagement /></ProtectedLayout>} />
          <Route path="/archive" element={<ProtectedLayout roleRequired={['ADMIN', 'ARCHIVIST']}><Archive /></ProtectedLayout>} />
          <Route path="/vehicles" element={<ProtectedLayout roleRequired={['ADMIN', 'ASSET_MANAGER', 'OOSD']} permissionRequired="canViewVehicles"><Vehicles /></ProtectedLayout>} />
          <Route path="/asset/:id" element={<AssetDetailPublic />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SearchProvider>
    </AuthProvider>
  );
};

export default App;
