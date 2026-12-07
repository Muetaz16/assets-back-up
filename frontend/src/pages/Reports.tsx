import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import {
    FileText,
    Download,
    Calendar,
    Loader2,
    Filter,
    RefreshCcw
} from 'lucide-react';
import api from '../api/client';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { startOfMonth, endOfMonth, format, subMonths } from 'date-fns';

const Reports = () => {
    const { t, i18n } = useTranslation();
    const [exporting, setExporting] = useState(false);
    const [dateRange, setDateRange] = useState({
        startDate: '',
        endDate: '',
    });
    const [deptSummary, setDeptSummary] = useState<any[]>([]);
    const [loadingDepts, setLoadingDepts] = useState(false);

    const fetchDeptSummary = async () => {
        setLoadingDepts(true);
        try {
            const { data } = await api.get('/reports/departments');
            setDeptSummary(data);
        } catch (error) {
            toast.error('Failed to load department summary');
        } finally {
            setLoadingDepts(false);
        }
    };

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

    useEffect(() => {
        fetchDeptSummary();
    }, []);

    const handleExport = async () => {
        setExporting(true);
        try {
            const params: any = { lang: i18n.language };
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

            toast.success(t('reports.export_success'));
        } catch (error) {
            toast.error(t('reports.export_error'));
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50 custom-scrollbar">
            <Header title={t('reports.title')} />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                {/* Sleek Glassmorphic Config Panel */}
                <div className="my-filter-card p-6 rounded-3xl">
                    <div className="flex items-center gap-2 mb-6 text-slate-800">
                        <Filter className="w-5 h-5 text-brand-600" />
                        <h2 className="text-lg font-bold">{t('reports.config_title')}</h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6 items-end">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">{t('reports.start_date')}</label>
                            <input
                                type="date"
                                className="input"
                                value={dateRange.startDate}
                                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">{t('reports.end_date')}</label>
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
                                className="btn btn-secondary py-2.5 px-4 text-xs flex-1"
                            >
                                {t('reports.this_month')}
                            </button>
                            <button
                                onClick={() => setPeriod('lastMonth')}
                                className="btn btn-secondary py-2.5 px-4 text-xs flex-1"
                            >
                                {t('reports.last_month')}
                            </button>
                            <button
                                onClick={() => setPeriod('all')}
                                className="btn btn-secondary p-2.5 text-xs flex-shrink-0"
                                title={t('reports.clear_filters')}
                            >
                                <RefreshCcw className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Assignment Excel Report Card */}
                    <div className="card group hover:border-brand-300 transition-all overflow-hidden relative flex flex-col justify-between min-h-[300px]">
                        <div className="absolute top-0 right-0 p-4">
                            <span className="px-2.5 py-1 bg-green-500/10 dark:bg-amber-500/15 text-green-700 dark:text-amber-500 rounded-lg text-xs font-mono font-bold tracking-wider">
                                XLSX
                            </span>
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-between">
                            <div>
                                <div className="w-12 h-12 rounded-xl bg-brand-50/50 dark:bg-brand-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <FileText className="w-6 h-6 text-brand-600" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">{t('reports.assignment_report.title')}</h3>
                                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                                    {t('reports.assignment_report.description')}
                                </p>
                            </div>

                            <button
                                onClick={handleExport}
                                disabled={exporting}
                                className="w-full btn btn-primary gap-2 mt-auto"
                            >
                                {exporting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        {t('reports.assignment_report.generating')}
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-4 h-4" />
                                        {t('reports.assignment_report.btn_export')}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Inventory Audit Card (Locked) */}
                    <div className="card opacity-60 relative overflow-hidden flex flex-col justify-between min-h-[300px]">
                        <div className="absolute top-0 right-0 p-4">
                            <span className="px-2.5 py-1 bg-slate-500/10 text-slate-600 rounded-lg text-xs font-mono font-bold tracking-wider">
                                PDF
                            </span>
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-between">
                            <div>
                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                                    <Calendar className="w-6 h-6 text-slate-400" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">{t('reports.inventory_audit.title')}</h3>
                                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                                    {t('reports.inventory_audit.description')}
                                </p>
                            </div>
                            <button disabled className="w-full btn btn-secondary cursor-not-allowed mt-auto">
                                {t('reports.inventory_audit.locked')}
                            </button>
                        </div>
                    </div>

                    {/* Department Distribution Table Card */}
                    <div className="card col-span-full flex flex-col">
                        <div className="p-6 border-b border-slate-100/50 dark:border-slate-800/50 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">{t('reports.department_summary.title')}</h3>
                                <p className="text-sm text-slate-500 mt-1">{t('reports.department_summary.description')}</p>
                            </div>
                            <button 
                                onClick={fetchDeptSummary}
                                className="p-2.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 border border-slate-100/50 dark:border-slate-800/50 rounded-xl transition-all text-slate-400 hover:text-brand-600"
                                title="Refresh"
                            >
                                <RefreshCcw className={`w-4 h-4 ${loadingDepts ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50/50 dark:bg-slate-800/30 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100/50 dark:border-slate-800/50">
                                    <tr>
                                        <th className="px-6 py-4">{t('reports.department_summary.table.department')}</th>
                                        <th className="px-6 py-4 text-center">{t('reports.department_summary.table.total_assets')}</th>
                                        <th className="px-6 py-4">{t('reports.department_summary.table.categories')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/50">
                                    {deptSummary.length === 0 && !loadingDepts && (
                                        <tr>
                                            <td colSpan={3} className="px-6 py-8 text-center text-slate-400 text-sm">
                                                No department data available
                                            </td>
                                        </tr>
                                    )}
                                    {deptSummary.map((dept, i) => (
                                        <tr key={i} className="hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors">
                                            <td className="px-6 py-4 font-bold text-slate-900 uppercase text-sm">
                                                {dept.department}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-500/10 text-brand-600 dark:text-amber-500 font-bold text-sm">
                                                    {dept.totalAssets}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {Object.entries(dept.categories).map(([cat, count]) => (
                                                        <span key={cat} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg my-filter-card text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                                                            {cat}: <span className="text-brand-600 dark:text-amber-500 font-mono">{count as number}</span>
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Reports;
