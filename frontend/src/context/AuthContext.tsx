import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

interface User {
    id: string;
    fullName: string;
    email: string;
    role: 'ADMIN' | 'ASSET_MANAGER' | 'DEPT_HEAD' | 'UNIT_MEMBER' | 'OOSD' | 'HEAD_DIRECTOR' | 'ARCHIVIST' | 'SUPER_ADMIN' | 'HR_MANAGER' | 'PERSONNEL';
    department?: string | null;
    unit?: string | null;
    groupId?: string | null;
    departmentId?: string | null;
    unitId?: string | null;
    canViewAssets?: boolean;
    canViewEmployees?: boolean;
    canViewAssignments?: boolean;
    canViewReports?: boolean;
    canApproveAsDeptHead?: boolean;
    canApproveAsOOSD?: boolean;
    canApproveAsAssetManager?: boolean;
    canManageUsers?: boolean;
    canEditAssets?: boolean;
    canEditEmployees?: boolean;
    canEditAssignments?: boolean;
    canViewArchive?: boolean;
    canManageArchive?: boolean;
    canEditArchive?: boolean;
    canViewStore?: boolean;
    canManageStore?: boolean;
    canViewVehicles?: boolean;
    canEditVehicles?: boolean;
    canManageOrganization?: boolean;
}

interface AuthContextType {
    user: User | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const { data } = await api.get('/auth/me');
                    setUser(data);
                } catch (error) {
                    localStorage.removeItem('token');
                }
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    const login = (token: string, userData: User) => {
        localStorage.setItem('token', token);
        setUser(userData);
        setLoading(false);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};
