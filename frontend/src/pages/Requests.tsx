import React, { useEffect, useState } from 'react';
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
    Edit2
} from 'lucide-react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

interface RequestItem {
    id?: string;
    itemDescription: string;
    unit: string;
    requestedQty: number;
    receivedQty?: number | null;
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
    site: string;
    status: string;
    items: RequestItem[];
    createdAt: string;
}

const Requests = () => {
    const [requests, setRequests] = useState<AssetRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState<AssetRequest | null>(null);
    const [formData, setFormData] = useState({
        recipientName: '',
        unit: '',
        department: '',
        site: '',
        receiveDate: format(new Date(), 'yyyy-MM-dd'),
        items: [{ itemDescription: '', unit: 'Each', requestedQty: 1, isAsset: true, remarks: '' }] as RequestItem[]
    });

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const { data } = await api.get('/requests');
            setRequests(data);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = () => {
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
            unit: '',
            department: '',
            site: '',
            receiveDate: format(new Date(), 'yyyy-MM-dd'),
            items: [{ itemDescription: '', unit: 'Each', requestedQty: 1, isAsset: true, remarks: '' }]
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingRequest) {
                await api.put(`/requests/${editingRequest.id}`, formData);
                toast.success('Request updated successfully');
            } else {
                await api.post('/requests', formData);
                toast.success('Request created successfully');
            }
            closeModal();
            fetchRequests();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save request');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Delete this request? This cannot be undone.')) return;
        try {
            await api.delete(`/requests/${id}`);
            toast.success('Request deleted');
            fetchRequests();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const handleDownloadWord = (id: string) => {
        const token = localStorage.getItem('token');
        window.open(`${import.meta.env.VITE_API_URL}/requests/${id}/word?token=${token}`, '_blank');
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title="Asset Requests" />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Requests History</h2>
                        <p className="text-sm text-slate-500">Manage internal department requests for IT assets</p>
                    </div>
                    <button onClick={() => setIsModalOpen(true)} className="btn btn-primary gap-2">
                        <Plus className="w-4 h-4" />
                        Create New Request
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {requests.map((request) => (
                        <div key={request.id} className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md transition-shadow">
                            <div className="flex items-start gap-4 flex-1">
                                <div className="p-3 bg-brand-50 rounded-xl">
                                    <ShoppingCart className="w-6 h-6 text-brand-600" />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-slate-900">{request.requestNumber}</h3>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-orange-100 text-orange-700">
                                            {request.status}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                                        <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {request.recipientName}</span>
                                        <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {request.department}</span>
                                        <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {request.site}</span>
                                        <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {format(new Date(request.receiveDate), 'MMM dd, yyyy')}</span>
                                    </div>
                                    <div className="mt-2 text-xs font-medium text-slate-400">
                                        {request.items.length} items requested
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button onClick={() => handleDownloadWord(request.id)} className="btn btn-secondary p-2.5 text-blue-600 hover:text-blue-700" title="Download Word Document">
                                    <FileText className="w-4 h-4" />
                                </button>
                                <button onClick={() => openEditModal(request)} className="btn btn-secondary p-2.5" title="Edit Request">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(request.id)} className="btn btn-secondary p-2.5 text-red-500 hover:text-red-600" title="Delete Request">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}

                    {!loading && requests.length === 0 && (
                        <div className="p-20 text-center card">
                            <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">No requests found</p>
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
                                {editingRequest ? `Edit Request: ${editingRequest.requestNumber}` : 'Create New Asset Request'}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
                        </div>

                        <form onSubmit={handleSave} className="flex-1 overflow-auto p-6 space-y-6">
                            {/* Requester Info Section */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Recipient Name</label>
                                    <input required className="input" value={formData.recipientName} onChange={e => setFormData({ ...formData, recipientName: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">Date of Receive</label>
                                    <input type="date" required className="input" value={formData.receiveDate} onChange={e => setFormData({ ...formData, receiveDate: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">Unit/Section</label>
                                    <input required className="input" value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">Department</label>
                                    <input required className="input" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="label">Site / Location</label>
                                    <input required className="input" value={formData.site} onChange={e => setFormData({ ...formData, site: e.target.value })} />
                                </div>
                            </div>

                            <hr className="border-slate-100" />

                            {/* Items Section */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-slate-800">Requested Items</h4>
                                    <button type="button" onClick={handleAddItem} className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1">
                                        <Plus className="w-3 h-3" /> Add Item
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.items.map((item, index) => (
                                        <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-3 rounded-lg border border-slate-200">
                                            <div className="col-span-12 md:col-span-4">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Item Description</label>
                                                <input required className="input py-1.5 text-sm" value={item.itemDescription} onChange={e => handleItemChange(index, 'itemDescription', e.target.value)} />
                                            </div>
                                            <div className="col-span-6 md:col-span-2">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Unit</label>
                                                <input required className="input py-1.5 text-sm" value={item.unit} onChange={e => handleItemChange(index, 'unit', e.target.value)} />
                                            </div>
                                            <div className="col-span-6 md:col-span-1">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Qty</label>
                                                <input type="number" required min="1" className="input py-1.5 text-sm" value={item.requestedQty} onChange={e => handleItemChange(index, 'requestedQty', Number(e.target.value) || '')} />
                                            </div>
                                            <div className="col-span-6 md:col-span-3">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Remarks</label>
                                                <input className="input py-1.5 text-sm" value={item.remarks} onChange={e => handleItemChange(index, 'remarks', e.target.value)} />
                                            </div>
                                            <div className="col-span-3 md:col-span-1 flex items-center justify-center pb-2">
                                                <label className="flex flex-col items-center gap-1 cursor-pointer">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Asset?</span>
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
                                <button type="button" onClick={closeModal} className="btn btn-secondary px-6">Cancel</button>
                                <button type="submit" className="btn btn-primary px-10">
                                    {editingRequest ? 'Update Request' : 'Create & Save'}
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
