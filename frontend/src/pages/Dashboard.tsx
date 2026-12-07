import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
    Package,
    CheckCircle,
    ExternalLink,
    AlertCircle,
    Clock,
    ShoppingCart,
    Zap,
    Users,
    Activity,
    Search,
    Bell,
    Globe
} from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color, lightColor }: any) => (
    <div className="card p-8 flex items-center gap-6 group hover:border-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-500 animate-in fade-in slide-in-from-bottom-4">
        <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center transition-all duration-500 ${lightColor} ${color}`}>
            <Icon size={26} strokeWidth={2.5} />
        </div>
        <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">{title}</p>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">{value}</h3>
        </div>
    </div>
);

const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const isFullAccess = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'ASSET_MANAGER';

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data } = await api.get('/dashboard/stats');
                setData(data);
            } catch (error) {
                console.error('Failed to fetch stats');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return (
        <div className="flex-1 flex items-center justify-center bg-[#F8FAFC]">
            <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 border-[5px] border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] animate-pulse">{t('dashboard.loading_experience')}</p>
            </div>
        </div>
    );

    const stats = [
        { title: t('dashboard.total_assets'), value: data?.stats?.totalAssets || 0, icon: Package, color: 'text-indigo-600', lightColor: 'bg-indigo-50' },
        { title: t('dashboard.in_stock'), value: data?.stats?.inStock || 0, icon: CheckCircle, color: 'text-emerald-600', lightColor: 'bg-emerald-50' },
        { title: t('dashboard.assigned'), value: data?.stats?.assigned || 0, icon: ExternalLink, color: 'text-violet-600', lightColor: 'bg-violet-50' },
        { title: t('dashboard.maintenance'), value: data?.stats?.maintenance || 0, icon: AlertCircle, color: 'text-rose-600', lightColor: 'bg-rose-50' },
    ];

    return (
        <div className="flex-1 overflow-auto bg-[#F8FAFC] custom-scrollbar">
            {/* Top Navigation Bar */}
            <div className="h-20 my-top-bar px-8 flex items-center justify-between sticky top-0 z-40">
                <div className="flex items-center gap-4">
                    <h2 className="text-lg font-black text-slate-800">{t('common.dashboard')}</h2>
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{t('common.main')}</span>
                </div>
                <div className="flex items-center gap-6">
                    <div className="hidden md:flex items-center px-4 py-2.5 bg-slate-50 rounded-2xl gap-3 border border-slate-100">
                        <Search size={16} className="text-slate-400" />
                        <input 
                            placeholder={t('common.global_search')}
                            className="bg-transparent border-none text-xs font-bold text-slate-600 focus:outline-none w-48"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all relative">
                            <Bell size={20} />
                            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                        </button>
                        <div className="w-px h-6 bg-slate-100"></div>
                        <div className="flex items-center gap-3">
                            <div className="text-right flex flex-col items-end">
                                <p className="text-[11px] font-black text-slate-800 leading-none">{user?.fullName}</p>
                                <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-full mt-1">
                                    {t(`users.roles.${user?.role}`)}
                                </span>
                            </div>
                            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                                {user?.fullName.charAt(0)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <main className="p-8 space-y-8 max-w-7xl mx-auto">
                {/* Flagship Hero Banner */}
                <div className="relative overflow-hidden my-hero-banner rounded-[3rem] p-12 lg:p-16 shadow-2xl group">
                    <div className="relative z-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-xl text-white text-[10px] font-black uppercase tracking-widest mb-8 border border-white/10">
                            <Zap size={14} className="fill-yellow-400 text-yellow-400" />
                            {t('dashboard.welcome_header')}
                        </div>
                        <h1 className="text-5xl lg:text-7xl font-black text-white mb-6 tracking-tight leading-tight">
                            {t('dashboard.welcome_prefix')} <br />
                            <span className="text-white/90 truncate inline-block max-w-[500px]">{user?.fullName?.split(' ')[0]}</span>
                            <span className="inline-block hover:scale-110 transition-transform cursor-default">!</span> 👋
                        </h1>
                        <div className="flex items-center gap-4 mb-10">
                            <span className="px-4 py-1.5 bg-white/10 backdrop-blur-md rounded-xl text-white/80 text-[10px] font-black uppercase tracking-widest border border-white/5">
                                {t(`users.roles.${user?.role}`)}
                            </span>
                            <span className="px-4 py-1.5 bg-white/10 backdrop-blur-md rounded-xl text-white/80 text-[10px] font-black uppercase tracking-widest border border-white/5">
                                {t('dashboard.system_label')}
                            </span>
                        </div>
                        <p className="text-white/70 text-lg font-medium max-w-xl mb-12 leading-relaxed">
                            {isFullAccess 
                                ? t('dashboard.banner_desc_admin')
                                : t('dashboard.banner_desc_user')}
                             <span className="block mt-4 font-black text-white">
                                {t('dashboard.latest_update')}: {new Date().toLocaleDateString()}
                                <span className={isRtl ? "mr-2 ml-0" : "ml-2 mr-0"}>→</span>
                             </span>
                        </p>
                        
                        <div className="flex flex-wrap gap-4">
                            <button 
                                onClick={() => navigate('/assets')}
                                className="px-10 py-5 bg-white text-indigo-600 rounded-[1.5rem] font-black shadow-xl shadow-indigo-900/10 hover:shadow-2xl hover:-translate-y-1 transition-all active:scale-95 flex items-center gap-3"
                            >
                                {t('assets.view_assets')}
                                <Package size={18} />
                            </button>
                            <button 
                                onClick={() => navigate('/requests')}
                                className="px-10 py-5 bg-indigo-500/30 backdrop-blur-md text-white rounded-[1.5rem] font-black border border-white/10 hover:bg-indigo-500/40 transition-all active:scale-95"
                            >
                                {t('common.requests')}
                            </button>
                        </div>
                    </div>

                    {/* Decorative Elements */}
                    <div className="absolute right-0 top-0 bottom-0 w-1/2 overflow-hidden hidden lg:block">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-white/10 rounded-full blur-[100px] group-hover:bg-white/15 transition-all duration-700"></div>
                        <div className="absolute top-20 right-20 w-16 h-16 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white rotate-12 group-hover:rotate-0 transition-all duration-500 border border-white/20">
                            <Activity size={32} />
                        </div>
                        <div className="absolute bottom-20 left-20 w-12 h-12 bg-white/10 backdrop-blur-lg rounded-xl flex items-center justify-center text-white -rotate-12 group-hover:rotate-0 transition-all duration-500 border border-white/5 shadow-xl">
                            <Users size={24} />
                        </div>
                        {/* Floating monitor icon mockup */}
                        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-48 h-48 bg-white/10 backdrop-blur-2xl rounded-[3rem] border border-white/20 shadow-2xl flex items-center justify-center">
                              <Activity size={80} className="text-white/80 opacity-50" strokeWidth={1} />
                        </div>
                    </div>
                </div>

                {isFullAccess && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-1 lg:px-4">
                        {stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
                    </div>
                )}

                {/* Distributions Section */}
                {isFullAccess && data?.distributions && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 px-1 lg:px-4">
                        <div className="card p-8 border-none shadow-xl shadow-slate-200/50">
                            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
                                <Package className="text-indigo-600" size={20} />
                                {t('reports.department_summary.title')}
                            </h3>
                            <div className="space-y-4">
                                {data.distributions.categories.slice(0, 5).map((cat: any, idx: number) => (
                                    <div key={idx} className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold text-slate-600 uppercase">
                                            <span>{cat.name}</span>
                                            <span>{cat.count}</span>
                                        </div>
                                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-indigo-500 rounded-full" 
                                                style={{ width: `${Math.min(100, (cat.count / (data.stats.totalAssets || 1)) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card p-8 border-none shadow-xl shadow-slate-200/50">
                            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
                                <Users className="text-violet-600" size={20} />
                                {isRtl ? 'توزيع التكليفات حسب القسم' : 'Assignments by Department'}
                            </h3>
                            <div className="space-y-4">
                                {data.distributions.departments.slice(0, 5).map((dept: any, idx: number) => (
                                    <div key={idx} className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold text-slate-600 uppercase">
                                            <span>{dept.name}</span>
                                            <span>{dept.count}</span>
                                        </div>
                                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-violet-500 rounded-full" 
                                                style={{ width: `${Math.min(100, (dept.count / (data.stats.assigned || 1)) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Dashboard Detailed Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 px-1 lg:px-4 pb-12">
                    <div className="lg:col-span-2 space-y-8">
                        {/* Recent Assignments Table Card */}
                        <div className="card border-none shadow-xl shadow-slate-200/50">
                            <div className="p-8 pb-4 flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800">
                                        {isFullAccess ? t('dashboard.recent_assignments') : t('dashboard.recent_activities')}
                                    </h3>
                                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-1">
                                        {t('dashboard.live_updates_from_system')}
                                    </p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-2xl text-slate-400">
                                    <Clock size={20} />
                                </div>
                            </div>
                            <div className="overflow-x-auto p-4">
                                {(data?.recentAssignments?.length > 0 || data?.recentRequests?.length > 0) ? (
                                    <table className="w-full text-left border-separate border-spacing-y-2">
                                        <thead className="text-[10px] uppercase font-black tracking-widest text-slate-400">
                                            <tr>
                                                <th className="px-4 py-4">{t('dashboard.activity_type')}</th>
                                                <th className="px-4 py-4">{t('dashboard.details')}</th>
                                                <th className="px-4 py-4">{t('common.status')}</th>
                                                <th className="px-4 py-4 text-right">{t('dashboard.date')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {/* Render Assignments */}
                                            {data?.recentAssignments?.map((as: any) => (
                                                <tr key={`as-${as.id}`} className="group hover:bg-indigo-50/50 transition-all duration-300 rounded-2xl">
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent rounded-l-[1.25rem] border-y border-l border-slate-50 group-hover:border-transparent transition-all">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                                                                <ExternalLink size={14} />
                                                            </div>
                                                            <span className="text-[10px] font-black uppercase text-slate-400">{t('common.assignments')}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent border-y border-slate-50 group-hover:border-transparent">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-black text-slate-700">
                                                                {as.employee?.fullName || as.department || t('assignments.modal.assign_to_department')}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase">{as.asset?.assetCode} - {as.asset?.model}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent border-y border-slate-50 group-hover:border-transparent">
                                                        <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                            {t('common.active')}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent rounded-r-[1.25rem] border-y border-r border-slate-50 group-hover:border-transparent text-right">
                                                        <span className="text-xs font-bold text-slate-400">
                                                            {new Date(as.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                            {/* Render Requests */}
                                            {data?.recentRequests?.map((req: any) => (
                                                <tr key={`req-${req.id}`} className="group hover:bg-indigo-50/50 transition-all duration-300 rounded-2xl">
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent rounded-l-[1.25rem] border-y border-l border-slate-50 group-hover:border-transparent transition-all">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                                                <Clock size={14} />
                                                            </div>
                                                            <span className="text-[10px] font-black uppercase text-slate-400">{t('common.requests')}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent border-y border-slate-50 group-hover:border-transparent">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-black text-slate-700">{req.recipientName}</span>
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase">{req.requestNumber} - {req.items?.length} items</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent border-y border-slate-50 group-hover:border-transparent">
                                                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase border ${
                                                            req.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                            req.status === 'REJECTED' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                                            'bg-amber-50 text-amber-600 border-amber-100'
                                                        }`}>
                                                            {t(`requests.status_labels.${
                                                                req.status === 'PENDING_DEPT_APPROVAL' ? 'pending_dept' :
                                                                req.status === 'PENDING_IT_APPROVAL' ? 'pending_it' :
                                                                req.status === 'PENDING_OOSD_APPROVAL' ? 'pending_oosd' :
                                                                req.status === 'PENDING_DIRECTOR_APPROVAL' ? 'pending_director' :
                                                                req.status.toLowerCase()
                                                            }`)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-5 bg-white group-hover:bg-transparent rounded-r-[1.25rem] border-y border-r border-slate-50 group-hover:border-transparent text-right">
                                                        <span className="text-xs font-bold text-slate-400">
                                                            {new Date(req.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : (
                                    <div className="p-16 text-center space-y-4 bg-slate-50/50 rounded-[2.5rem]">
                                        <div className="w-20 h-20 bg-white shadow-lg shadow-slate-100 rounded-[2rem] flex items-center justify-center mx-auto text-slate-200">
                                            <ShoppingCart size={32} />
                                        </div>
                                        <div>
                                            <p className="text-slate-500 font-black text-sm uppercase tracking-widest">{t('dashboard.no_activities')}</p>
                                            <button 
                                                onClick={() => navigate('/requests')}
                                                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-black text-[10px] mt-6 hover:bg-black transition-all uppercase tracking-widest"
                                            >
                                                {t('dashboard.view_history')}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {/* System Status Display */}
                        <div className="card border-none bg-slate-900 shadow-2xl shadow-slate-900/40 p-10 relative overflow-hidden group">
                            <div className="relative z-10">
                                <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-white mb-6 border border-white/5 group-hover:border-indigo-500/50 transition-all duration-500">
                                    <Globe size={24} className="animate-pulse text-indigo-400" />
                                </div>
                                <h3 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">{t('dashboard.system_status')}</h3>
                                <p className="text-slate-500 text-sm font-medium mb-10 leading-relaxed">
                                    {t('dashboard.monitoring_subtitle')}
                                </p>

                                <div className="space-y-4">
                                    {[
                                        { label: t('dashboard.network_status'), color: 'bg-emerald-500' },
                                        { label: t('dashboard.db_sync'), color: 'bg-emerald-500' },
                                        { label: t('dashboard.approval_service'), color: 'bg-indigo-500' }
                                    ].map((it, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-4 bg-white/[0.03] rounded-2xl border border-white/[0.05] hover:bg-white/[0.06] transition-all duration-300">
                                            <span className="text-sm font-bold text-slate-300">{it.label}</span>
                                            <div className="flex items-center gap-3">
                                                <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                                                    {t('dashboard.stable')}
                                                </span>
                                                <span className={`w-2.5 h-2.5 rounded-full ${it.color} shadow-[0_0_12px_rgba(34,197,94,0.4)]`}></span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Animated Background Decor */}
                            <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-600 rounded-full blur-[100px] opacity-20 group-hover:opacity-30 transition-all duration-700"></div>
                            <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-indigo-500 rounded-full blur-[80px] opacity-10"></div>
                        </div>

                        {/* Assistance Card */}
                        <div className="card p-8 bg-indigo-50/50 border-indigo-100/50 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-indigo-600 shadow-lg shadow-indigo-100 mb-6 border border-white">
                                <Activity size={32} />
                            </div>
                            <h4 className="text-xl font-black text-indigo-900 mb-2">{t('dashboard.need_assistance')}</h4>
                            <p className="text-sm text-slate-500 font-medium mb-8 leading-relaxed px-4">{t('dashboard.assistance_text')}</p>
                            <button className="w-full py-5 bg-indigo-600 text-white rounded-[1.25rem] font-black text-xs shadow-xl shadow-indigo-900/10 hover:bg-black transition-all hover:-translate-y-1 uppercase tracking-widest">
                                {t('dashboard.contact_it')}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
