import React, { useState } from 'react';
import {
    FileText,
    Download,
    Calendar,
    ChevronRight,
    Loader2,
    Filter,
    RefreshCcw
} from 'lucide-react';
import api from '../api/client';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { startOfMonth, endOfMonth, format, subMonths } from 'date-fns';

const Reports = () => {
    const [exporting, setExporting] = useState(false);
    const [dateRange, setDateRange] = useState({
        startDate: '',
        endDate: '',
    });

    const setPeriod = (period: 'thisMonth' | 'lastMonth' | 'all') => {
        if (period === 'all') {
            setDateRange({ startDate: '', endDate: '' });
        } else if (period === 'thisMonth') {
            const start = startOfMonth(new Date());
            const end = endOfMonth(new Date());
            setDateRange({
                startDate: format(start, 'yyyy-MM-dd'),
                endDate: format(end, 'yyyy-MM-dd'),
            });
        } else if (period === 'lastMonth') {
            const start = startOfMonth(subMonths(new Date(), 1));
            const end = endOfMonth(subMonths(new Date(), 1));
            setDateRange({
                startDate: format(start, 'yyyy-MM-dd'),
                endDate: format(end, 'yyyy-MM-dd'),
            });
        }
    };

    const handleExport = async () => {
        setExporting(true);
        try {
            const params: any = {};
            if (dateRange.startDate) params.startDate = dateRange.startDate;
            if (dateRange.endDate) params.endDate = dateRange.endDate;

            const response = await api.get('/reports/export', {
                params,
                responseType: 'blob'
            });

            const filename = `IT-Asset-Report-${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast.success('Report exported successfully');
        } catch (error) {
            toast.error('Failed to export report');
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title="Reports & Analytics" />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="card p-6">
                    <div className="flex items-center gap-2 mb-6 text-slate-800">
                        <Filter className="w-5 h-5 text-brand-600" />
                        <h2 className="text-lg font-bold">Report Configuration</h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6 items-end">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Start Date</label>
                            <input
                                type="date"
                                className="input"
                                value={dateRange.startDate}
                                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">End Date</label>
                            <input
                                type="date"
                                className="input"
                                value={dateRange.endDate}
                                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                            />
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPeriod('thisMonth')}
                                className="btn btn-secondary py-2 px-3 text-xs flex-1"
                            >
                                This Month
                            </button>
                            <button
                                onClick={() => setPeriod('lastMonth')}
                                className="btn btn-secondary py-2 px-3 text-xs flex-1"
                            >
                                Last Month
                            </button>
                            <button
                                onClick={() => setPeriod('all')}
                                className="btn btn-secondary py-2 px-2 text-xs"
                                title="Clear Filters"
                            >
                                <RefreshCcw className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="card group hover:border-brand-300 transition-all overflow-visible relative">
                        <div className="p-6">
                            <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <FileText className="w-6 h-6 text-brand-600" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">Assignments Master List</h3>
                            <p className="text-sm text-slate-500 mb-6">
                                Detailed Excel report containing employee names, device details, serial numbers, and assignment dates.
                            </p>

                            <button
                                onClick={handleExport}
                                disabled={exporting}
                                className="w-full btn btn-primary gap-2"
                            >
                                {exporting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-4 h-4" />
                                        Export Excel (.xlsx)
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="card opacity-60">
                        <div className="p-6">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-4">
                                <Calendar className="w-6 h-6 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">Inventory Audit</h3>
                            <p className="text-sm text-slate-500 mb-6">
                                Coming soon: A full audit of current stock vs assigned items.
                            </p>
                            <button disabled className="w-full btn btn-secondary cursor-not-allowed">Locked</button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Reports;
