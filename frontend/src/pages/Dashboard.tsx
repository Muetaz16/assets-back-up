import React, { useEffect, useState } from 'react';
import api from '../api/client';
import {
    Package,
    CheckCircle,
    ExternalLink,
    AlertCircle,
    Trash2,
    Clock
} from 'lucide-react';
import Header from '../components/layout/Header';

const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="card p-6 flex items-center gap-4">
        <div className={`p-3 rounded-xl ${color}`}>
            <Icon className="w-6 h-6" />
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
        </div>
    </div>
);

const Dashboard = () => {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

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

    if (loading) return <div className="p-8 text-slate-400">Loading metrics...</div>;

    const stats = [
        { title: 'Total Assets', value: data?.stats.totalAssets, icon: Package, color: 'bg-blue-50 text-blue-600' },
        { title: 'In Stock', value: data?.stats.inStock, icon: CheckCircle, color: 'bg-green-50 text-green-600' },
        { title: 'Assigned', value: data?.stats.assigned, icon: ExternalLink, color: 'bg-purple-50 text-purple-600' },
        { title: 'Maintenance', value: data?.stats.maintenance, icon: AlertCircle, color: 'bg-orange-50 text-orange-600' },
        { title: 'Retired', value: data?.stats.retired, icon: Trash2, color: 'bg-red-50 text-red-600' },
        { title: 'Scrapped', value: data?.stats.scrapped, icon: Trash2, color: 'bg-slate-200 text-slate-700' },
    ];

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title="Dashboard Overview" />

            <main className="p-8 space-y-8 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                    {stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 card">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-slate-800">Recent Assignments</h3>
                            <Clock className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                    <tr>
                                        <th className="px-6 py-4">Asset Code</th>
                                        <th className="px-6 py-4">Employee</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {data?.recentAssignments.map((as: any) => (
                                        <tr key={as.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-slate-900">{as.asset.assetCode}</td>
                                            <td className="px-6 py-4 text-slate-600 font-medium">{as.employee.fullName}</td>
                                            <td className="px-6 py-4">
                                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-brand-50 text-brand-700">
                                                    Active
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right text-slate-500 text-sm">
                                                {new Date(as.createdAt).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="card p-6 bg-brand-900 text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-xl font-bold mb-2">Quick Actions</h3>
                            <p className="text-brand-300 text-sm mb-6">Commonly used IT tasks</p>

                            <div className="space-y-3">
                                <button className="flex w-full items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-sm font-medium border border-white/10">
                                    <div className="p-1.5 bg-brand-500 rounded-lg">
                                        <Package className="w-4 h-4" />
                                    </div>
                                    Add New Asset
                                </button>
                                <button className="flex w-full items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-sm font-medium border border-white/10">
                                    <div className="p-1.5 bg-blue-500 rounded-lg">
                                        <ExternalLink className="w-4 h-4" />
                                    </div>
                                    Assign Asset
                                </button>
                            </div>
                        </div>
                        {/* Decoration */}
                        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-brand-600 rounded-full blur-3xl opacity-20"></div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
