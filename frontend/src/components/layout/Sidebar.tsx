import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    Users,
    History,
    LogOut,
    FileBarChart,
    ShoppingCart,
    Layers,
    Archive,
    Boxes,
    ChevronRight,
    Globe,
    Car,
    Sun,
    Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import ossdLogo from '../../assets/1.png';

const Sidebar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark-theme'));

    const toggleTheme = (themeMode: 'light' | 'dark') => {
        if (themeMode === 'dark') {
            document.body.classList.add('dark-theme');
            localStorage.setItem('theme', 'dark');
            setIsDark(true);
        } else {
            document.body.classList.remove('dark-theme');
            localStorage.setItem('theme', 'light');
            setIsDark(false);
        }
    };
    const isRtl = i18n.language === 'ar';

    const navItems = [
        { title: t('common.dashboard'), href: '/', icon: LayoutDashboard },
        ...(user?.canViewAssets ? [
            { title: t('common.assets'), href: '/assets', icon: Package },
        ] : []),
        ...(user?.canViewEmployees ? [
            { title: t('common.employees'), href: '/employees', icon: Users },
        ] : []),
        ...(user?.canViewAssignments ? [
            { title: t('common.assignments'), href: '/assignments', icon: History },
        ] : []),
        ...(user?.canViewStore || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? [
            { title: t('common.store'), href: '/store', icon: Boxes },
        ] : []),
        ...(user?.canViewVehicles || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? [
            { title: t('common.vehicles'), href: '/vehicles', icon: Car },
        ] : []),
        { title: t('common.requests'), href: '/requests', icon: ShoppingCart },
        ...(user?.canViewReports ? [{ title: t('common.reports'), href: '/reports', icon: FileBarChart }] : []),
        ...(user?.canViewArchive || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? [{ title: t('common.archive'), href: '/archive', icon: Archive }] : []),
        ...(user?.canManageOrganization || user?.canManageUsers || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? [
            { title: t('common.organization'), href: '/organization', icon: Layers },
            { title: t('common.users'), href: '/users', icon: Users }
        ] : []),
    ];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };
    
    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'ar' : 'en';
        i18n.changeLanguage(newLang);
    };

    return (
        <aside className={clsx(
            "fixed top-0 h-screen w-72 bg-white border-r border-slate-100 flex flex-col z-50 transition-all duration-500",
            isRtl ? "right-0 shadow-[-10px_0_30px_rgba(0,0,0,0.02)]" : "left-0 shadow-[10px_0_30px_rgba(0,0,0,0.02)]"
        )}>
            {/* Branding */}
            <div className="p-8 flex items-center gap-4 border-b border-slate-100/50 dark:border-slate-800/50 mb-4">
                <div className="w-12 h-12 flex items-center justify-center overflow-hidden transition-all duration-300">
                    <img src={ossdLogo} alt="OSSD Logo" className="max-w-full max-h-full object-contain filter drop-shadow-md dark:brightness-110" />
                </div>
                <div className="flex flex-col">
                    <h1 className="font-black text-lg leading-none text-indigo-900 tracking-tight uppercase">OSSD</h1>
                    <p className="text-[9px] font-black text-slate-400 dark:text-amber-500/60 uppercase tracking-[0.15em] mt-1">Asset Control</p>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex-1 overflow-y-auto px-4 py-8 custom-scrollbar">
                <p className="px-4 text-[10px] font-black text-slate-300 uppercase tracking-widest mb-4">{isRtl ? 'القائمة الرئيسية' : 'Main Menu'}</p>
                <div className="space-y-1.5">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.href}
                            to={item.href}
                            className={({ isActive }) =>
                                clsx(
                                    "group flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300",
                                    isActive
                                        ? "bg-indigo-50 text-indigo-700 shadow-sm"
                                        : "text-slate-500 hover:text-indigo-600 hover:bg-slate-50"
                                )
                            }
                        >
                            <item.icon className={clsx(
                                "w-5 h-5 transition-colors duration-300",
                                // isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-indigo-500"
                            )} />
                            <span className="flex-1">{item.title}</span>
                            <ChevronRight size={14} className={clsx(
                                "opacity-0 group-hover:opacity-40 transition-all",
                                isRtl && "rotate-180"
                            )} />
                        </NavLink>
                    ))}
                </div>
            </div>

            {/* Theme Toggle Pill Segment Control */}
            <div className="mx-6 mb-4 p-1 bg-slate-100 rounded-xl flex items-center relative select-none">
                <button
                    onClick={() => toggleTheme('light')}
                    className={clsx(
                        "flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 transition-all relative z-10",
                        !isDark ? "bg-white text-indigo-900 shadow-sm" : "text-slate-400 hover:text-slate-200"
                    )}
                >
                    <Sun size={12} />
                    {isRtl ? 'نهاري' : 'Light'}
                </button>
                <button
                    onClick={() => toggleTheme('dark')}
                    className={clsx(
                        "flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 transition-all relative z-10",
                        isDark ? "bg-white text-indigo-900 shadow-sm" : "text-slate-500 hover:text-indigo-600"
                    )}
                >
                    <Moon size={12} />
                    {isRtl ? 'ليلي' : 'Dark'}
                </button>
            </div>

            {/* User Profile & Actions */}
            <div className="mx-6 mb-8 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 relative overflow-hidden group">
                <div className="relative z-10 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                        {user?.fullName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-slate-800 truncate">{user?.fullName}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">
                            {t(`users.roles.${user?.role}`)}
                        </p>
                    </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-200/50 flex items-center gap-2">
                    <button
                        onClick={toggleLanguage}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 text-white text-[10px] font-black shadow-md shadow-indigo-200 hover:bg-black transition-all active:scale-95"
                    >
                        <Globe size={14} className="animate-pulse-slow" />
                        {isRtl ? 'English' : 'العربية'}
                    </button>
                    <button
                        onClick={handleLogout}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white text-rose-500 text-[10px] font-black shadow-sm border border-slate-100 hover:bg-rose-50 hover:border-rose-100 transition-all active:scale-95"
                    >
                        <LogOut size={14} className={isRtl ? "rotate-180" : ""} />
                        {t('common.logout')}
                    </button>
                </div>

                {/* Decorative blob */}
                <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-indigo-500/5 rounded-full blur-2xl group-hover:scale-150 transition-all duration-700"></div>
            </div>
        </aside>
    );
};

export default Sidebar;
