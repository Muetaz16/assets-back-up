import { Trash2, ArrowRightLeft, Edit2 } from 'lucide-react';
import { clsx } from 'clsx';

interface ProductDefinitionTableProps {
    products: any[];
    productSearch: string;
    isRtl: boolean;
    onDelete: (id: string) => void;
    onEdit: (product: any) => void;
    onQuickIssue: (product: any) => void;
    onSelect: (product: any, quantity?: number) => void;
    selectedIds: Map<string, number>;
}

const ProductDefinitionTable: React.FC<ProductDefinitionTableProps> = ({ products, productSearch, isRtl, onDelete, onEdit, onQuickIssue, onSelect, selectedIds }) => {
    const filtered = products.filter(p => {
        const s = productSearch.toLowerCase();
        return (p.name || '').toLowerCase().includes(s) || 
               (p.brand || '').toLowerCase().includes(s) ||
               (p.category?.name || '').toLowerCase().includes(s);
    });

    return (
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-100">
                            <th className="w-16 px-6 py-6 text-center"></th>
                            <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'التصنيف' : 'Category'}</th>
                            <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'اسم المادة / الموديل' : 'Item Name / Model'}</th>
                            <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">{isRtl ? 'وحدة القياس' : 'Unit'}</th>
                            <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">{isRtl ? 'الرصيد الحالي' : 'Stock Count'}</th>
                            <th className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">{isRtl ? 'كمية الصرف' : 'Issue Qty'}</th>
                            <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">{isRtl ? 'إدارة' : 'Manage'}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {filtered.map((product) => {
                            const isSelected = selectedIds.has(product.id);
                            const currentQty = selectedIds.get(product.id) || 1;
                            
                            return (
                                <tr key={product.id} className={clsx(
                                    "transition-all duration-200",
                                    isSelected ? "bg-indigo-50/30" : "hover:bg-slate-50/50"
                                )}>
                                    <td className="px-6 py-5 text-center">
                                        <button 
                                            onClick={() => onSelect(product, currentQty)}
                                            className={clsx(
                                                "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all mx-auto",
                                                isSelected ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-200 text-transparent hover:border-indigo-400"
                                            )}
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                        </button>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className="text-[11px] font-black text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg">
                                            {product.category?.name}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 font-bold text-slate-600">{product.name}</td>
                                    <td className="px-6 py-5 text-center">
                                        <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-md uppercase tracking-wider">
                                            {product.unitOfMeasure}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 text-center">
                                        <span className={clsx(
                                            "text-lg font-black",
                                            product.totalStock === 0 ? "text-rose-500" : "text-emerald-600"
                                        )}>
                                            {product.totalStock}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 text-center">
                                        <input 
                                            type="number"
                                            disabled={!isSelected || product.totalStock === 0}
                                            min="1"
                                            max={product.totalStock}
                                            className="w-20 px-3 py-2 bg-white border border-slate-200 rounded-xl font-black text-slate-700 focus:ring-4 focus:ring-indigo-500/10 text-center disabled:opacity-30 transition-all"
                                            value={currentQty}
                                            onChange={(e) => onSelect(product, Number(e.target.value))}
                                        />
                                    </td>
                                    <td className="px-8 py-5 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <button 
                                                onClick={() => onQuickIssue(product)}
                                                disabled={product.totalStock === 0}
                                                className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all disabled:opacity-30 disabled:hover:bg-transparent"
                                                title={isRtl ? 'صرف سريع' : 'Quick Issue'}
                                            >
                                                <ArrowRightLeft size={18} />
                                            </button>
                                            <button 
                                                onClick={() => onEdit(product)}
                                                className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                title={isRtl ? 'تعديل التعريف' : 'Edit Definition'}
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button 
                                                onClick={() => onDelete(product.id)}
                                                className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                                title={isRtl ? 'حذف التعريف' : 'Delete Definition'}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-20 text-center">
                                    <p className="text-slate-400 font-bold">{isRtl ? 'لا توجد تعريفات مواد مضافة' : 'No item definitions added yet'}</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ProductDefinitionTable;
