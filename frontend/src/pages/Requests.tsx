import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import {
    ShoppingCart,
    Plus,
    Trash2,
    FileText,
    Calendar,
    User,
    Building2,
    MapPin,
    Edit2,
    Check,
    X
} from 'lucide-react';
import Header from '../components/layout/Header';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

// MEMOIZATION: Prevent unnecessary re-renders of the Request Item list
const MemoizedRequestItem = React.memo(({ item, idx, onUpdate }: { 
    item: RequestItem; 
    idx: number; 
    onUpdate: (idx: number, newState: boolean | null) => void 
}) => {
    const { t } = useTranslation();
    return (
        <div className="flex items-center justify-between text-sm py-1 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors px-2 rounded">
            <span className="text-slate-700 font-medium truncate max-w-[200px]">{item.itemDescription}</span>
            <div className="flex gap-6">
                <div 
                    onClick={() => onUpdate(idx, item.isInStock === true ? null : true)}
                    className="flex items-center gap-2 cursor-pointer select-none group"
                >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                        item.isInStock === true ? 'bg-green-600 border-green-600 scale-110' : 'bg-white border-slate-300 group-hover:border-green-400'
                    }`}>
                        {item.isInStock === true && <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />}
                    </div>
                    <span className={`text-[10px] font-bold uppercase transition-colors ${item.isInStock === true ? 'text-green-600' : 'text-slate-500 group-hover:text-green-600'}`}>
                        {t('requests.stock_status.in_stock')}
                    </span>
                </div>

                <div 
                    onClick={() => onUpdate(idx, item.isInStock === false ? null : false)}
                    className="flex items-center gap-2 cursor-pointer select-none group"
                >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                        item.isInStock === false ? 'bg-orange-600 border-orange-600 scale-110' : 'bg-white border-slate-300 group-hover:border-orange-400'
                    }`}>
                        {item.isInStock === false && <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />}
                    </div>
                    <span className={`text-[10px] font-bold uppercase transition-colors ${item.isInStock === false ? 'text-orange-600' : 'text-slate-500 group-hover:text-orange-600'}`}>
                        {t('requests.stock_status.to_buy')}
                    </span>
                </div>
            </div>
        </div>
    );
});

interface RequestItem {
    id?: string;
    itemDescription: string;
    unit: string;
    requestedQty: number;
    receivedQty?: number | null;
    isInStock?: boolean | null;
    isAsset: boolean;
    remarks: string;
}

interface AssetRequest {
    id: string;
    requestNumber: string;
    receiveDate: string;
    recipientName: string;
    unit: string;
    department: string;
    groupId?: string | null;
    departmentId?: string | null;
    unitId?: string | null;
    site: string;
    status: string;
    items: RequestItem[];
    createdAt: string;
}

