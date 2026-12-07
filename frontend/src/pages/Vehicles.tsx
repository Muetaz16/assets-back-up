import React, { useState, useEffect } from 'react';
import { 
    Car, 
    Plus, 
    Search, 
    Wrench, 
    AlertTriangle, 
    CheckCircle2, 
    Download,
    User,
    Gauge,
    Hash,
    Trash2,
    FileText,
    FileBarChart,
    Edit2
} from 'lucide-react';
import api from '../api/client';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';

const VehiclesPage = () => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const { user } = useAuth();
    const canEdit = user?.role === 'ADMIN' || user?.canEditVehicles;
    
    const [vehicles, setVehicles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showLogModal, setShowLogModal] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
    const [editingVehicle, setEditingVehicle] = useState<any>(null);

    const fetchVehicles = async () => {
        try {
            setLoading(true);
            const res = await api.get('/vehicles');
            setVehicles(res.data);
        } catch (error) {
            toast.error(isRtl ? 'حدث خطأ في جلب البيانات' : 'Error fetching vehicles');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    const handleDeleteVehicle = async (id: string) => {
        if (!window.confirm(isRtl ? 'هل أنت متأكد من حذف هذه المركبة؟' : 'Are you sure you want to delete this vehicle?')) return;
        try {
            await api.delete(`/vehicles/${id}`);
            toast.success(isRtl ? 'تم حذف المركبة بنجاح' : 'Vehicle deleted successfully');
            fetchVehicles();
        } catch (error) {
            toast.error('Error');
        }
    };

    const handleDownloadVoucher = async (logId: string) => {
        try {
            toast.loading(isRtl ? 'جاري التحضير...' : 'Preparing...', { id: 'v' });
            const response = await api.get(`/vehicles/voucher/${logId}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `MaintenanceVoucher-${logId}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم التحميل' : 'Downloaded', { id: 'v' });
        } catch (error) {
            toast.error('Error', { id: 'v' });
        }
    };

    const handleExportAll = async () => {
        try {
            toast.loading(isRtl ? 'جاري تصدير الكل...' : 'Exporting All...', { id: 'ea' });
            const response = await api.get('/vehicles/export/all', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'FleetReport.docx');
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم التصدير' : 'Exported Successfully', { id: 'ea' });
        } catch (error) {
            toast.error('Error', { id: 'ea' });
        }
    };

    const handleExportHistory = async (id: string, plate: string) => {
        try {
            toast.loading(isRtl ? 'جاري تصدير السجل...' : 'Exporting History...', { id: 'eh' });
            const response = await api.get(`/vehicles/${id}/history`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `History-${plate}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم التصدير' : 'Exported successfully', { id: 'eh' });
        } catch (error) {
            toast.error('Error', { id: 'eh' });
        }
    };

    const getStatus = (v: any) => {
        if (!v.lastServiceKM) return { label: isRtl ? 'بحاجة لصيانة' : 'Needs Service', color: 'text-rose-500', bg: 'bg-rose-50', icon: AlertTriangle };
        
        // Time based check
        const daysSince = v.lastServiceDate ? differenceInDays(new Date(), new Date(v.lastServiceDate)) : 999;
        const intervalDays = v.maintenanceIntervalDays || 60;
        
        // KM based check
        const currentKM = v.currentOdometer || 0;
        const lastKM = v.lastServiceKM || 0;
        const intervalKM = v.maintenanceIntervalKM || 4000;
        const kmDue = lastKM + intervalKM;
        const kmRemaining = kmDue - currentKM;

        if (daysSince >= intervalDays || currentKM >= kmDue) {
            return { label: isRtl ? 'صيانة متأخرة' : 'Overdue', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
        }
        
        if (daysSince >= intervalDays - 7 || kmRemaining <= 500) {
            return { label: isRtl ? 'صيانة قريبة' : 'Due Soon', color: 'text-amber-500', bg: 'bg-amber-50', icon: AlertTriangle };
        }
        
        return { label: isRtl ? 'حالة ممتازة' : 'Good Condition', color: 'text-emerald-500', bg: 'bg-emerald-50', icon: CheckCircle2 };
    };

    const filteredVehicles = vehicles.filter(v => {
        const s = search.toLowerCase();
        return (
            v.makeModel.toLowerCase().includes(s) || 
            v.plateNumber.toLowerCase().includes(s) ||
            (v.currentDriver || '').toLowerCase().includes(s) ||
            (v.chassisNumber || '').toLowerCase().includes(s)
        );
    });

    return (
        <div className="flex-1 p-8 overflow-auto bg-[#F8FAFC]">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-white rounded-3xl shadow-sm border border-slate-200 flex items-center justify-center text-indigo-600">
                            <Car size={32} strokeWidth={1.5} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                                {isRtl ? 'إدارة المركبات' : 'Vehicle Management'}
                            </h1>
                            <p className="text-slate-500 font-medium mt-1">
                                {isRtl ? 'تتبع الصيانة الدورية وتغيير الزيت' : 'Track routine maintenance and oil changes'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input 
                                type="text"
                                placeholder={isRtl ? 'بحث...' : 'Search...'}
                                className="pl-12 pr-4 py-3.5 bg-white border-none rounded-2xl shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500/10 transition-all text-sm font-medium w-64"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <button 
                            onClick={handleExportAll}
                            className="bg-white hover:bg-slate-50 text-slate-700 px-6 py-4 rounded-2xl font-bold flex items-center gap-2 border border-slate-200 transition-all active:scale-95 shadow-sm"
                        >
                            <FileBarChart size={20} className="text-indigo-500" />
                            {isRtl ? 'تصدير الكل' : 'Export All'}
                        </button>
                        {canEdit && (
                            <button 
                                onClick={() => setShowAddModal(true)}
                                className="bg-indigo-600 hover:bg-black text-white px-6 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-indigo-100"
                            >
                                <Plus size={20} />
                                {isRtl ? 'إضافة مركبة' : 'Add Vehicle'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                                <Car size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'إجمالي المركبات' : 'Total Vehicles'}</p>
                                <h3 className="text-2xl font-black text-slate-800">{vehicles.length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
                                <Wrench size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تحتاج صيانة' : 'Service Due'}</p>
                                <h3 className="text-2xl font-black text-slate-800">
                                    {vehicles.filter(v => getStatus(v).label !== (isRtl ? 'حالة ممتازة' : 'Good Condition')).length}
                                </h3>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredVehicles.map((vehicle) => {
                        const status = getStatus(vehicle);
                        return (
                            <div key={vehicle.id} className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group">
                                <div className="p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                                            <Car size={24} />
                                        </div>
                                        <div className={clsx("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5", status.bg, status.color)}>
                                            <status.icon size={12} />
                                            {status.label}
                                        </div>
                                    </div>

                                    <div className="space-y-1 mb-8">
                                        <h3 className="text-xl font-black text-slate-800 leading-tight">{vehicle.makeModel}</h3>
                                        <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                                            <Hash size={14} />
                                            <span>{vehicle.plateNumber}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pb-8 border-b border-slate-50">
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{isRtl ? 'السائق الحالي' : 'Current Driver'}</p>
                                            <div className="flex items-center gap-2 text-slate-600 font-bold text-xs">
                                                <User size={12} className="text-indigo-400" />
                                                <span>{vehicle.currentDriver || '---'}</span>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{isRtl ? 'مركز التكلفة' : 'Cost Center'}</p>
                                            <div className="flex items-center gap-2 text-slate-600 font-bold text-xs">
                                                <Hash size={12} className="text-amber-400" />
                                                <span>{vehicle.costCenter || '---'}</span>
                                            </div>
                                        </div>
                                        <div className="space-y-1 col-span-2">
                                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{isRtl ? 'آخر قراءة عداد' : 'Last Odometer'}</p>
                                            <div className="flex items-center gap-2 text-slate-600 font-bold text-xs">
                                                <Gauge size={12} className="text-indigo-400" />
                                                <span>{vehicle.lastServiceKM} KM</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-8 flex items-center justify-between">
                                            {canEdit && (
                                                <button 
                                                    onClick={() => { setSelectedVehicle(vehicle); setShowLogModal(true); }}
                                                    className="flex items-center gap-2 text-indigo-600 hover:text-black font-black text-xs transition-colors"
                                                >
                                                    <Wrench size={14} />
                                                    {isRtl ? 'تسجيل صيانة' : 'Log Maintenance'}
                                                </button>
                                            )}
                                        <div className="flex items-center gap-2">
                                            {vehicle.maintenanceLogs && vehicle.maintenanceLogs.length > 0 && (
                                                <button 
                                                    onClick={() => handleDownloadVoucher(vehicle.maintenanceLogs[0].id)}
                                                    className="p-2 text-slate-300 hover:text-emerald-500 transition-colors"
                                                    title={isRtl ? 'تحميل السند' : 'Download Voucher'}
                                                >
                                                    <Download size={16} />
                                                </button>
                                            )}
                                            <button 
                                                onClick={() => handleExportHistory(vehicle.id, vehicle.plateNumber)}
                                                className="p-2 text-slate-300 hover:text-indigo-500 transition-colors"
                                                title={isRtl ? 'تقرير السجل' : 'History Report'}
                                            >
                                                <FileText size={16} />
                                            </button>
                                            {canEdit && (
                                                <>
                                                    <button 
                                                        onClick={() => {
                                                            setEditingVehicle(vehicle);
                                                            setShowEditModal(true);
                                                        }}
                                                        className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                                                        title={isRtl ? 'تعديل' : 'Edit'}
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDeleteVehicle(vehicle.id)}
                                                        className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                
                {filteredVehicles.length === 0 && !loading && (
                    <div className="bg-white p-20 rounded-[3rem] border border-slate-200 border-dashed flex flex-col items-center justify-center text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-4">
                            <Car size={40} />
                        </div>
                        <h3 className="text-xl font-black text-slate-800">{isRtl ? 'لا يوجد مركبات' : 'No Vehicles'}</h3>
                        <p className="text-slate-400 text-sm mt-1">{isRtl ? 'ابدأ بإضافة مركبة جديدة للنظام' : 'Start by adding a new vehicle to the registry.'}</p>
                    </div>
                )}
            </div>

            {showAddModal && <AddVehicleModal onClose={() => setShowAddModal(false)} onAdded={() => { fetchVehicles(); setShowAddModal(false); }} />}
            {showLogModal && selectedVehicle && <LogMaintenanceModal vehicle={selectedVehicle} onClose={() => { setShowLogModal(false); setSelectedVehicle(null); }} onAdded={() => { fetchVehicles(); setShowLogModal(false); }} />}
            {showEditModal && editingVehicle && <EditVehicleModal vehicle={editingVehicle} onClose={() => { setShowEditModal(false); setEditingVehicle(null); }} onSuccess={() => { fetchVehicles(); setShowEditModal(false); }} />}
        </div>
    );
};

const AddVehicleModal = ({ onClose, onAdded }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        makeModel: '',
        plateNumber: '',
        chassisNumber: '',
        currentDriver: '',
        costCenter: '',
        currentOdometer: '',
        lastServiceKM: '',
        lastServiceDate: new Date().toISOString().split('T')[0],
        maintenanceIntervalKM: '4000',
        defaultSupplier: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            await api.post('/vehicles', formData);
            toast.success(isRtl ? 'تمت الإضافة' : 'Added successfully');
            onAdded();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl p-10 animate-in zoom-in-95">
                <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-6">
                        <Car size={32} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'إضافة مركبة جديدة' : 'Add New Vehicle'}</h3>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'نوع المركبة' : 'Vehicle Type'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                placeholder="e.g., Toyota Prado"
                                value={formData.makeModel}
                                onChange={(e) => setFormData({...formData, makeModel: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'رقم اللوحة' : 'Plate Number'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold uppercase"
                                placeholder="..."
                                value={formData.plateNumber}
                                onChange={(e) => setFormData({...formData, plateNumber: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5 col-span-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'رقم الهيكل' : 'Chassis Number'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold font-mono"
                                placeholder="..."
                                value={formData.chassisNumber}
                                onChange={(e) => setFormData({...formData, chassisNumber: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'السائق' : 'Driver'}</label>
                            <input 
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                placeholder="..."
                                value={formData.currentDriver}
                                onChange={(e) => setFormData({...formData, currentDriver: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'مركز التكلفة' : 'Cost Center'}</label>
                            <input 
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                placeholder="..."
                                value={formData.costCenter}
                                onChange={(e) => setFormData({...formData, costCenter: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5 col-span-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                                {isRtl ? 'العداد الحالي للمركبة (كم)' : 'Current Vehicle Odometer (KM)'}
                            </label>
                            <input 
                                required
                                type="number"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-900"
                                placeholder="..."
                                value={formData.currentOdometer}
                                onChange={(e) => setFormData({...formData, currentOdometer: e.target.value})}
                            />
                        </div>

                        <div className="space-y-1.5 ">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                                {isRtl ? 'إجمالي العداد عند آخر تغيير زيت (كم)' : 'Odometer at Last Oil Change (KM)'}
                            </label>
                            <input 
                                required
                                type="number"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black text-indigo-600"
                                placeholder="..."
                                value={formData.lastServiceKM}
                                onChange={(e) => setFormData({...formData, lastServiceKM: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                                {isRtl ? 'تاريخ آخر تغيير زيت' : 'Date of Last Oil Change'}
                            </label>
                            <input 
                                required
                                type="date"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.lastServiceDate}
                                onChange={(e) => setFormData({...formData, lastServiceDate: e.target.value})}
                            />
                        </div>

                        <div className="space-y-1.5 col-span-2">
                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-2">
                                {isRtl ? 'يتم تغيير الزيت كل (كم)' : 'Oil Change Interval (KM)'}
                            </label>
                            <input 
                                required
                                type="number"
                                className="w-full px-5 py-3.5 bg-indigo-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black text-indigo-600"
                                placeholder="4000"
                                value={formData.maintenanceIntervalKM}
                                onChange={(e) => setFormData({...formData, maintenanceIntervalKM: e.target.value})}
                            />
                        </div>

                    </div>

                    <div className="pt-6 flex flex-col gap-3">
                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full py-5 bg-indigo-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-95"
                        >
                            {loading ? '...' : (isRtl ? 'حفظ المركبة' : 'Save Vehicle')}
                        </button>
                        <button type="button" onClick={onClose} className="w-full py-3 text-slate-400 font-bold text-sm">
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const LogMaintenanceModal = ({ vehicle, onClose, onAdded }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        description: '',
        odometerReading: '',
        supplier: vehicle.defaultSupplier || '',
        costCenter: vehicle.costCenter || '',
        cost: '',
        serviceDate: format(new Date(), 'yyyy-MM-dd')
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            await api.post(`/vehicles/${vehicle.id}/maintenance`, formData);
            toast.success(isRtl ? 'تم تسجيل الصيانة' : 'Maintenance logged');
            onAdded();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl p-10 animate-in zoom-in-95">
                <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 mb-6">
                        <Wrench size={32} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'تسجيل صيانة' : 'Log Maintenance'}</h3>
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">{vehicle.makeModel} • {vehicle.plateNumber}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'بيان الصيانة' : 'Service Description'}</label>
                        <input 
                            required
                            className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                            placeholder={isRtl ? 'مثلاً: تغيير زيت وفلتر' : 'e.g., Oil and filter change'}
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'قراءة العداد (KM)' : 'Odometer Reading'}</label>
                            <input 
                                required
                                type="number"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black text-indigo-600"
                                placeholder="..."
                                value={formData.odometerReading}
                                onChange={(e) => setFormData({...formData, odometerReading: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'التاريخ' : 'Date'}</label>
                            <input 
                                required
                                type="date"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.serviceDate}
                                onChange={(e) => setFormData({...formData, serviceDate: e.target.value})}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'مركز التكلفة' : 'Cost Center'}</label>
                            <input 
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.costCenter}
                                onChange={(e) => setFormData({...formData, costCenter: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'التكلفة' : 'Cost'}</label>
                            <input 
                                type="number"
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                placeholder="0.00"
                                onChange={(e) => setFormData({...formData, cost: e.target.value} as any)}
                            />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'المورد' : 'Supplier'}</label>
                        <input 
                            className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                            value={formData.supplier}
                            onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                        />
                    </div>

                    <div className="pt-6 flex flex-col gap-3">
                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full py-5 bg-emerald-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-95"
                        >
                            {loading ? '...' : (isRtl ? 'تأكيد وحفظ البيان' : 'Confirm & Save Log')}
                        </button>
                        <button type="button" onClick={onClose} className="w-full py-3 text-slate-400 font-bold text-sm">
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const EditVehicleModal = ({ vehicle, onClose, onSuccess }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        makeModel: vehicle.makeModel || '',
        plateNumber: vehicle.plateNumber || '',
        chassisNumber: vehicle.chassisNumber || '',
        currentDriver: vehicle.currentDriver || '',
        costCenter: vehicle.costCenter || '',
        currentOdometer: vehicle.currentOdometer?.toString() || '',
        lastServiceKM: vehicle.lastServiceKM?.toString() || '',
        lastServiceDate: vehicle.lastServiceDate ? new Date(vehicle.lastServiceDate).toISOString().split('T')[0] : '',
        maintenanceIntervalKM: vehicle.maintenanceIntervalKM?.toString() || '4000',
        defaultSupplier: vehicle.defaultSupplier || ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            await api.put(`/vehicles/${vehicle.id}`, formData);
            toast.success(isRtl ? 'تم تحديث البيانات' : 'Vehicle updated');
            onSuccess();
        } catch (error: any) {
            toast.error('Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl p-10 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
                <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-6">
                        <Edit2 size={32} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'تعديل بيانات المركبة' : 'Edit Vehicle Details'}</h3>
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">{vehicle.makeModel} • {vehicle.plateNumber}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'الموديل' : 'Make/Model'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.makeModel}
                                onChange={(e) => setFormData({...formData, makeModel: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'رقم اللوحة' : 'Plate Number'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.plateNumber}
                                onChange={(e) => setFormData({...formData, plateNumber: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'رقم الهيكل' : 'Chassis Number'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.chassisNumber}
                                onChange={(e) => setFormData({...formData, chassisNumber: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'مركز التكلفة' : 'Cost Center'}</label>
                            <input 
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold"
                                value={formData.costCenter}
                                onChange={(e) => setFormData({...formData, costCenter: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-2">{isRtl ? 'السائق / المالك الحالي' : 'Current Driver/Owner'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-indigo-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black"
                                value={formData.currentDriver}
                                onChange={(e) => setFormData({...formData, currentDriver: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                        <div className="space-y-1.5 col-span-2">
                             <label className="text-[10px] font-black text-amber-500 uppercase tracking-widest px-2">{isRtl ? 'عداد السيارة الحالي (KM)' : 'Current Vehicle Odometer (KM)'}</label>
                             <input 
                                 required
                                 type="number"
                                 className="w-full px-5 py-3.5 bg-amber-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black text-amber-600"
                                 value={formData.currentOdometer}
                                 onChange={(e) => setFormData({...formData, currentOdometer: e.target.value})}
                             />
                        </div>
                        <div className="space-y-1.5 col-span-2">
                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-2">{isRtl ? 'يتم تغيير الزيت كل (كم)' : 'Oil Change Every (KM)'}</label>
                            <input 
                                required
                                type="number"
                                className="w-full px-5 py-3.5 bg-indigo-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-black text-indigo-600"
                                value={formData.maintenanceIntervalKM}
                                onChange={(e) => setFormData({...formData, maintenanceIntervalKM: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="pt-6 flex flex-col gap-3">
                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full py-5 bg-indigo-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-95"
                        >
                            {loading ? '...' : (isRtl ? 'حفظ التعديلات' : 'Save Changes')}
                        </button>
                        <button type="button" onClick={onClose} className="w-full py-3 text-slate-400 font-bold text-sm">
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default VehiclesPage;
