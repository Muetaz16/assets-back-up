import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
    Download,
    Upload
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { useSearch } from '../context/SearchContext';
import { useDebounce } from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/common/Pagination';
import companyLogo from '../assets/2222.png';

interface AssetFormData {
    assetCode: string;
    categoryName: string;
    accountCode: string;
    brand: string;
    model: string;
    serialNumber: string;
    specs: string;
    macAddress: string;
    purchaseDate: string;
    warrantyExpiry: string;
    status: string;
    groupId: string;
}

const Assets = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const { searchQuery, setSearchQuery } = useSearch();
    const debouncedSearch = useDebounce(searchQuery, 400);
    const [page, setPage] = useState(1);
    const [take] = useState(20);

    const [isModalOpen, setIsModalOpen] = useState(location.state?.openAddModal || false);
    const [editingAsset, setEditingAsset] = useState<any>(null);
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [officeFilter, setOfficeFilter] = useState('');
    const [groupIdFilter, setGroupIdFilter] = useState('');
    const [accountCodeFilter, setAccountCodeFilter] = useState('');
    const [qrAsset, setQrAsset] = useState<any>(null);
    const printRef = useRef<HTMLDivElement>(null);

    const initialFormData: AssetFormData = {
        assetCode: '',
        categoryName: '',
        accountCode: '',
        brand: '',
        model: '',
        serialNumber: '',
        specs: '',
        macAddress: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        warrantyExpiry: '',
        status: 'IN_STOCK',
        groupId: '',
    };

    const [formData, setFormData] = useState<AssetFormData>(initialFormData);

    // Queries
    const { data: assetsData, isLoading: assetsLoading } = useQuery({
        queryKey: ['assets', debouncedSearch, statusFilter, departmentFilter, officeFilter, groupIdFilter, accountCodeFilter, page],
        queryFn: async () => {
            const effectiveTake = (departmentFilter || officeFilter) ? 10000 : take;
            const { data } = await api.get('/assets', {
                params: {
                    search: debouncedSearch,
                    status: statusFilter || undefined,
                    department: departmentFilter || undefined,
                    officeId: officeFilter || undefined,
                    groupId: groupIdFilter || undefined,
                    categoryId: accountCodeFilter || undefined,
                    skip: (page - 1) * effectiveTake,
                    take: effectiveTake
                }
            });
            return data;
        }
    });

    const { data: categories = [] } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            const { data } = await api.get('/org/categories');
            return data;
        }
    });

    const { data: departments = [] } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            const { data } = await api.get('/org/departments');
            return data;
        }
    });

    const { data: offices = [] } = useQuery({
        queryKey: ['offices'],
        queryFn: async () => {
            const { data } = await api.get('/org/offices');
            return data;
        }
    });

    const { data: groups = [] } = useQuery({
        queryKey: ['groups'],
        queryFn: async () => {
            const { data } = await api.get('/org/groups');
            return data;
        }
    });

    useEffect(() => {
        if (location.state?.openAddModal) {
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, []);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch, statusFilter, departmentFilter, officeFilter, groupIdFilter, accountCodeFilter]);

    // Mutations
    const saveMutation = useMutation({
        mutationFn: async (data: any) => {
            if (editingAsset) {
                return await api.put(`/assets/${editingAsset.id}`, data);
            } else {
                return await api.post('/assets', data);
            }
        },
        onSuccess: () => {
            toast.success(editingAsset ? 'Asset updated successfully' : 'Asset created successfully');
            closeModal();
            queryClient.invalidateQueries({ queryKey: ['assets'] });
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to save asset');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            return await api.delete(`/assets/${id}`);
        },
        onSuccess: () => {
            toast.success('Asset deleted successfully');
            queryClient.invalidateQueries({ queryKey: ['assets'] });
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to delete asset');
        }
    });

    const handleExport = async () => {
        try {
            const token = localStorage.getItem('token');
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

            const params = new URLSearchParams({
                token: token || '',
                search: searchQuery || '',
                status: statusFilter || '',
                department: departmentFilter || '',
                officeId: officeFilter || '',
                groupId: groupIdFilter || '',
                lang: i18n.language
            });

            window.open(`${apiUrl}/reports/assets/export?${params.toString()}`, '_blank');
        } catch (error) {
            toast.error('Failed to export Excel file');
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        // Check if changing status from ASSIGNED to something else
        if (editingAsset && editingAsset.status === 'ASSIGNED' && formData.status !== 'ASSIGNED') {
            const statusLabel = t(`assets.status.${formData.status.toLowerCase()}`);
            const confirmed = window.confirm(t('assets.confirm.status_change_from_assigned', { status: statusLabel }));
            if (!confirmed) return;
        }

        saveMutation.mutate(formData);
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this asset? This cannot be undone.')) return;
        deleteMutation.mutate(id);
    };

    const openEditModal = (asset: any) => {
        setEditingAsset(asset);
        setFormData({
            assetCode: asset.assetCode,
            categoryName: asset.category.name,
            accountCode: asset.category.accountCode || '',
            brand: asset.brand,
            model: asset.model,
            serialNumber: asset.serialNumber,
            specs: asset.specs || '',
            macAddress: asset.macAddress || '',
            purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate).toISOString().split('T')[0] : '',
            warrantyExpiry: asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toISOString().split('T')[0] : '',
            status: asset.status,
            groupId: asset.groupId || '',
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAsset(null);
        setFormData(initialFormData);
    };

    const getCategoryConfig = (code: string) => {
        switch (code) {
            case '1115': return { label: 'Serial Number', required: false, unique: true };
            case '1114': return { label: 'Car Plate Number', required: false, unique: false };
            case '1116': return { label: 'Furniture Tag / Serial', required: false, unique: false };
            case '1113': return { label: 'Serial Number', required: false, unique: false };
            case '1111': return { label: 'Land ID / Reference', required: false, unique: false };
            case '1112': return { label: 'Building ID / Ref', required: false, unique: false };
            case '1117': return { label: 'Serial Number / Ref', required: false, unique: false };
            case '1118': return { label: 'Serial Number / Ref', required: false, unique: false };
            case '1119': return { label: 'Serial Number', required: false, unique: false };
            case '11120': return { label: 'Serial Number', required: false, unique: false };
            case '11121': return { label: 'Serial Number / Ref', required: false, unique: false };
            case '11122': return { label: 'Serial Number', required: false, unique: false };
            default: return { label: 'Serial Number / Ref', required: false, unique: false };
        }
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
            <Header title={t('assets.title')} />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 my-filter-card p-4 rounded-3xl shadow-sm">
                    <div className="flex flex-col md:flex-row items-center gap-4 flex-1">
                        <div className="flex items-center gap-3 bg-white p-3 border border-slate-200 rounded-2xl flex-1 max-w-md shadow-sm transition-all focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500">
                            <Search className="w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder={t('assets.search_placeholder')}
                                className="bg-transparent border-none focus:ring-0 text-sm flex-1 font-medium placeholder:text-slate-400 outline-none"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 transition-colors">
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        <div className="flex p-1 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-inner">
                            {[
                                { id: '', label: t('assets.all') },
                                { id: 'IN_STOCK', label: t('assets.in_stock') },
                                { id: 'ASSIGNED', label: t('assets.assigned') },
                                { id: 'MAINTENANCE', label: t('assets.maintenance') },
                            ].map((status) => (
                                <button
                                    key={status.id}
                                    onClick={() => setStatusFilter(status.id)}
                                    className={`px-5 py-2 text-xs font-bold rounded-xl transition-all duration-300 ${statusFilter === status.id
                                        ? 'bg-brand-600 text-white shadow-lg shadow-brand-200'
                                        : 'text-slate-500 hover:bg-white hover:text-brand-600'
                                        }`}
                                >
                                    {status.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                        <div className="flex flex-col gap-1 min-w-[160px]">
                            <span className="text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider">{t('assets.modal.group')}</span>
                            <select
                                className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-semibold text-slate-700 shadow-sm"
                                value={groupIdFilter}
                                onChange={(e) => setGroupIdFilter(e.target.value)}
                            >
                                <option value="">{t('assets.all')}</option>
                                {groups.map((g: any) => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[160px]">
                            <span className="text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider">{t('assets.modal.account_code')}</span>
                            <select
                                className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-semibold text-slate-700 shadow-sm"
                                value={accountCodeFilter}
                                onChange={(e) => setAccountCodeFilter(e.target.value)}
                            >
                                <option value="">{t('assets.all')}</option>
                                {categories.map((cat: any) => (
                                    <option key={cat.id} value={cat.id}>{cat.accountCode} - {cat.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[160px]">
                            <span className="text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider">Department</span>
                            <select
                                className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-semibold text-slate-700 shadow-sm"
                                value={departmentFilter}
                                onChange={(e) => setDepartmentFilter(e.target.value)}
                            >
                                <option value="">{t('assets.filters.all_departments')}</option>
                                {departments.map((dept: any) => (
                                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[160px]">
                            <span className="text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider">Office</span>
                            <select
                                className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-semibold text-slate-700 shadow-sm"
                                value={officeFilter}
                                onChange={(e) => setOfficeFilter(e.target.value)}
                            >
                                <option value="">All Offices</option>
                                {offices.map((office: any) => (
                                    <option key={office.id} value={office.id}>{office.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleExport}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-sm font-bold shadow-lg shadow-emerald-200 transition-all duration-200 whitespace-nowrap"
                            >
                                <Download className="w-4 h-4" />
                                {t('assets.export_excel')}
                            </button>
                            {(user?.role === 'ADMIN' || user?.canEditAssets) && (
                                <button
                                    onClick={() => setIsModalOpen(true)}
                                    className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white text-sm font-bold shadow-lg shadow-brand-200 transition-all duration-200 whitespace-nowrap"
                                >
                                    <Plus className="w-4 h-4" />
                                    {t('assets.add_new_asset')}
                                </button>
                            )}
                            {(user?.role === 'ADMIN' || user?.canEditAssets) && (
                                <button
                                    onClick={() => {/* TODO: Open Bulk Import Modal */ }}
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-95 text-slate-600 text-sm font-bold shadow-sm transition-all duration-200 whitespace-nowrap"
                                >
                                    <Upload className="w-4 h-4" />
                                    Bulk Import
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <style dangerouslySetInnerHTML={{
                    __html: `
                    @media print {
                        @page {
                            size: 60mm 40mm; /* Match physical label roll width (60mm) and height (40mm) */
                            margin: 0 !important;
                        }
                        html, body {
                            margin: 0 !important;
                            padding: 0 !important;
                            width: 60mm !important;
                            height: 40mm !important;
                            overflow: hidden !important; /* Prevents extra blank pages */
                            background: white !important;
                        }
                        body * { visibility: hidden; }
                        
                        #printable-label, #printable-label * { visibility: visible; }
                        
                        #printable-label { 
                            position: fixed !important; /* Anchors to the first page only */
                            left: 0 !important; 
                            top: 0 !important; 
                            width: 60mm !important; 
                            height: 40mm !important;
                            margin: 0 !important;
                            padding: 2mm 3mm !important; 
                            display: flex !important;
                            flex-direction: row !important; /* Side-by-side */
                            justify-content: space-between !important; 
                            align-items: center !important;
                            box-sizing: border-box !important;
                            border: none !important;
                            border-radius: 0 !important;
                            background: white !important;
                            z-index: 9999 !important;
                        }
                        
                        #printable-label .logo-container {
                            width: 20mm !important;
                            height: 36mm !important;
                            display: flex !important;
                            align-items: center !important;
                            justify-content: center !important;
                        }

                        #printable-label .company-logo {
                            width: 20mm !important;
                            height: 20mm !important;
                            object-fit: contain !important;
                        }

                        #printable-label .qr-text-container {
                            width: 30mm !important;
                            display: flex !important;
                            flex-direction: column !important;
                            align-items: center !important;
                            justify-content: center !important;
                        }

                        #printable-label svg {
                            width: 28mm !important; 
                            height: 28mm !important;
                            margin: 0 0 1mm 0 !important; 
                        }
                        
                        #printable-label .text-container {
                            display: flex !important;
                            flex-direction: column !important;
                            justify-content: center !important;
                            align-items: center !important;
                            text-align: center !important;
                            width: 100% !important;
                            margin: 0 !important;
                        }
                        
                        #printable-label p.asset-code {
                            font-size: 7.5pt !important;
                            font-weight: 900 !important;
                            margin: 0 0 1px 0 !important;
                            color: black !important;
                            line-height: 1.1 !important;
                            letter-spacing: -0.3px !important;
                            word-break: keep-all;
                            white-space: nowrap;
                        }
                        
                        #printable-label p.asset-brand {
                            font-size: 6pt !important;
                            font-weight: bold !important;
                            margin: 0 !important;
                            color: black !important;
                            line-height: 1.1 !important;
                            word-break: break-word;
                        }
                    }
                `}} />

                <div className="card overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('assets.table.asset_code')}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('assets.table.category')}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('assets.table.brand_model')}</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">S/N - Plate</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('assets.table.status')}</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(assetsData?.assets || []).map((asset: any) => (
                                <tr key={asset.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="text-xs text-slate-500 font-bold uppercase mb-1 tracking-tight">{t('assets.table.asset_code')}</p>
                                            <p className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors uppercase">{asset.assetCode}</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-600">
                                            <Tag className="w-3 h-3" />
                                            {asset.category.name}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold text-slate-700 uppercase tracking-tight">{asset.brand}</span>
                                            <span className="text-[10px] text-slate-400 font-medium">{asset.model}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-mono text-slate-600">
                                        {asset.serialNumber}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shadow-sm ${getStatusColor(asset.status)}`}>
                                            {t(`assets.status.${asset.status.toLowerCase()}`)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-end items-center gap-1.5">
                                            <button
                                                onClick={() => setQrAsset(asset)}
                                                className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-blue-600"
                                                title="QR Code"
                                            >
                                                <QrCode className="w-4 h-4" />
                                            </button>
                                            {(user?.role === 'ADMIN' || user?.canEditAssets) && (
                                                <>
                                                    <button
                                                        onClick={() => openEditModal(asset)}
                                                        className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-brand-600"
                                                        title="Edit ASSESTS"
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
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {assetsData?.assets.length === 0 && !assetsLoading && (
                        <div className="p-20 text-center">
                            <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">No assets found</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="text-brand-600 text-sm mt-2 hover:underline"
                            >
                                Clear search
                            </button>
                        </div>
                    )}

                    <Pagination
                        currentPage={page}
                        totalPages={assetsData?.totalPages || 0}
                        totalItems={assetsData?.total || 0}
                        itemsPerPage={(departmentFilter || officeFilter) ? 10000 : take}
                        onPageChange={setPage}
                    />
                </div>
            </main>

            {/* Basic Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
                        {/* Sticky Header */}
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
                            <h3 className="text-xl font-bold text-slate-900">
                                {editingAsset ? t('assets.modal.edit_title') : t('assets.modal.add_title')}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
                        </div>
                        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
                            {/* Scrollable body */}
                            <div className="p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.asset_code')}</label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-mono"
                                            placeholder="ITU-LP-0001"
                                            value={formData.assetCode}
                                            onChange={(e) => setFormData({ ...formData, assetCode: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-2 grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.account_code')}</label>
                                            <select
                                                required
                                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-bold text-slate-700"
                                                value={formData.accountCode}
                                                onChange={(e) => {
                                                    const selectedCat = categories.find((c: any) => c.accountCode === e.target.value);
                                                    setFormData({
                                                        ...formData,
                                                        accountCode: e.target.value,
                                                        categoryName: selectedCat ? selectedCat.name : ''
                                                    });
                                                }}
                                            >
                                                <option value="">{t('assets.modal.select_code')}</option>
                                                {categories.map((cat: any) => (
                                                    <option key={cat.id} value={cat.accountCode}>
                                                        {cat.accountCode} - {cat.name} {cat.nameAr ? `(${cat.nameAr})` : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.category')}</label>
                                            <input
                                                type="text"
                                                readOnly
                                                className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm font-medium text-slate-600"
                                                value={formData.categoryName}
                                                placeholder={t('assets.modal.auto_filled')}
                                            />
                                        </div>
                                    </div>

                                    <div className="col-span-2 bg-brand-50/50 p-4 rounded-2xl border border-brand-100/50">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-[10px] font-bold text-brand-600 uppercase tracking-widest mb-1">{t('assets.modal.live_preview')}</p>
                                                <p className="text-xl font-mono font-bold text-brand-900 tracking-tighter">
                                                    {(() => {
                                                        const groupCode = groups.find((g: any) => g.id === formData.groupId)?.shortCode || 'IPH';
                                                        return `${groupCode} - ${formData.accountCode || 'XXXX'} - ?????`;
                                                    })()}
                                                </p>
                                            </div>
                                            <QrCode className="w-8 h-8 text-brand-300" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('assets.modal.brand')}</label>
                                        <input required className="input" placeholder="e.g. Dell, Apple" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('assets.modal.model')}</label>
                                        <input required className="input" placeholder="e.g. Latitude 5420" value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                                            {getCategoryConfig(formData.accountCode).label}
                                            {!getCategoryConfig(formData.accountCode).required && <span className="text-slate-300 font-normal normal-case ml-1">({t('common.optional')})</span>}
                                        </label>
                                        <input
                                            required={getCategoryConfig(formData.accountCode).required}
                                            className="input font-mono"
                                            placeholder={getCategoryConfig(formData.accountCode).label}
                                            value={formData.serialNumber}
                                            onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('assets.modal.specs')} <span className="text-slate-300 font-normal normal-case">({t('common.optional')})</span></label>
                                        <textarea className="input min-h-[80px]" placeholder="e.g. Core i7, 16GB RAM, 512GB SSD, Win 11" value={formData.specs} onChange={(e) => setFormData({ ...formData, specs: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('assets.modal.mac')} <span className="text-slate-300 font-normal normal-case">({t('common.optional')})</span></label>
                                        <input className="input font-mono" placeholder="AA:BB:CC:DD:EE:FF" value={formData.macAddress} onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })} />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.purchase_date')}</label>
                                        <input
                                            type="date"
                                            required
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                                            value={formData.purchaseDate}
                                            onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.group')} <span className="text-slate-300 font-normal normal-case">({t('common.optional')})</span></label>
                                        <select
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                                            value={formData.groupId}
                                            onChange={(e) => setFormData({ ...formData, groupId: e.target.value })}
                                        >
                                            <option value="">{t('assets.modal.select_group')}</option>
                                            {groups.map((g: any) => (
                                                <option key={g.id} value={g.id}>{g.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    {editingAsset && (
                                        <div className="space-y-1">
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1 tracking-tight">{t('assets.modal.warranty')}</label>
                                            <input
                                                type="date"
                                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                                                value={formData.warrantyExpiry}
                                                onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
                                            />
                                        </div>
                                    )}
                                    {editingAsset && (
                                        <div className="col-span-2">
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('assets.modal.status')}</label>
                                            <select
                                                className="input"
                                                value={formData.status}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            >
                                                <option value="IN_STOCK">{t('assets.status.in_stock')}</option>
                                                {editingAsset?.status === 'ASSIGNED' && (
                                                    <option value="ASSIGNED">{t('assets.status.assigned')}</option>
                                                )}
                                                <option value="MAINTENANCE">{t('assets.status.maintenance')}</option>
                                                <option value="RETIRED">{t('assets.status.retired')}</option>
                                                <option value="SCRAPPED">{t('assets.status.scrapped')}</option>
                                            </select>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {/* Sticky Footer */}
                            <div className="p-6 border-t border-slate-100 flex gap-4 flex-shrink-0 bg-slate-50/30">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-6 py-3 bg-brand-600 text-white rounded-xl font-bold shadow-lg shadow-brand-200 hover:bg-brand-700 transition-all active:scale-95"
                                >
                                    {t('common.save')}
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
                            <div ref={printRef} id="printable-label" className="bg-white p-4 border border-slate-200 rounded-xl flex items-center justify-between w-[360px] h-[240px] box-border">
                                <div className="logo-container flex items-center justify-center w-[120px] h-[200px]">
                                    <img src={companyLogo} alt="Company Logo" className="company-logo max-w-full max-h-full object-contain" />
                                </div>
                                <div className="qr-text-container flex flex-col items-center justify-center flex-1 space-y-2">
                                    <QRCodeSVG
                                        value={`https://ossd.iph.local/asset/${qrAsset.id}`}
                                        size={120}
                                        level="M"
                                        includeMargin={true}
                                    />
                                    <div className="space-y-1 text-container text-center">
                                        <p className="text-sm font-black text-slate-900 tracking-tighter asset-code leading-none">{qrAsset.assetCode}</p>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase asset-brand leading-none">{qrAsset.brand} {qrAsset.model}</p>
                                    </div>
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
