import React from 'react';
import { Box, Package, AlertCircle } from 'lucide-react';

interface StatsCardsProps {
    stats: {
        totalUnits: number;
        activeInvoices: number;
        lowStockItems: number;
    };
    isRtl: boolean;
}

const StatsCards: React.FC<StatsCardsProps> = ({ stats, isRtl }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm group hover:border-indigo-500/30 transition-all">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                        <Box size={24} />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'إجمالي المخزون' : 'Current Stock'}</p>
                        <h3 className="text-2xl font-black text-slate-800">{stats.totalUnits} <span className="text-xs font-medium text-slate-400">{isRtl ? 'وحدة' : 'Units'}</span></h3>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm group hover:border-emerald-500/30 transition-all">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                        <Package size={24} />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'الفواتير النشطة' : 'Active Invoices'}</p>
                        <h3 className="text-2xl font-black text-slate-800">{stats.activeInvoices}</h3>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm group hover:border-rose-500/30 transition-all">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
                        <AlertCircle size={24} />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'أصناف قاربت للنفاد' : 'Low Stock Alerts'}</p>
                        <h3 className="text-2xl font-black text-slate-800">{stats.lowStockItems}</h3>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StatsCards;
