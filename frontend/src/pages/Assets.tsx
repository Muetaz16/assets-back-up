import React, { useEffect, useState, useRef } from 'react';
import api from '../api/client';
import {
    Package,
    Plus,
    Search,
    Tag,
    Edit2,
    Trash2,
    QrCode,
    Printer,
    X,
    Download
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { useSearch } from '../context/SearchContext';

const Assets = () => {
    const { searchQuery, setSearchQuery } = useSearch();
    const [assets, setAssets] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAsset, setEditingAsset] = useState<any>(null);
    const [qrAsset, setQrAsset] = useState<any>(null);
    const printRef = useRef<HTMLDivElement>(null);
    const [formData, setFormData] = useState({
        assetCode: '',
        categoryName: '',
        brand: '',
        model: '',
        serialNumber: '',
        specs: '',
        macAddress: '',
        purchaseDate: '',
        warrantyExpiry: '',
        status: 'IN_STOCK',
    });

    useEffect(() => {
        fetchAssets();
    }, [searchQuery]);

    const fetchAssets = async () => {
        try {
            const { data } = await api.get('/assets', { params: { search: searchQuery } });
            setAssets(data.assets);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(
                `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reports/assets/export`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!response.ok) throw new Error('Export failed');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Asset-Inventory-${new Date().toISOString().split('T')[0]}.xlsx`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            toast.error('Failed to export Excel file');
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingAsset) {
                await api.put(`/assets/${editingAsset.id}`, formData);
                toast.success('Asset updated successfully');
            } else {
                await api.post('/assets', formData);
                toast.success('Asset created successfully');
            }
            closeModal();
            fetchAssets();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save asset');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this asset? This cannot be undone.')) return;
        try {
            await api.delete(`/assets/${id}`);
            toast.success('Asset deleted successfully');
            fetchAssets();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete asset');
        }
    };

    const openEditModal = (asset: any) => {
        setEditingAsset(asset);
        setFormData({
            assetCode: asset.assetCode,
            categoryName: asset.category.name,
            brand: asset.brand,
            model: asset.model,
            serialNumber: asset.serialNumber,
            specs: asset.specs || '',
            macAddress: asset.macAddress || '',
            purchaseDate: asset.purchaseDate.split('T')[0],
            warrantyExpiry: asset.warrantyExpiry?.split('T')[0] || '',
            status: asset.status,
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAsset(null);
        setFormData({
            assetCode: '',
            categoryName: '',
            brand: '',
            model: '',
            serialNumber: '',
            specs: '',
            macAddress: '',
            purchaseDate: '',
            warrantyExpiry: '',
            status: 'IN_STOCK',
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'IN_STOCK': return 'bg-green-100 text-green-700';
            case 'ASSIGNED': return 'bg-blue-100 text-blue-700';
            case 'MAINTENANCE': return 'bg-orange-100 text-orange-700';
            case 'RETIRED': return 'bg-red-100 text-red-700';
            case 'SCRAPPED': return 'bg-slate-200 text-slate-800 font-bold';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title="Asset Inventory" />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 bg-white p-2 border border-slate-200 rounded-xl flex-1 max-w-lg">
                        <div className="flex items-center gap-2 pl-2">
                            <Search className="w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by code, brand, serial..."
                                className="bg-transparent border-none focus:ring-0 text-sm w-full"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <button className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-600 transition-colors">
                            Filter
                        </button>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleExport}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-sm font-semibold shadow-sm shadow-emerald-200 transition-all duration-150"
                            title="Download Excel"
                        >
                            <Download className="w-4 h-4" />
                            Export Excel
                        </button>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="btn btn-primary gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            Add New Asset
                        </button>
                    </div>
                </div>

                <style dangerouslySetInnerHTML={{ __html: `
                    @media print {
                        body * { visibility: hidden; }
                        #printable-label, #printable-label * { visibility: visible; }
                        #printable-label { 
                            position: absolute; 
                            left: 0; 
                            top: 0; 
                            width: 100%; 
                            display: flex; 
                            justify-content: center; 
                            align-items: center;
                            height: 100vh;
                        }
                    }
                `}} />

                <div className="card overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Asset Detail</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4">Serial Number</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {assets.map((asset) => (
                                <tr key={asset.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="font-bold text-slate-900">{asset.assetCode}</p>
                                            <p className="text-xs text-slate-500">{asset.brand} {asset.model}</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-600">
                                            <Tag className="w-3 h-3" />
                                            {asset.category.name}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-mono text-slate-600">{asset.serialNumber}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${getStatusColor(asset.status)}`}>
                                            {asset.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                                        <button
                                            onClick={() => setQrAsset(asset)}
                                            className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-blue-600"
                                            title="QR Code"
                                        >
                                            <QrCode className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => openEditModal(asset)}
                                            className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-brand-600"
                                            title="Edit Asset"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(asset.id)}
                                            className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-red-600"
                                            title="Delete Asset"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {assets.length === 0 && !loading && (
                        <div className="p-20 text-center">
                            <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">No assets found</p>
                            <button
                                onClick={() => { setSearchQuery(''); fetchAssets(); }}
                                className="text-brand-600 text-sm mt-2 hover:underline"
                            >
                                Clear search
                            </button>
                        </div>
                    )}
                </div>
            </main>

            {/* Basic Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                            <h3 className="text-lg font-bold text-slate-800">
                                {editingAsset ? 'Edit IT Asset' : 'Add New IT Asset'}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">&times;</button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Asset Code</label>
                                    <input
                                        className="input font-mono"
                                        placeholder="ITU-2024-XXXX (Leave empty to auto-generate)"
                                        value={formData.assetCode}
                                        onChange={(e) => setFormData({ ...formData, assetCode: e.target.value })}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
                                    <input
                                        required
                                        className="input"
                                        placeholder="e.g. Laptop, Monitor, Printer"
                                        value={formData.categoryName}
                                        onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                                    />
                                    <p className="text-[10px] text-slate-400 mt-1">If the category doesn't exist, it will be created automatically.</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Brand</label>
                                    <input required className="input" placeholder="e.g. Dell, Apple" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Model</label>
                                    <input required className="input" placeholder="e.g. Latitude 5420" value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Serial Number</label>
                                    <input required className="input font-mono" placeholder="SN-XXXX-XXXX" value={formData.serialNumber} onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })} />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Specs <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <textarea className="input min-h-[80px]" placeholder="e.g. Core i7, 16GB RAM, 512GB SSD, Win 11" value={formData.specs} onChange={(e) => setFormData({ ...formData, specs: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">MAC Address <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input font-mono" placeholder="AA:BB:CC:DD:EE:FF" value={formData.macAddress} onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Purchase Date</label>
                                    <input required type="date" className="input" value={formData.purchaseDate} onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Warranty Expiry</label>
                                    <input type="date" className="input" value={formData.warrantyExpiry} onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })} />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Status</label>
                                    <select
                                        className="input"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    >
                                        <option value="IN_STOCK">In Stock</option>
                                        <option value="ASSIGNED">Assigned</option>
                                        <option value="MAINTENANCE">Maintenance</option>
                                        <option value="RETIRED">Retired</option>
                                        <option value="SCRAPPED">Scrapped (Used/Trash)</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-8">
                                <button type="button" onClick={closeModal} className="btn btn-secondary px-6">Cancel</button>
                                <button type="submit" className="btn btn-primary px-10">
                                    {editingAsset ? 'Update Asset' : 'Save Asset'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* QR and Print Modal */}
            {qrAsset && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-sm animate-in fade-in zoom-in duration-200">
                        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Asset Label</h3>
                            <button onClick={() => setQrAsset(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-8 flex flex-col items-center space-y-6">
                            {/* Printable Area */}
                            <div ref={printRef} id="printable-label" className="bg-white p-6 border-2 border-slate-100 rounded-2xl flex flex-col items-center text-center space-y-4">
                                <QRCodeSVG 
                                    value={`${window.location.origin}/public/asset/${qrAsset.id}`}
                                    size={180} 
                                    level="H"
                                    includeMargin={true}
                                />
                                <div className="space-y-1">
                                    <p className="text-xl font-black text-slate-900 tracking-tighter">{qrAsset.assetCode}</p>
                                    <p className="text-xs font-bold text-slate-400 uppercase">{qrAsset.brand} {qrAsset.model}</p>
                                </div>
                            </div>

                            <button
                                onClick={() => window.print()}
                                className="w-full btn btn-primary gap-2 py-3"
                            >
                                <Printer className="w-5 h-5" />
                                Print Label
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Assets;