const Requests = () => {
    const { user: authUser } = useAuth();
    const { t } = useTranslation();
    const [requests, setRequests] = useState<AssetRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING_DEPT' | 'PENDING_IT' | 'PENDING_DIRECTOR' | 'PENDING_OOSD' | 'APPROVED'>('ALL');
    const [departments, setDepartments] = useState<any[]>([]);
    const [units, setUnits] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState<AssetRequest | null>(null);
    const [formData, setFormData] = useState({
        recipientName: '',
        unit: authUser?.unit || '',
        department: authUser?.department || '',
        groupId: authUser?.groupId || '',
        departmentId: authUser?.departmentId || '',
        unitId: authUser?.unitId || '',
        site: '',
        receiveDate: format(new Date(), 'yyyy-MM-dd'),
        items: [{ itemDescription: '', unit: 'Each', requestedQty: 1, isAsset: true, remarks: '' }] as RequestItem[]
    });

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const [rRes, dRes, unRes] = await Promise.all([
                api.get('/requests'),
                api.get('/org/departments'),
                api.get('/org/units')
            ]);
            setRequests(rRes.data);
            setDepartments(dRes.data);
            setUnits(unRes.data);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id: string) => {
        // Find the request to check if it's in ASSET_MANAGEMENT_APPROVAL stage
        const req = requests.find(r => r.id === id);
        if (req && req.status === 'PENDING_IT_APPROVAL') {
            const allMarked = req.items.every(item => item.isInStock !== null);
            if (!allMarked) {
                toast.error(t('requests.validation.verify_stock'));
                return;
            }
        }

        try {
            await api.put(`/requests/${id}/approve`);
            toast.success(t('requests.approve_success'));
            fetchRequests();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to approve');
        }
    };

    const handleReject = async (id: string) => {
        if (!window.confirm(t('requests.confirm.reject'))) return;
        try {
            await api.put(`/requests/${id}/reject`);
            toast.error(t('requests.reject_success'));
            fetchRequests();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to reject');
        }
    };

    const handleAddItem = () => {
        if (formData.items.length >= 5) {
            toast.error(t('requests.validation.limit_error'));
            return;
        }
        setFormData({
            ...formData,
            items: [...formData.items, { itemDescription: '', unit: 'Each', requestedQty: 1, isAsset: true, remarks: '' }]
        });
    };

    const handleRemoveItem = (index: number) => {
        if (formData.items.length === 1) return;
        const newItems = [...formData.items];
        newItems.splice(index, 1);
        setFormData({ ...formData, items: newItems });
    };

    const handleItemChange = (index: number, field: keyof RequestItem, value: any) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setFormData({ ...formData, items: newItems });
    };

    const openEditModal = (request: AssetRequest) => {
        setEditingRequest(request);
        setFormData({
            recipientName: request.recipientName,
            unit: request.unit,
            department: request.department,
            groupId: request.groupId || '',
            departmentId: request.departmentId || '',
            unitId: request.unitId || '',
            site: request.site,
            receiveDate: format(new Date(request.receiveDate), 'yyyy-MM-dd'),
            items: request.items.map(item => ({
                itemDescription: item.itemDescription,
                unit: item.unit,
                requestedQty: item.requestedQty,
                receivedQty: item.receivedQty,
                isAsset: item.isAsset,
                remarks: item.remarks || ''
            }))
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingRequest(null);
        setFormData({
            recipientName: '',
            unit: authUser?.unit || '',
            department: authUser?.department || '',
            groupId: authUser?.groupId || '',
            departmentId: authUser?.departmentId || '',
            unitId: authUser?.unitId || '',
            site: '',
            receiveDate: format(new Date(), 'yyyy-MM-dd'),
            items: [{ itemDescription: '', unit: 'Each', requestedQty: 1, isAsset: true, remarks: '' }]
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Resolve names if missing
        const payload = { ...formData };
        if (!payload.department && payload.departmentId) {
            const dept = departments.find(d => d.id === payload.departmentId);
            if (dept) payload.department = dept.name;
        }
        if (!payload.unit && payload.unitId) {
            const unitObj = units.find(u => u.id === payload.unitId);
            if (unitObj) payload.unit = unitObj.name;
        }

        try {
            if (editingRequest) {
                await api.put(`/requests/${editingRequest.id}`, payload);
                toast.success(t('requests.update_success'));
            } else {
                await api.post('/requests', payload);
                toast.success(t('requests.add_success'));
            }
            closeModal();
            fetchRequests();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save request');
        }
    };


    const handleDelete = async (id: string) => {
        if (!window.confirm(t('requests.confirm.delete'))) return;
        try {
            await api.delete(`/requests/${id}`);
            toast.success(t('requests.delete_success'));
            fetchRequests();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const handleDownloadWord = (id: string) => {
        const token = localStorage.getItem('token');
        window.open(`${import.meta.env.VITE_API_URL}/requests/${id}/word?token=${token}`, '_blank');
    };

    const handleDownloadBuyingList = (id: string) => {
        const token = localStorage.getItem('token');
        window.open(`${import.meta.env.VITE_API_URL}/requests/${id}/buying-list?token=${token}`, '_blank');
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title={t('requests.title')} />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">{t('requests.history_title')}</h2>
                        <p className="text-sm text-slate-500">{t('requests.history_subtitle')}</p>
                    </div>
                    {(authUser?.role !== 'ASSET_MANAGER' && authUser?.role !== 'HEAD_DIRECTOR') && (
                        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary gap-2">
                            <Plus className="w-4 h-4" />
                            {t('requests.add_request')}
                        </button>
                    )}
                </div>

                <div className="flex border-b border-slate-200 gap-6 overflow-x-auto pb-px">
    {(['ALL', 'PENDING_DEPT', 'PENDING_IT', 'PENDING_OOSD', 'APPROVED'] as const).map(tab => (
        <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-semibold transition-colors relative whitespace-nowrap ${
                activeTab === tab ? 'text-brand-600' : 'text-slate-400 hover:text-slate-600'
            }`}
        >
            {tab === 'PENDING_IT' ? t('requests.status_labels.pending_it') : 
             t(`requests.status_labels.${tab.toLowerCase().replace('_approval', '')}`)}
            {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 rounded-full" />}
        </button>
    ))}
</div>

                <div className="grid grid-cols-1 gap-4">
                    {React.useMemo(() => requests
                        .filter(r => {
                            if (activeTab === 'ALL') return true;
                             if (activeTab === 'PENDING_DEPT') return r.status === 'PENDING_DEPT_APPROVAL';
                             if (activeTab === 'PENDING_IT') return r.status === 'PENDING_IT_APPROVAL';
                             if (activeTab === 'PENDING_DIRECTOR') return r.status === 'PENDING_DIRECTOR_APPROVAL';
                             if (activeTab === 'PENDING_OOSD') return r.status === 'PENDING_OOSD_APPROVAL';
                             if (activeTab === 'APPROVED') return r.status === 'APPROVED';
                            return true;
                        }), [requests, activeTab])
                        .map((request) => {
                             const showApprove = 
                                 (authUser?.role === 'DEPT_HEAD' && request.status === 'PENDING_DEPT_APPROVAL') ||
                                 ((authUser?.role === 'ASSET_MANAGER' || authUser?.role === 'ADMIN') && request.status === 'PENDING_IT_APPROVAL') ||
                                 ((authUser?.role === 'OOSD' || authUser?.role === 'ADMIN') && (request.status === 'PENDING_OOSD_APPROVAL' || request.status === 'PENDING_DIRECTOR_APPROVAL'));

                             const statusColors: any = {
                                 'PENDING_DEPT_APPROVAL': { label: t('requests.status_labels.pending_dept'), color: 'bg-amber-100 text-amber-700' },
                                 'PENDING_IT_APPROVAL': { label: t('requests.status_labels.pending_it'), color: 'bg-blue-100 text-blue-700' },
                                 'PENDING_DIRECTOR_APPROVAL': { label: t('requests.status_labels.pending_director'), color: 'bg-purple-100 text-purple-700' },
                                 'PENDING_OOSD_APPROVAL': { label: t('requests.status_labels.pending_oosd'), color: 'bg-emerald-100 text-emerald-700' },
                                 'APPROVED': { label: t('requests.status_labels.approved'), color: 'bg-green-100 text-green-700' },
                                 'HANDED_OVER': { label: t('requests.status_labels.handed_over'), color: 'bg-emerald-100 text-emerald-700' },
                                 'REJECTED': { label: t('requests.status_labels.rejected'), color: 'bg-red-100 text-red-700' }
                             };

                            return (
                                <div key={request.id} className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md transition-shadow">
                                    <div className="flex items-start gap-4 flex-1">
                                        <div className="p-3 bg-brand-50 rounded-xl">
                                            <ShoppingCart className="w-6 h-6 text-brand-600" />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-bold text-slate-900">{request.requestNumber}</h3>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusColors[request.status]?.color || statusColors[request.status] || 'bg-slate-100 text-slate-600'}`}>
                                                    {statusColors[request.status]?.label || request.status.replace(/_/g, ' ')}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                                                <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {request.recipientName}</span>
                                                <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {departments.find(d => d.id === request.departmentId)?.name || request.department} / {units.find(u => u.id === request.unitId)?.name || request.unit}</span>
                                                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {request.site}</span>
                                                <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {format(new Date(request.receiveDate), 'MMM dd, yyyy')}</span>
                                            </div>
                                             <div className="mt-2 text-xs font-medium text-slate-400">
                                                 {t('requests.items_count', { count: request.items.length })}
                                             </div>
                                             
                                             {(authUser?.role === 'ASSET_MANAGER' || authUser?.role === 'ADMIN') && request.status === 'PENDING_IT_APPROVAL' && (
                                                 <div className="mt-4 space-y-3 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                                     <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t('requests.inventory_verification')}</h4>
                                                     {request.items.map((item, idx) => (
                                                         <MemoizedRequestItem 
                                                            key={item.id || idx}
                                                            item={item}
                                                            idx={idx}
                                                            onUpdate={async (i, newState) => {
                                                                // Optimistic UI (Dynamic Programming style state transition)
                                                                setRequests(prev => prev.map(r => r.id === request.id ? {
                                                                    ...r,
                                                                    items: r.items.map((it, idx2) => idx2 === i ? { ...it, isInStock: newState } : it)
                                                                } : r));

                                                                try {
                                                                    const updatedItems = request.items.map((it, idx2) => idx2 === i ? { ...it, isInStock: newState } : it);
                                                                    await api.put(`/requests/${request.id}`, { items: updatedItems });
                                                                    toast.success(t('requests.status_updated', { name: item.itemDescription }));
                                                                    // Vectorized fetch: No need for full refresh if optimistic is reliable, 
                                                                    // but we do it to sync version/ids if needed
                                                                } catch (err) {
                                                                    toast.error('Failed to sync stock status');
                                                                    fetchRequests();
                                                                }
                                                            }}
                                                         />
                                                     ))}
                                                 </div>
                                             )}
                                         </div>
                                     </div>

                                    <div className="flex items-center gap-2">
                                        {showApprove && (
                                            <>
                                                <button onClick={() => handleApprove(request.id)} className="btn bg-green-500 hover:bg-green-600 text-white p-2.5" title="Approve Request">
                                                    <Check className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => handleReject(request.id)} className="btn bg-red-500 hover:bg-red-600 text-white p-2.5" title="Reject Request">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </>
                                        )}
                                         {authUser?.role !== 'HEAD_DIRECTOR' && (
                                             <button onClick={() => handleDownloadWord(request.id)} className="btn btn-secondary p-2.5 text-blue-600 hover:text-blue-700" title="Download Full Request">
                                                 <FileText className="w-4 h-4" />
                                             </button>
                                         )}
                                         {request.items.some(i => i.isInStock === false) && (
                                             <button onClick={() => handleDownloadBuyingList(request.id)} className="btn btn-secondary p-2.5 text-orange-600 hover:text-orange-700" title="Download Buying List">
                                                 <ShoppingCart className="w-4 h-4" />
                                             </button>
                                         )}
                                        {(authUser?.id === (request as any).requesterId || authUser?.role === 'ADMIN') && (
                                            <>
                                                <button onClick={() => openEditModal(request)} className="btn btn-secondary p-2.5" title="Edit Request">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => handleDelete(request.id)} className="btn btn-secondary p-2.5 text-red-500 hover:text-red-600" title="Delete Request">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                    {!loading && requests.length === 0 && (
                        <div className="p-20 text-center card">
                            <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">{t('requests.no_requests')}</p>
                        </div>
                    )}
                </div>
            </main>

            {/* Request Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-4xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <h3 className="text-lg font-bold text-slate-800">
                                {editingRequest ? t('requests.modal.edit_title', { number: editingRequest.requestNumber }) : t('requests.modal.add_title')}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
                        </div>

                        <form onSubmit={handleSave} className="flex-1 overflow-auto p-6 space-y-6">
                            {/* Requester Info Section */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label">{t('requests.modal.recipient_name')}</label>
                                    <input required className="input" value={formData.recipientName} onChange={e => setFormData({ ...formData, recipientName: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">{t('requests.modal.date_receive')}</label>
                                    <input type="date" required className="input" value={formData.receiveDate} onChange={e => setFormData({ ...formData, receiveDate: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">{t('requests.modal.site_location')}</label>
                                    <input required className="input" value={formData.site} onChange={e => setFormData({ ...formData, site: e.target.value })} />
                                </div>
                                <div className="md:col-span-2 grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                    <div>
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.assigned_dept')}</label>
                                        <p className="text-sm font-bold text-slate-900">{departments.find(d => d.id === formData.departmentId)?.name || t('requests.modal.not_assigned')}</p>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.assigned_unit')}</label>
                                        <p className="text-sm font-bold text-slate-900">{units.find(u => u.id === formData.unitId)?.name || t('requests.modal.not_assigned')}</p>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Items Section */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-slate-800">{t('requests.modal.requested_items')}</h4>
                                    <button type="button" onClick={handleAddItem} className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1">
                                        <Plus className="w-3 h-3" /> {t('requests.modal.add_item')}
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.items.map((item, index) => (
                                        <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-3 rounded-lg border border-slate-200">
                                            <div className="col-span-12 md:col-span-4">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.item_desc')}</label>
                                                <input required className="input py-1.5 text-sm" value={item.itemDescription} onChange={e => handleItemChange(index, 'itemDescription', e.target.value)} />
                                            </div>
                                            <div className="col-span-6 md:col-span-2">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.unit')}</label>
                                                <input required className="input py-1.5 text-sm" value={item.unit} onChange={e => handleItemChange(index, 'unit', e.target.value)} />
                                            </div>
                                            <div className="col-span-6 md:col-span-1">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.qty')}</label>
                                                <input type="number" required min="1" className="input py-1.5 text-sm" value={item.requestedQty} onChange={e => handleItemChange(index, 'requestedQty', Number(e.target.value) || '')} />
                                            </div>
                                            <div className="col-span-6 md:col-span-3">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('requests.modal.remarks')}</label>
                                                <input className="input py-1.5 text-sm" value={item.remarks} onChange={e => handleItemChange(index, 'remarks', e.target.value)} />
                                            </div>
                                            <div className="col-span-3 md:col-span-1 flex items-center justify-center pb-2">
                                                <label className="flex flex-col items-center gap-1 cursor-pointer">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase">{t('requests.modal.is_asset')}</span>
                                                    <input type="checkbox" checked={item.isAsset} onChange={e => handleItemChange(index, 'isAsset', e.target.checked)} className="rounded text-brand-600" />
                                                </label>
                                            </div>
                                            <div className="col-span-3 md:col-span-1 flex items-center justify-end pb-1.5">
                                                <button type="button" onClick={() => handleRemoveItem(index)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="sticky bottom-0 bg-white pt-4 pb-2 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={closeModal} className="btn btn-secondary px-6">{t('common.cancel')}</button>
                                <button type="submit" className="btn btn-primary px-10">
                                    {editingRequest ? t('requests.modal.update_request') : t('requests.modal.create_save')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Requests;
