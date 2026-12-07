import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import {
    Plus,
    Search,
    Building2,
    Globe,
    Monitor,
    ChevronRight,
    Trash2,
    Edit2,
    X
} from 'lucide-react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { useSearch } from '../context/SearchContext';
import { useDebounce } from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';

const Employees = () => {
    const { user } = useAuth();
    const { searchQuery, setSearchQuery } = useSearch();
    const debouncedSearch = useDebounce(searchQuery, 400);
    const { t } = useTranslation();
    const [employees, setEmployees] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<any>(null);
    const [formData, setFormData] = useState({
        fullName: '',
        department: '',
        country: '',
        employeeCode: '',
    });
    const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
    const [isViewAssetsModalOpen, setIsViewAssetsModalOpen] = useState(false);
    const [fetchingAssets, setFetchingAssets] = useState(false);


    useEffect(() => {
        fetchEmployees();
    }, [debouncedSearch]);

    const fetchEmployees = async () => {
        try {
            const { data } = await api.get('/employees', { params: { search: debouncedSearch } });
            setEmployees(data.employees);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8 text-slate-400 font-medium">{t('employees.loading_employees')}</div>;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingEmployee) {
                await api.put(`/employees/${editingEmployee.id}`, formData);
                toast.success(t('employees.update_success'));
            } else {
                await api.post('/employees', formData);
                toast.success(t('employees.add_success'));
            }
            setIsModalOpen(false);
            setEditingEmployee(null);
            setFormData({ fullName: '', department: '', country: '', employeeCode: '' });
            fetchEmployees();
        } catch (error: any) {
            const message = error.response?.data?.message || 'Failed to save employee';
            toast.error(message);
        }
    };

    const handleEditClick = (emp: any) => {
        setEditingEmployee(emp);
        setFormData({
            fullName: emp.fullName,
            department: emp.department,
            country: emp.country,
            employeeCode: emp.employeeCode,
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(t('employees.delete_confirm', { name }))) return;
        try {
            await api.delete(`/employees/${id}`);
            toast.success(t('employees.delete_success'));
            fetchEmployees();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete employee');
        }
    };

    const handleViewAssets = async (empId: string) => {
        setFetchingAssets(true);
        try {
            const { data } = await api.get(`/employees/${empId}`);
            setSelectedEmployee(data);
            setIsViewAssetsModalOpen(true);
        } catch (error) {
            toast.error('Failed to fetch employee assets');
        } finally {
            setFetchingAssets(false);
        }
    };


    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title={t('employees.title')} />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 bg-white p-2 border border-slate-200 rounded-xl flex-1 max-w-lg">
                        <div className="flex items-center gap-2 pl-2">
                            <Search className="w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder={t('employees.search_placeholder')}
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
                    </div>

                    {(user?.role === 'ADMIN' || user?.canEditEmployees) && (
                        <button
                            onClick={() => {
                                setEditingEmployee(null);
                                setFormData({ fullName: '', department: '', country: '', employeeCode: '' });
                                setIsModalOpen(true);
                            }}
                            className="btn btn-primary gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            {t('employees.add_employee')}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {employees.map((emp) => (
                        <div key={emp.id} className="card p-6 hover:shadow-md transition-all group border-none">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-12 h-12 rounded-2xl my-avatar flex items-center justify-center font-bold text-xl uppercase">
                                    {emp.fullName.trim().charAt(0)}
                                </div>
                                <span className="text-xs font-mono text-slate-400">#{emp.employeeCode}</span>
                            </div>

                            <h3 className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors uppercase">{emp.fullName}</h3>

                            <div className="mt-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                    <Building2 className="w-4 h-4" />
                                    {emp.department}
                                </div>
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                    <Globe className="w-4 h-4" />
                                    {emp.country}
                                </div>
                            </div>

                            <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                                <div className="flex -space-x-2">
                                    <div className="w-7 h-7 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center">
                                        <Monitor className="w-3.5 h-3.5 text-slate-400" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {(user?.role === 'ADMIN' || user?.canEditEmployees) && (
                                        <>
                                            <button
                                                onClick={() => handleEditClick(emp)}
                                                className="p-1.5 rounded-lg text-slate-300 hover:text-brand-600 hover:bg-brand-50 transition-all"
                                                title="Edit Employee"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(emp.id, emp.fullName)}
                                                className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all"
                                                title="Delete Employee"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                    <button 
                                        onClick={() => handleViewAssets(emp.id)}
                                        disabled={fetchingAssets}
                                        className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 disabled:opacity-50"
                                    >
                                        {fetchingAssets ? t('common.loading') : t('employees.view_assets.view_btn')}
                                        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
                                    </button>

                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </main>

            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-md animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-800">
                                {editingEmployee ? t('employees.modal.edit_title') : t('employees.modal.add_title')}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">&times;</button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('employees.modal.full_name')}</label>
                                <input required className="input" placeholder={t('employees.modal.placeholder.full_name')} value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('employees.modal.employee_code')}</label>
                                <input required className="input font-mono" placeholder={t('employees.modal.placeholder.employee_code')} value={formData.employeeCode} onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('employees.modal.department')}</label>
                                <input required className="input" placeholder={t('employees.modal.placeholder.department')} value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{t('employees.modal.country')}</label>
                                <input required className="input" placeholder={t('employees.modal.placeholder.country')} value={formData.country} onChange={(e) => setFormData({ ...formData, country: e.target.value })} />
                            </div>
                            <div className="flex justify-end gap-3 mt-8">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary flex-1">{t('common.cancel')}</button>
                                <button type="submit" className="btn btn-primary flex-1">
                                    {editingEmployee ? t('employees.modal.update_btn') : t('employees.add_employee')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* View Assets Modal */}
            {isViewAssetsModalOpen && selectedEmployee && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-lg animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">{selectedEmployee.fullName}</h3>
                                <p className="text-xs text-slate-500 font-mono">#{selectedEmployee.employeeCode}</p>
                            </div>
                            <button onClick={() => setIsViewAssetsModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
                        </div>
                        
                        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('employees.view_assets.count_label')} ({selectedEmployee.assignments.length})</h4>
                            
                            {selectedEmployee.assignments.length > 0 ? (
                                <div className="space-y-3">
                                    {selectedEmployee.assignments.map((assignment: any) => (
                                        <div key={assignment.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                                            <div className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center text-brand-600">
                                                <Monitor className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-0.5">
                                                    <p className="font-bold text-slate-900 truncate">{assignment.asset.brand} {assignment.asset.model}</p>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 uppercase">
                                                        {assignment.asset.category.name}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 font-mono">ID: {assignment.asset.assetCode}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
                                    <Monitor className="w-8 h-8 text-slate-200 mx-auto mb-3" />
                                    <p className="text-slate-400 text-sm font-medium">{t('employees.view_assets.no_assets')}</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-slate-50 bg-slate-50/30">
                            <button 
                                onClick={() => setIsViewAssetsModalOpen(false)}
                                className="btn btn-secondary w-full"
                            >
                                {t('employees.view_assets.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


export default Employees;
