import React, { useState, useEffect } from 'react';
import { 
    Plus, 
    Search, 
    Package, 
    ArrowRightLeft, 
    Trash2, 
    X,
    ChevronDown,
    ChevronRight,
    FileDown,
    CheckCircle2,
    Languages,
    RefreshCw,
    Calendar,
    Edit2
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { clsx } from 'clsx';
import StatsCards from '../components/store/StatsCards';
import CategorySummary from '../components/store/CategorySummary';
import ProductDefinitionTable from '../components/store/ProductDefinitionTable';

const StorePage = () => {
    const { t, i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const { user } = useAuth();
    
    const [orders, setOrders] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [page] = useState(1);
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedStatus] = useState('all');
    const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
    const [viewMode, setViewMode] = useState<'products' | 'supply' | 'dispatch'>('products');
    const [flatItems, setFlatItems] = useState<any[]>([]);
    const [handovers, setHandovers] = useState<any[]>([]);
    const [productSearch, setProductSearch] = useState('');
    const [selectedItems, setSelectedItems] = useState<Map<string, any>>(new Map());
    const [selectedProductIds, setSelectedProductIds] = useState<Map<string, number>>(new Map());
    const [products, setProducts] = useState<any[]>([]);
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [showProductModal, setShowProductModal] = useState(false);
    
    const [showAddModal, setShowAddModal] = useState(false);
    const [showDispatchModal, setShowDispatchModal] = useState(false);
    const [dispatchOrder, setDispatchOrder] = useState<any>(null);
    const [fulfillmentRequest, setFulfillmentRequest] = useState<any>(null);
    const [showFulfillmentModal, setShowFulfillmentModal] = useState(false);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            let endpoint = '/inventory';
            if (viewMode === 'products') endpoint = '/inventory/products';
            if (viewMode === 'dispatch') endpoint = '/inventory/handover-history';

            const res = await api.get(endpoint, {
                params: {
                    page,
                    search,
                    categoryId: selectedCategory,
                    status: selectedStatus,
                    take: 20
                }
            });
            
            if (viewMode === 'products') {
                setProducts(res.data || []);
                // Fetch flat items for summary
                const flatRes = await api.get('/inventory/items', { params: { status: 'in_stock', take: 1000 } });
                setFlatItems(flatRes.data.items || []);
            } else if (viewMode === 'supply') {
                setOrders(res.data.orders || []);
            } else if (viewMode === 'dispatch') {
                // Handover history returns a flat array from InventoryService.getHandoverHistory
                setHandovers(Array.isArray(res.data) ? res.data : (res.data.orders || []));
            }
        } catch (error) {
            toast.error(t('common.error_fetching_data'));
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/org/categories');
            setCategories(res.data);
        } catch (error) {}
    };

    useEffect(() => {
        fetchOrders();
    }, [page, search, selectedCategory, selectedStatus, viewMode]);

    useEffect(() => {
        fetchCategories();
    }, []);

    const toggleExpand = (orderId: string) => {
        setExpandedOrders(prev => {
            const next = new Set(prev);
            if (next.has(orderId)) next.delete(orderId);
            else next.add(orderId);
            return next;
        });
    };


    const handleDeleteOrder = async (id: string) => {
        if (!window.confirm(isRtl ? 'هل أنت متأكد؟ سيتم حذف الفاتورة وجميع الأصناف التابعة لها' : 'Are you sure? This will delete the invoice and all its items')) return;
        try {
            await api.delete(`/inventory/order/${id}`);
            toast.success(isRtl ? 'تم الحذف بنجاح' : 'Deleted successfully');
            fetchOrders();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!window.confirm(isRtl ? 'هل أنت متأكد من حذف تعريف المادة؟' : 'Are you sure you want to delete this product definition?')) return;
        try {
            await api.delete(`/inventory/products/${id}`);
            toast.success(isRtl ? 'تم الحذف' : 'Deleted');
            fetchOrders();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    const handleDeleteHandover = async (id: string) => {
        if (!window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا السند؟ سيتم إرجاع الكميات للمخزن' : 'Are you sure? Quantities will be returned to stock')) return;
        try {
            await api.delete(`/inventory/handover/${id}`);
            toast.success(isRtl ? 'تم الحذف' : 'Deleted');
            fetchOrders();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };


    const handleVoucherExport = async (orderId: string, orderCode: string) => {
        try {
            toast.loading(isRtl ? 'جاري التحضير...' : 'Preparing...', { id: 'v' });
            const response = await api.get(`/inventory/order/${orderId}/voucher`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Voucher-${orderCode}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم التصدير' : 'Exported', { id: 'v' });
        } catch (error) {
            toast.error('Error', { id: 'v' });
        }
    };

    const handleProductSelect = (product: any, quantity?: number) => {
        setSelectedProductIds(prev => {
            const next = new Map(prev);
            if (quantity === 0) next.delete(product.id);
            else next.set(product.id, quantity || 1);
            return next;
        });
    };

    const handleProductQuickIssue = async (product: any) => {
        try {
            const res = await api.get('/inventory/items/available', { params: { productId: product.id } });
            if (!res.data || res.data.length === 0) {
                toast.error(isRtl ? 'لا يوجد مخزون متاح' : 'No available stock');
                return;
            }
            setDispatchOrder({
                items: res.data.map((item: any) => ({ ...item, quantityToMove: 1 })),
                recipientName: '',
                department: '',
                unit: '',
            });
            setShowDispatchModal(true);
        } catch (error) {
            toast.error('Error');
        }
    };

    const handleBulkProductDispatch = async () => {
        if (selectedProductIds.size === 0) return;
        try {
            setLoading(true);
            const ids = Array.from(selectedProductIds.keys());
            const res = await api.get('/inventory/items/available-bulk', { params: { productIds: ids.join(',') } });
            
            const itemsToDispatch: any[] = [];
            res.data.forEach((item: any) => {
                const requestedQty = selectedProductIds.get(item.productId) || 0;
                if (requestedQty > 0) {
                    itemsToDispatch.push({ ...item, quantityToMove: requestedQty });
                }
            });

            if (itemsToDispatch.length === 0) {
                toast.error(isRtl ? 'لا يوجد مخزون متاح لهذه العناصر' : 'No available stock for these items');
                return;
            }

            setDispatchOrder({
                items: itemsToDispatch,
                recipientName: '',
                department: '',
                unit: '',
            });
            setShowDispatchModal(true);
        } catch (error) {
            toast.error('Error preparing bulk dispatch');
        } finally {
            setLoading(false);
        }
    };

    const handleBulkDispatch = async (payload: { manualData: any, items: { id: string, quantityToMove: number }[] }) => {
        try {
            toast.loading(isRtl ? 'جاري التحضير...' : 'Preparing...', { id: 'bulk-v' });
            
            const response = await api.post('/inventory/dispatch-bulk', { 
                items: payload.items, 
                manualData: payload.manualData 
            }, { responseType: 'blob' });
            
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Bulk-Dispatch-${format(new Date(), 'yyyyMMdd-HHmm')}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            
            toast.success(isRtl ? 'تم تصدير سند الصرف الجماعي' : 'Bulk Voucher Exported', { id: 'bulk-v' });
            setSelectedItems(new Map());
            setShowDispatchModal(false);
            fetchOrders();
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Error';
            toast.error(errorMsg, { id: 'bulk-v' });
        }
    };

    const handleRepeatHandoverExport = async (handoverOrder: any) => {
        try {
            toast.loading(isRtl ? 'جاري التحضير...' : 'Preparing...', { id: 'repeat-v' });
            const response = await api.get(`/inventory/handover/${handoverOrder.id}/export`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Handover-${handoverOrder.voucherCode}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم التصدير' : 'Exported', { id: 'repeat-v' });
        } catch (error) {
            toast.error('Error', { id: 'repeat-v' });
        }
    };


    const handleDispatchExport = async (orderId: string, orderCode: string, manualData: any) => {
        try {
            toast.loading(isRtl ? 'جاري التحضير...' : 'Preparing...', { id: 'dv' });
            const response = await api.post(`/inventory/order/${orderId}/dispatch-voucher`, manualData, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `DispatchVoucher-${orderCode}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success(isRtl ? 'تم تصدير سند الصرف' : 'Dispatch Voucher Exported', { id: 'dv' });
            setShowDispatchModal(false);
        } catch (error) {
            toast.error('Error', { id: 'dv' });
        }
    };

    const getOrderSummary = (order: any) => {
        const items = order.items || [];
        const totalUnits = items.reduce((sum: number, i: any) => sum + i.quantity, 0);
        return { totalUnits, itemCount: items.length };
    };

    const getStoreStats = () => {
        const totalUnits = orders.reduce((acc, order) => {
            return acc + (order.items?.reduce((sum: number, i: any) => sum + i.remainingQuantity, 0) || 0);
        }, 0);
        const activeInvoices = orders.length;
        const lowStockItems = orders.flatMap(o => o.items || []).filter(i => i.remainingQuantity > 0 && i.remainingQuantity < 5).length;
        return { totalUnits, activeInvoices, lowStockItems };
    };

    const stats = getStoreStats();

    return (
        <div className={clsx("flex-1 min-h-screen bg-[#F8FAFC] pb-32", isRtl ? "font-['Cairo']" : "font-['Inter']")}>
            <div className="max-w-[2200px] mx-auto px-6 lg:px-16 pt-12 space-y-12">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                                <Package size={24} />
                            </div>
                            <h1 className="text-4xl font-black text-slate-900 tracking-tight">{isRtl ? 'إدارة المخزن' : 'Store Management'}</h1>
                        </div>
                        <p className="text-slate-400 font-bold text-lg max-w-md">{isRtl ? 'نظام تتبع الأصناف وتوريدات المواد' : 'Inventory tracking and supply management'}</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                            <button 
                                onClick={() => i18n.changeLanguage(isRtl ? 'en' : 'ar')}
                                className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all"
                            >
                                <Languages size={20} />
                            </button>
                            <button 
                                onClick={() => fetchOrders()}
                                className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all"
                            >
                                <RefreshCw size={20} className={clsx(loading && "animate-spin")} />
                            </button>
                        </div>
                        
                        {(user?.role === 'ADMIN' || user?.canManageStore) && (
                            <button 
                                onClick={() => {
                                    if (viewMode === 'products') setShowProductModal(true);
                                    else if (viewMode === 'supply') setShowAddModal(true);
                                    else if (viewMode === 'dispatch') setShowDispatchModal(true);
                                }}
                                className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 group"
                            >
                                <Plus size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                                <span>
                                    {viewMode === 'products' && (isRtl ? 'تعريف مادة جديد' : 'New Item Definition')}
                                    {viewMode === 'supply' && (isRtl ? 'استلام فاتورة' : 'Receive Invoice')}
                                    {viewMode === 'dispatch' && (isRtl ? 'إذن صرف جديد' : 'New Dispatch')}
                                </span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Dashboard Stats */}
                <StatsCards stats={stats} isRtl={isRtl} />

                {/* Tabs & Search */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                    <div className="flex bg-white p-1.5 rounded-[2rem] border border-slate-200 shadow-sm w-full lg:w-fit">
                        <button 
                            onClick={() => setViewMode('products')}
                            className={clsx(
                                "flex-1 lg:flex-none px-10 py-4 rounded-[1.5rem] text-sm font-black transition-all",
                                viewMode === 'products' ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            {isRtl ? 'الاصناف' : 'Items'}
                        </button>
                        <button 
                            onClick={() => setViewMode('supply')}
                            className={clsx(
                                "flex-1 lg:flex-none px-10 py-4 rounded-[1.5rem] text-sm font-black transition-all",
                                viewMode === 'supply' ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            {isRtl ? 'استلام' : 'Supply'}
                        </button>
                        <button 
                            onClick={() => setViewMode('dispatch')}
                            className={clsx(
                                "flex-1 lg:flex-none px-10 py-4 rounded-[1.5rem] text-sm font-black transition-all",
                                viewMode === 'dispatch' ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            {isRtl ? 'صرف' : 'Dispatch'}
                        </button>
                    </div>

                    <div className="flex flex-1 w-full lg:max-w-xl gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input 
                                type="text"
                                placeholder={viewMode === 'products' ? (isRtl ? 'بحث في الأصناف والموديلات...' : 'Search items & models...') : (isRtl ? 'بحث في الرموز أو الفواتير...' : 'Search codes or invoices...')}
                                className="w-full pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-3xl shadow-sm focus:ring-4 focus:ring-indigo-500/5 font-bold text-slate-700 transition-all"
                                value={viewMode === 'products' ? productSearch : search}
                                onChange={(e) => viewMode === 'products' ? setProductSearch(e.target.value) : setSearch(e.target.value)}
                            />
                        </div>
                        <select 
                            className="px-6 py-4 bg-white border border-slate-200 rounded-3xl shadow-sm font-bold text-slate-600 appearance-none cursor-pointer min-w-[180px] focus:ring-4 focus:ring-indigo-500/5"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                        >
                            <option value="">{isRtl ? 'جميع التصنيفات' : 'All Categories'}</option>
                            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                    </div>
                </div>

                {/* Main Views */}
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {/* Products View */}
                    {viewMode === 'products' && (
                        <div className="space-y-8">
                            <CategorySummary categories={categories} flatItems={flatItems} />
                            <ProductDefinitionTable 
                                products={products} 
                                productSearch={productSearch} 
                                isRtl={isRtl} 
                                onDelete={handleDeleteProduct}
                                onEdit={(p) => {
                                    setEditingProduct(p);
                                    setShowProductModal(true);
                                }}
                                onQuickIssue={handleProductQuickIssue}
                                onSelect={handleProductSelect}
                                selectedIds={selectedProductIds}
                            />
                        </div>
                    )}

                    {/* Supply/Invoices View */}
                    {viewMode === 'supply' && (
                        <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/50">
                                            <th className="w-20 px-8 py-8 text-center"></th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'رمز الفاتورة' : 'Invoice Code'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'تاريخ التوريد' : 'Supply Date'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'الأصناف' : 'Items'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'الكمية الإجمالية' : 'Total Qty'}</th>
                                            <th className="px-10 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'إدارة' : 'Actions'}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {orders.map((order) => {
                                            const isExpanded = expandedOrders.has(order.id);
                                            const { totalUnits, itemCount } = getOrderSummary(order);
                                            
                                            return (
                                                <React.Fragment key={order.id}>
                                                    <tr className={clsx("transition-all duration-300", isExpanded ? "bg-indigo-50/20" : "hover:bg-slate-50/50")}>
                                                        <td className="px-8 py-6 text-center">
                                                            <button 
                                                                onClick={() => toggleExpand(order.id)}
                                                                className={clsx(
                                                                    "w-10 h-10 flex items-center justify-center rounded-xl transition-all",
                                                                    isExpanded ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                                                                )}
                                                            >
                                                                {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} className={clsx(isRtl && "rotate-180")} />}
                                                            </button>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="font-black text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg text-sm border border-slate-200">
                                                                {order.orderCode}
                                                            </span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <div className="flex items-center gap-2 text-slate-500 font-bold">
                                                                <Calendar size={16} />
                                                                {format(new Date(order.supplyDate), 'MMM dd, yyyy')}
                                                            </div>
                                                        </td>
                                                        <td className="px-8 py-6 text-center">
                                                            <span className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 shadow-sm">
                                                                {itemCount} {isRtl ? 'أصناف' : 'Items'}
                                                            </span>
                                                        </td>
                                                        <td className="px-8 py-6 text-center">
                                                            <span className="text-xl font-black text-slate-900">{totalUnits}</span>
                                                        </td>
                                                        <td className="px-10 py-6">
                                                            <div className="flex items-center justify-center gap-3">
                                                                <button 
                                                                    onClick={() => handleVoucherExport(order.id, order.orderCode)}
                                                                    className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                                    title={isRtl ? 'تحميل السند' : 'Download Voucher'}
                                                                >
                                                                    <FileDown size={20} />
                                                                </button>
                                                                <button 
                                                                    onClick={() => handleDeleteOrder(order.id)}
                                                                    className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                                                >
                                                                    <Trash2 size={20} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                    {isExpanded && (
                                                        <tr>
                                                            <td colSpan={6} className="px-12 py-10 bg-slate-50/50">
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                                    {order.items?.map((item: any) => {
                                                                        return (
                                                                            <div key={item.id} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-all group relative">
                                                                                <div className="flex justify-between items-start mb-4">
                                                                                    <div>
                                                                                        <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-lg uppercase tracking-wider mb-2 inline-block">
                                                                                            {item.category?.name}
                                                                                        </span>
                                                                                        <h4 className="font-black text-slate-900 text-lg leading-tight">{item.brand || item.model}</h4>
                                                                                        {item.brand && <p className="text-sm font-bold text-slate-400 mt-1">{item.model}</p>}
                                                                                    </div>
                                                                                    <div className="text-right">
                                                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الكمية' : 'Stock'}</p>
                                                                                        <p className="text-2xl font-black text-slate-900">{item.remainingQuantity}</p>
                                                                                    </div>
                                                                                </div>
                                                                                 <div className="pt-6 border-t border-slate-100 flex items-center justify-end">
                                                                                     <div className="flex flex-col flex-1">
                                                                                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الحالة' : 'Status'}</span>
                                                                                         <span className={clsx("font-black text-sm", item.remainingQuantity === 0 ? "text-rose-500" : "text-emerald-600")}>
                                                                                             {item.remainingQuantity === 0 ? (isRtl ? 'منتهي' : 'Out of Stock') : (isRtl ? 'متوفر' : 'Available')}
                                                                                         </span>
                                                                                     </div>
                                                                                 </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Dispatch History View */}
                    {viewMode === 'dispatch' && (
                        <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/50">
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'رمز السند' : 'Voucher'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'المستلم' : 'Recipient'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{isRtl ? 'القسم' : 'Dept'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'الأصناف' : 'Items'}</th>
                                            <th className="px-8 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'التاريخ' : 'Date'}</th>
                                            <th className="px-10 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">{isRtl ? 'إدارة' : 'Actions'}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {handovers.map((handover) => (
                                            <tr key={handover.id} className="hover:bg-slate-50/50 transition-all duration-300">
                                                <td className="px-8 py-6">
                                                    <span className="font-black text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg text-sm border border-emerald-100">
                                                        {handover.voucherCode}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-6">
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-slate-900">{handover.recipientName}</span>
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{handover.unit || '---'}</span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6">
                                                    <span className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black uppercase">
                                                        {handover.department}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-6 text-center">
                                                    <span className="font-black text-slate-900">{handover.items?.length || 0}</span>
                                                </td>
                                                <td className="px-8 py-6 text-center">
                                                    <div className="text-slate-400 font-bold text-sm">
                                                        {format(new Date(handover.createdAt), 'MMM dd, HH:mm')}
                                                    </div>
                                                </td>
                                                <td className="px-10 py-6">
                                                    <div className="flex justify-center gap-2">
                                                        <button 
                                                            onClick={() => handleRepeatHandoverExport(handover)}
                                                            className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                            title={isRtl ? 'إعادة طباعة السند' : 'Reprint Voucher'}
                                                        >
                                                            <FileDown size={20} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteHandover(handover.id)}
                                                            className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                                            title={isRtl ? 'حذف السند' : 'Delete Voucher'}
                                                        >
                                                            <Trash2 size={20} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            {showAddModal && <AddModal onClose={() => setShowAddModal(false)} onAdded={() => { fetchOrders(); setShowAddModal(false); }} categories={categories} />}
            {showProductModal && (
                <ProductModal 
                    onClose={() => {
                        setShowProductModal(false);
                        setEditingProduct(null);
                    }} 
                    onAdded={() => {
                        fetchOrders();
                        setShowProductModal(false);
                        setEditingProduct(null);
                    }} 
                    categories={categories}
                    product={editingProduct}
                />
            )}
            {showDispatchModal && (
                <DispatchVoucherModal 
                    order={dispatchOrder} 
                    selectedItems={selectedItems}
                    availableItems={flatItems}
                    onClose={() => { setShowDispatchModal(false); setDispatchOrder(null); }} 
                    onConfirm={(data: any) => {
                        if (data.items?.length > 0) {
                            handleBulkDispatch(data);
                        } else if (dispatchOrder) {
                            handleDispatchExport(dispatchOrder.id, dispatchOrder.orderCode, data);
                        }
                    }} 
                />
            )}

            {/* Bulk Action Bar - Only show in Products view */}
            {viewMode === 'products' && selectedProductIds.size > 0 && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-700/50 shadow-2xl rounded-3xl px-8 py-5 flex items-center gap-10 animate-in slide-in-from-bottom-10 duration-500 z-[90] backdrop-blur-xl">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black shadow-lg shadow-indigo-500/20">
                            {selectedItems.size || selectedProductIds.size}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-white font-black text-sm tracking-tight">{isRtl ? 'مواد مختارة' : 'Items Selected'}</span>
                            <span className="text-indigo-400 text-[10px] font-black uppercase tracking-widest">{isRtl ? 'جاهز للصرف الجماعي' : 'Ready for bulk dispatch'}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 border-l border-slate-700/50 pl-10">
                        <button 
                            onClick={() => {
                                if (selectedProductIds.size > 0) handleBulkProductDispatch();
                                else { setDispatchOrder(null); setShowDispatchModal(true); }
                            }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-2xl font-black text-sm transition-all shadow-lg active:scale-95 flex items-center gap-2"
                        >
                            <ArrowRightLeft size={18} />
                            {isRtl ? 'إصدار إذن صرف' : 'Issue Dispatch Voucher'}
                        </button>
                        <button 
                            onClick={() => { setSelectedItems(new Map()); setSelectedProductIds(new Map()); }}
                            className="text-slate-400 hover:text-white font-black text-sm px-4 py-2 transition-colors"
                        >
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                    </div>
                </div>
            )}
            {showFulfillmentModal && fulfillmentRequest && (
                <FulfillmentModal 
                    request={fulfillmentRequest}
                    availableItems={flatItems}
                    onClose={() => { setShowFulfillmentModal(false); setFulfillmentRequest(null); }}
                    onFulfilled={() => { fetchOrders(); setShowFulfillmentModal(false); setFulfillmentRequest(null); }}
                />
            )}
        </div>
    );
};

const FulfillmentModal = ({ request, availableItems, onClose, onFulfilled }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [selectedMappings, setSelectedMappings] = useState<any[]>([]); // { requestId, storeItemId, quantity }

    const addMapping = (itemDescription: string, storeItem: any) => {
        setSelectedMappings([...selectedMappings, {
            itemDescription,
            storeItemId: storeItem.id,
            brand: storeItem.brand,
            model: storeItem.model,
            quantity: 1,
            max: storeItem.remainingQuantity
        }]);
    };

    const removeMapping = (index: number) => {
        setSelectedMappings(selectedMappings.filter((_, i) => i !== index));
    };

    const updateQty = (index: number, qty: number) => {
        setSelectedMappings(prev => prev.map((m, i) => i === index ? { ...m, quantity: Math.min(Math.max(1, qty), m.max) } : m));
    };

    const handleFulfill = async () => {
        if (selectedMappings.length === 0) {
            toast.error(isRtl ? 'يرجى اختيار مواد من المخزن' : 'Please select items from stock');
            return;
        }

        try {
            setLoading(true);
            const res = await api.post(`/inventory/handover-request/${request.id}/fulfill`, {
                items: selectedMappings.map(m => ({ itemId: m.storeItemId, quantity: m.quantity })),
                voucherData: {
                    recipientName: request.recipientName,
                    department: request.department,
                    unit: request.unit
                }
            }, { responseType: 'blob' });

            // Download voucher
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Handover-${request.requestNumber}.docx`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast.success(isRtl ? 'تم التسليم بنجاح' : 'Fulfilled successfully');
            onFulfilled();
        } catch (error: any) {
            toast.error('Error fulfilling request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl p-10 animate-in zoom-in-95 flex flex-col max-h-[90vh]">
                <div className="flex flex-col items-center text-center mb-8 shrink-0">
                    <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 mb-4">
                        <CheckCircle2 size={32} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'إكمال طلب التسليم' : 'Fulfill Handover Request'}</h3>
                    <p className="text-slate-400 font-medium text-sm mt-1">{request.requestNumber} • {request.recipientName}</p>
                </div>

                <div className="flex-1 overflow-auto space-y-8 pr-2 custom-scrollbar">
                    {/* Requested Items List */}
                    <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'المواد المطلوبة' : 'Requested Items'}</h4>
                        <div className="grid grid-cols-1 gap-3">
                            {request.items.map((item: any) => (
                                <div key={item.id} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-slate-800">{item.itemDescription}</span>
                                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{item.requestedQty} {item.unit}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {availableItems.filter((si: any) => si.remainingQuantity > 0).slice(0, 3).map((si: any) => (
                                            <button 
                                                key={si.id}
                                                onClick={() => addMapping(item.itemDescription, si)}
                                                className="text-[10px] font-black px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-500 hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
                                            >
                                                + {si.brand} ({si.remainingQuantity})
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Selected Mappings */}
                    <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'المواد المخصصة من المخزن' : 'Assigned from Stock'}</h4>
                        <div className="bg-indigo-50/30 rounded-3xl p-6 border border-indigo-100 min-h-[100px]">
                            <div className="space-y-3">
                                {selectedMappings.map((m, idx) => (
                                    <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-indigo-100 flex items-center justify-between animate-in fade-in zoom-in duration-300">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-xs">
                                                {idx + 1}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{m.itemDescription}</span>
                                                <span className="font-bold text-slate-800">{m.brand} {m.model}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="flex items-center gap-3">
                                                <button onClick={() => updateQty(idx, m.quantity - 1)} className="w-8 h-8 rounded-lg border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-all font-black">-</button>
                                                <span className="font-black text-slate-900 w-6 text-center">{m.quantity}</span>
                                                <button onClick={() => updateQty(idx, m.quantity + 1)} className="w-8 h-8 rounded-lg border border-slate-100 flex items-center justify-center hover:bg-slate-50 transition-all font-black">+</button>
                                            </div>
                                            <button onClick={() => removeMapping(idx)} className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-all">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {selectedMappings.length === 0 && (
                                    <div className="flex flex-col items-center justify-center py-10 text-indigo-300">
                                        <ArrowRightLeft size={32} className="opacity-20 mb-2" />
                                        <span className="text-sm font-bold">{isRtl ? 'لم يتم تخصيص مواد بعد' : 'No items assigned yet'}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col gap-3 shrink-0">
                    <button 
                        onClick={handleFulfill}
                        disabled={loading || selectedMappings.length === 0}
                        className="w-full py-4 bg-emerald-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-[0.98] disabled:opacity-50"
                    >
                        {loading ? '...' : (isRtl ? 'إكمال التسليم وإصدار السند' : 'Complete Handover & Issue Voucher')}
                    </button>
                    <button onClick={onClose} className="w-full py-2 text-slate-400 font-bold text-sm">
                        {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const DispatchVoucherModal = ({ order, selectedItems, availableItems, onClose, onConfirm }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [recipientName, setRecipientName] = useState('');
    const [departmentName, setDepartmentName] = useState('');
    const [unitName, setUnitName] = useState('');

    // Local state for items in the modal to edit quantities
    const [modalItems, setModalItems] = useState<any[]>([]);

    useEffect(() => {
        if (selectedItems && selectedItems.size > 0) {
            setModalItems(Array.from(selectedItems.values()));
        } else if (order && order.items) {
            setModalItems(order.items.map((i: any) => ({ ...i, quantityToMove: i.remainingQuantity })));
        }
    }, [selectedItems, order]);

    const updateQuantity = (id: string, qty: number) => {
        setModalItems(prev => prev.map(item => {
            if (item.id === id) {
                const safeQty = Math.min(Math.max(1, qty), item.remainingQuantity);
                return { ...item, quantityToMove: safeQty };
            }
            return item;
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm({ 
            manualData: { recipientName, departmentName, unitName },
            items: modalItems.map(i => ({ id: i.id, quantityToMove: i.quantityToMove }))
        });
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl p-8 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto custom-scrollbar">
                <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center text-emerald-600 mb-6">
                        <FileDown size={32} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'صرف مواد' : 'Dispatch Items'}</h3>
                    <p className="text-slate-400 font-medium text-sm mt-1">{isRtl ? 'أدخل بيانات المستلم وكميات المواد' : 'Enter recipient details and item quantities'}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5 col-span-1 md:col-span-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'اسم المستلم' : 'Recipient Name'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/10 font-bold text-slate-700"
                                placeholder={isRtl ? 'الاسم الكامل...' : 'Full name...'}
                                value={recipientName}
                                onChange={(e) => setRecipientName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'القسم' : 'Department'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/10 font-bold text-slate-700 text-sm"
                                placeholder="..."
                                value={departmentName}
                                onChange={(e) => setDepartmentName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'الوحدة / المكتب' : 'Unit / Office'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/10 font-bold text-slate-700 text-sm"
                                placeholder="..."
                                value={unitName}
                                onChange={(e) => setUnitName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'تحديد الكميات' : 'Set Quantities'}</label>
                        <div className="bg-slate-50 rounded-[2rem] p-6 border border-slate-100">
                            <div className="space-y-4">
                                {modalItems.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between bg-white px-6 py-4 rounded-[1.5rem] border border-slate-100 shadow-sm animate-in slide-in-from-left-4">
                                        <div className="flex flex-col">
                                            <span className="font-black text-slate-800 text-sm">{item.brand || item.model}</span>
                                            {item.brand && <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.model}</span>}
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="flex flex-col items-end mr-2">
                                                <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{isRtl ? 'المتوفر' : 'In Stock'}</span>
                                                <span className="text-xs font-black text-slate-600">{item.remainingQuantity}</span>
                                            </div>
                                            <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl">
                                                <button type="button" onClick={() => updateQuantity(item.id, item.quantityToMove - 1)} className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-100 transition-all shadow-sm">-</button>
                                                <input 
                                                    type="number"
                                                    required
                                                    min="1"
                                                    max={item.remainingQuantity}
                                                    className="w-12 bg-transparent border-none text-center font-black text-slate-700 p-0 focus:ring-0"
                                                    value={item.quantityToMove}
                                                    onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                                                />
                                                <button type="button" onClick={() => updateQuantity(item.id, item.quantityToMove + 1)} className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-emerald-500 hover:border-emerald-100 transition-all shadow-sm">+</button>
                                            </div>
                                            <button 
                                                type="button" 
                                                onClick={() => setModalItems(prev => prev.filter(i => i.id !== item.id))}
                                                className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {/* Add New Item Selection */}
                                <div className="pt-4 mt-4 border-t border-dashed border-slate-200">
                                    <label className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-3 block">{isRtl ? 'إضافة مادة من المخزن' : 'Add Item From Stock'}</label>
                                    <select 
                                        className="w-full px-5 py-3.5 bg-white border-2 border-slate-100 rounded-2xl focus:border-indigo-500 transition-all font-bold text-slate-700 text-sm appearance-none"
                                        onChange={(e) => {
                                            const itemId = e.target.value;
                                            if (!itemId) return;
                                            const itemToAdd = availableItems.find((i: any) => i.id === itemId);
                                            if (itemToAdd && !modalItems.find(mi => mi.id === itemId)) {
                                                setModalItems(prev => [...prev, { ...itemToAdd, quantityToMove: 1 }]);
                                            }
                                            e.target.value = "";
                                        }}
                                    >
                                        <option value="">{isRtl ? '--- ابحث عن مادة لإضافتها ---' : '--- Search item to add ---'}</option>
                                        {availableItems
                                            .filter((ai: any) => ai.remainingQuantity > 0 && !modalItems.find(mi => mi.id === ai.id))
                                            .map((ai: any) => (
                                                <option key={ai.id} value={ai.id}>
                                                    {ai.brand ? `${ai.brand} - ` : ''}{ai.model} ({isRtl ? 'المتوفر:' : 'Stock:'} {ai.remainingQuantity})
                                                </option>
                                            ))
                                        }
                                    </select>
                                </div>

                                {modalItems.length === 0 && (
                                    <div className="text-center py-8">
                                        <Package size={40} className="mx-auto text-slate-100 mb-3" />
                                        <p className="text-slate-400 font-bold text-sm">{isRtl ? 'لم يتم اختيار مواد للصرف' : 'No items selected for dispatch'}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-3">
                        <button 
                            type="submit"
                            className="w-full py-5 bg-emerald-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-[0.98]"
                        >
                            {isRtl ? 'تأكيد وصرف المواد' : 'Confirm & Dispatch Items'}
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

const AddModal = ({ onClose, onAdded, categories }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [allProducts, setAllProducts] = useState<any[]>([]);
    
    useEffect(() => {
        api.get('/inventory/products').then(res => setAllProducts(res.data));
    }, []);
    
    const [showQuickAdd, setShowQuickAdd] = useState(false);
    
    const initialItem = {
        categoryId: '',
        productId: '',
        brand: '',
        model: '',
        quantity: 1,
        purchaseDate: format(new Date(), 'yyyy-MM-dd'),
        serialPrefix: '',
        startNumber: '0000001'
    };

    const [items, setItems] = useState<any[]>([initialItem]);
    const [notes, setNotes] = useState('');
    const [supplyDate, setSupplyDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [supplierName, setSupplierName] = useState('');

    const addRow = () => setItems([...items, { ...initialItem }]);
    const removeRow = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const updateItem = (index: number, field: string, value: any) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    const updateItemMultiple = (index: number, updates: any) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], ...updates };
        setItems(newItems);
    };

    const calculateTotalUnits = () => {
        return items.reduce((acc, item) => acc + Number(item.quantity || 0), 0);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // Validate that all items have a selected product
            const invalidItem = items.find(item => !item.productId);
            if (invalidItem) {
                toast.error(isRtl ? 'يرجى اختيار مادة لكل سطر' : 'Please select an item for each row');
                return;
            }

            setLoading(true);
            const processedItems = items.map(item => ({
                ...item,
                quantity: Number(item.quantity),
                batchSerialized: item.serialPrefix.trim().length > 0
            }));
            await api.post('/inventory', { items: processedItems, notes, supplyDate, supplierName });
            toast.success(isRtl ? 'تم التوريد بنجاح' : 'Supply order complete!');
            onAdded();
        } catch (error) {
            toast.error(isRtl ? 'خطأ في العملية' : 'Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex items-center justify-end">
            <div className="bg-white h-full w-full max-w-4xl shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
                <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">{isRtl ? 'تسجيل توريد جديد' : 'New Supply Registry'}</h2>
                        <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">{isRtl ? 'إدخال أصناف المخزن' : 'Add inventory stock'}</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-slate-50 rounded-2xl transition-all text-slate-400">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'اسم المورد' : 'Supplier Name'}</label>
                            <input 
                                placeholder={isRtl ? 'أدخل اسم المورد...' : 'Enter supplier name...'}
                                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700"
                                value={supplierName}
                                onChange={(e) => setSupplierName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تاريخ التوريد' : 'Supply Date'}</label>
                            <input 
                                type="date"
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700"
                                value={supplyDate}
                                onChange={(e) => setSupplyDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'ملاحظات إضافية' : 'General Notes'}</label>
                            <input 
                                placeholder="..."
                                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-3">
                        {items.map((item, index) => (
                            <div key={index} className="bg-slate-50 p-6 rounded-3xl relative group">
                                {items.length > 1 && (
                                    <button 
                                        type="button" 
                                        onClick={() => removeRow(index)}
                                        className="absolute -right-2 -top-2 w-8 h-8 bg-white text-rose-500 rounded-full shadow-sm border border-slate-100 flex items-center justify-center hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="space-y-1.5 col-span-1 md:col-span-3">
                                        <div className="flex justify-between items-center px-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المادة / الموديل' : 'Item / Model'}</label>
                                            <button 
                                                type="button"
                                                onClick={() => setShowQuickAdd(true)}
                                                className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-tight flex items-center gap-1"
                                            >
                                                <Plus size={10} />
                                                {isRtl ? 'تعريف مادة جديد' : 'New Definition'}
                                            </button>
                                        </div>
                                        <select 
                                            required
                                            className="w-full px-4 py-3 bg-white rounded-2xl border-2 border-slate-100 font-bold text-slate-700 text-sm cursor-pointer"
                                            value={item.productId}
                                            onChange={(e) => {
                                                const prodId = e.target.value;
                                                const prod = allProducts.find(p => p.id === prodId);
                                                if (prod) {
                                                    updateItemMultiple(index, {
                                                        productId: prodId,
                                                        categoryId: prod.categoryId,
                                                        brand: prod.brand,
                                                        model: prod.name
                                                    });
                                                } else {
                                                    updateItemMultiple(index, {
                                                        productId: '',
                                                        categoryId: ''
                                                    });
                                                }
                                            }}
                                        >
                                            <option value="">{isRtl ? '--- اختر من القائمة ---' : '--- Select from List ---'}</option>
                                            {allProducts.map(p => (
                                                <option key={p.id} value={p.id}>{p.brand ? `${p.brand} - ` : ''}{p.name} ({p.category?.name})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الكمية' : 'Qty'}</label>
                                        <input 
                                            type="number"
                                            required
                                            min="1"
                                            className="w-full px-4 py-2.5 bg-white rounded-xl border-none focus:ring-2 focus:ring-indigo-500/10 font-black text-slate-900 text-sm"
                                            value={item.quantity}
                                            onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200/50">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'البادئة (اختياري)' : 'Serial Prefix (Optional)'}</label>
                                        <input 
                                            placeholder="SN-"
                                            className="w-full px-4 py-2.5 bg-white/50 rounded-xl border-none focus:ring-2 focus:ring-indigo-500/10 font-mono text-xs"
                                            value={item.serialPrefix}
                                            onChange={(e) => updateItem(index, 'serialPrefix', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'بداية الترقيم' : 'Starts From'}</label>
                                        <input 
                                            disabled={!item.serialPrefix.trim()}
                                            className="w-full px-4 py-2.5 bg-white/50 rounded-xl border-none focus:ring-2 focus:ring-indigo-500/10 font-mono text-xs disabled:opacity-30"
                                            value={item.startNumber}
                                            onChange={(e) => updateItem(index, 'startNumber', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <button 
                        type="button"
                        onClick={addRow}
                        className="w-full mt-6 py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 font-bold hover:border-indigo-400 hover:text-indigo-500 transition-all flex items-center justify-center gap-2"
                    >
                        <Plus size={18} />
                        {isRtl ? 'أضف صنف آخر' : 'Add Another Item'}
                    </button>

                <div className="p-8 border-t border-slate-100 bg-slate-50/30">
                    <button 
                        type="submit"
                        disabled={loading}
                        className="w-full py-5 bg-slate-900 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-4"
                    >
                        {loading ? '...' : (
                            <>
                                <span>{isRtl ? 'تأكيد وحفظ التوريد' : 'Confirm & Save Supply'}</span>
                                <span className="px-3 py-1 bg-white/10 rounded-lg text-xs font-mono">{calculateTotalUnits()} {isRtl ? 'وحدة' : 'UNITS'}</span>
                            </>
                        )}
                    </button>
                    <button 
                        onClick={onClose}
                        className="w-full mt-4 py-3 text-slate-400 font-bold text-sm hover:text-slate-600 transition-all"
                    >
                        {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                </div>
                </form>
            </div>
            {showQuickAdd && (
                <ProductModal 
                    onClose={() => setShowQuickAdd(false)} 
                    onAdded={() => {
                        api.get('/inventory/products').then(res => setAllProducts(res.data));
                        setShowQuickAdd(false);
                    }} 
                    categories={categories} 
                />
            )}
        </div>
    );
};


const ProductModal = ({ onClose, onAdded, categories, product }: any) => {
    const { i18n } = useTranslation();
    const isRtl = i18n.language === 'ar';
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [unitOfMeasure, setUnitOfMeasure] = useState('قطعه');
    const [allProducts, setAllProducts] = useState<any[]>([]);

    useEffect(() => {
        if (product) {
            setName(product.name || '');
            setCategoryId(product.categoryId || '');
            setUnitOfMeasure(product.unitOfMeasure || 'Unit');
        } else {
            setName('');
            setCategoryId('');
            setUnitOfMeasure('Unit');
        }
    }, [product]);

    const fetchAllProducts = async () => {
        try {
            const res = await api.get('/inventory/products');
            setAllProducts(res.data);
        } catch (error) {}
    };

    useEffect(() => {
        fetchAllProducts();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            const payload = { name, brand: '', categoryId, unitOfMeasure };
            if (product?.id) {
                await api.put(`/inventory/products/${product.id}`, payload);
                toast.success(isRtl ? 'تم التعديل بنجاح' : 'Product definition updated');
            } else {
                await api.post('/inventory/products', payload);
                toast.success(isRtl ? 'تمت الإضافة بنجاح' : 'Product definition added');
            }
            onAdded();
            fetchAllProducts();
            if (!product) {
                setName('');
                setCategoryId('');
                setUnitOfMeasure('Unit');
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm(isRtl ? 'هل أنت متأكد؟' : 'Are you sure?')) return;
        try {
            await api.delete(`/inventory/products/${id}`);
            toast.success(isRtl ? 'تم الحذف' : 'Deleted');
            fetchAllProducts();
            onAdded();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[110] flex items-center justify-center p-4">
            <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl p-10 animate-in zoom-in-95 flex flex-col md:flex-row gap-10 max-h-[90vh] overflow-hidden">
                <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
                    <div className="flex flex-col items-center text-center mb-8">
                        <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-6">
                            {product ? <Edit2 size={32} /> : <Plus size={32} />}
                        </div>
                        <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                            {product ? (isRtl ? 'تعديل تعريف المادة' : 'Edit Item Definition') : (isRtl ? 'تعريف مادة جديد' : 'New Item Definition')}
                        </h3>
                        <p className="text-slate-400 font-medium text-sm mt-1">{isRtl ? 'إدارة أسماء ومواصفات المواد في المخزن' : 'Manage item names and specifications'}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'التصنيف' : 'Category'}</label>
                            <select 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700"
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                            >
                                <option value="">---</option>
                                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'اسم المادة / الموديل' : 'Item Name / Model'}</label>
                            <input 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700"
                                placeholder="e.g. ProBook 450, ThinkPad L14..."
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'وحدة القياس' : 'Unit of Measure'}</label>
                            <select 
                                required
                                className="w-full px-5 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/10 font-bold text-slate-700 appearance-none"
                                value={unitOfMeasure}
                                onChange={(e) => setUnitOfMeasure(e.target.value)}
                            >
                                <option value="قطعه">{isRtl ? 'قطعه' : 'Piece'}</option>
                                <option value="رزمه">{isRtl ? 'رزمه' : 'Ream'}</option>
                                <option value="صندوق">{isRtl ? 'صندوق' : 'Box'}</option>
                                <option value="دسته">{isRtl ? 'دسته' : 'Pack/Dozen'}</option>
                                <option value="كيلوجرام">{isRtl ? 'كيلوجرام' : 'KG'}</option>
                                <option value="لتر">{isRtl ? 'لتر' : 'Liter'}</option>
                                <option value="كيس">{isRtl ? 'كيس' : 'Bag'}</option>
                                <option value="برميل">{isRtl ? 'برميل' : 'Barrel'}</option>
                            </select>
                        </div>

                        <div className="pt-4 flex flex-col gap-3">
                            <button 
                                type="submit"
                                disabled={loading}
                                className="w-full py-5 bg-indigo-600 hover:bg-black text-white font-black rounded-2xl transition-all shadow-xl active:scale-[0.98]"
                            >
                                {loading ? '...' : (product ? (isRtl ? 'تحديث التعريف' : 'Update Definition') : (isRtl ? 'حفظ التعريف' : 'Save Definition'))}
                            </button>
                            <button type="button" onClick={onClose} className="w-full py-2 text-slate-400 font-bold text-sm">
                                {isRtl ? 'إغاء' : 'Cancel'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Vertical Divider */}
                <div className="hidden md:block w-px bg-slate-100" />

                {/* List Side */}
                <div className="flex-1 flex flex-col min-w-0">
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6 px-2">{isRtl ? 'التعريفات المضافة' : 'Existing Definitions'}</h4>
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                        {allProducts.map((p) => (
                            <div key={p.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between group hover:bg-white hover:border-indigo-100 transition-all">
                                <div className="flex flex-col min-w-0">
                                    <span className="text-[9px] font-black text-indigo-500 uppercase tracking-tight">{p.category?.name}</span>
                                    <span className="font-bold text-slate-800 truncate">{p.name}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={() => {
                                            setName(p.name);
                                            setCategoryId(p.categoryId);
                                            setUnitOfMeasure(p.unitOfMeasure);
                                            // Trigger editing mode if not already
                                            // We can't change the 'product' prop from here easily without a parent change
                                            // but we can just use local state to "pseudo-edit" or just tell parent to change editingProduct.
                                            // For simplicity, let's just use local state for the form.
                                        }}
                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(p.id)}
                                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StorePage;

