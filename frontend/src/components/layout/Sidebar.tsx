import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    Users,
    History,
    LogOut,
    Monitor,
    FileBarChart,
    ShoppingCart
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { clsx } from 'clsx';

const Sidebar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const navItems = [
        { title: 'Dashboard', href: '/', icon: LayoutDashboard },
        { title: 'Assets', href: '/assets', icon: Package },
        { title: 'Employees', href: '/employees', icon: Users },
        { title: 'Assignments', href: '/assignments', icon: History },
        { title: 'Asset Requests', href: '/requests', icon: ShoppingCart },
        { title: 'Reports', href: '/reports', icon: FileBarChart },
    ];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-slate-900 text-white flex flex-col z-50">
            <div className="p-6 flex items-center gap-3">
                <div className="p-2 bg-brand-500 rounded-lg">
                    <Monitor className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="font-bold text-lg leading-tight text-white">IT Asset</h1>
                    <p className="text-xs text-slate-400">Record System</p>
                </div>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.href}
                        to={item.href}
                        className={({ isActive }) =>
                            clsx(
                                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-brand-600 text-white"
                                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                            )
                        }
                    >
                        <item.icon className="w-5 h-5" />
                        {item.title}
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-slate-800">
                <div className="flex items-center gap-3 mb-4 px-3">
                    <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold ring-2 ring-brand-500">
                        {user?.fullName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate text-white">{user?.fullName}</p>
                        <p className="text-xs text-slate-500 truncate capitalize">{user?.role.toLowerCase()}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                    <LogOut className="w-5 h-5" />
                    Logout
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
