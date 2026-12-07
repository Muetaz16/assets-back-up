import React from 'react';

interface CategorySummaryProps {
    categories: any[];
    flatItems: any[];
}

const CategorySummary: React.FC<CategorySummaryProps> = ({ categories, flatItems }) => {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            {categories.map((cat: any) => {
                const catItems = flatItems.filter(i => i.categoryId === cat.id);
                const totalQty = catItems.reduce((acc, i) => acc + i.quantity, 0);
                const availQty = catItems.reduce((acc, i) => acc + i.remainingQuantity, 0);
                
                if (totalQty === 0) return null;

                return (
                    <div key={cat.id} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 group-hover:text-indigo-500 transition-colors">{cat.name}</div>
                        <div className="flex items-end justify-between">
                            <div className="text-2xl font-black text-slate-800">{availQty}</div>
                            <div className="text-[10px] font-bold text-slate-300 pb-1">/ {totalQty}</div>
                        </div>
                        <div className="w-full h-1 bg-slate-50 rounded-full mt-3 overflow-hidden">
                            <div 
                                className="h-full bg-indigo-500 rounded-full" 
                                style={{ width: `${(availQty / totalQty) * 100}%` }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default CategorySummary;
