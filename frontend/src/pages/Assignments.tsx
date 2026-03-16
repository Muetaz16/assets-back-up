import React, { useEffect, useState } from 'react';
import api from '../api/client';
import {
    ClipboardList,
    Search,
    Plus,
    User,
    Monitor,
    Calendar,
    Undo2,
    Edit2,
    Trash2
} from 'lucide-react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { useSearch } from '../context/SearchContext';
import SearchableSelect from '../components/common/SearchableSelect';


const Assignments = () => {
    const { searchQuery, setSearchQuery } = useSearch();
    const [assignments, setAssignments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [employees, setEmployees] = useState<any[]>([]);
    const [assets, setAssets] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAssignment, setEditingAssignment] = useState<any>(null);
    const [formData, setFormData] = useState({
        assetId: '',
        employeeId: '',
        conditionNotes: '',
        accountable: '',
        responsible: '',
        company: '',
        department: '',
        unit: '',
        requestNo: '',
    });

    useEffect(() => {
        fetchData();
    }, [searchQuery]);

    const fetchData = async () => {
        try {
            const [assignmentsRes, employeesRes, assetsRes] = await Promise.all([
                api.get('/assignments', { params: { search: searchQuery } }),
                api.get('/employees', { params: { take: 999 } }),
                api.get('/assets', { params: { status: 'IN_STOCK', take: 999 } })
            ]);
            setAssignments(assignmentsRes.data.assignments);
            setEmployees(employeesRes.data.employees);
            setAssets(assetsRes.data.assets);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingAssignment) {
                await api.put(`/assignments/${editingAssignment.id}`, {
                    employeeId: formData.employeeId,
                    conditionNotes: formData.conditionNotes
                });
                toast.success('Assignment updated successfully');
            } else {
                await api.post('/assignments/assign', formData);
                toast.success('Asset assigned successfully');
            }
            closeModal();
            fetchData();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save assignment');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this assignment record? This will revert the asset status if it was active.')) return;
        try {
            await api.delete(`/assignments/${id}`);
            toast.success('Assignment deleted successfully');
            fetchData();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete assignment');
        }
    };

    const openEditModal = (item: any) => {
        setEditingAssignment(item);
        setFormData({
            assetId: item.assetId,
            employeeId: item.employeeId,
            conditionNotes: item.conditionNotes || '',
            accountable: item.accountable || '',
            responsible: item.responsible || '',
            company: item.company || '',
            department: item.department || '',
            unit: item.unit || '',
            requestNo: item.requestNo || '',
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAssignment(null);
        setFormData({ assetId: '', employeeId: '', conditionNotes: '', accountable: '', responsible: '', company: '', department: '', unit: '', requestNo: '' });
    };

    const handleReturn = async (id: string) => {
        if (!window.confirm('Mark this asset as returned?')) return;
        try {
            await api.post(`/assignments/return/${id}`);
            toast.success('Asset returned successfully');
            fetchData();
        } catch (error) {
            toast.error('Failed to return asset');
        }
    };


    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title="Asset Assignments" />

            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 bg-white p-2 border border-slate-200 rounded-xl flex-1 max-w-lg">
                        <div className="flex items-center gap-2 pl-2 w-full">
                            <Search className="w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search employees or assets..."
                                className="bg-transparent border-none focus:ring-0 text-sm w-full"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="btn btn-primary gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        New Assignment
                    </button>
                </div>

                <div className="card overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">Employee</th>
                                <th className="px-6 py-4">Asset Detail</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {assignments.map((item) => (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center">
                                                <User className="w-4 h-4 text-brand-600" />
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-900">{item.employee.fullName}</p>
                                                <p className="text-xs text-slate-500">{item.employee.department}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                                                <Monitor className="w-4 h-4 text-slate-500" />
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-900">{item.asset.assetCode}</p>
                                                <p className="text-xs text-slate-500">{item.asset.brand} {item.asset.model}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        {item.returnDate ? (
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-500">Returned</span>
                                        ) : (
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-brand-100 text-brand-700">Active</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <Calendar className="w-3.3 h-3.3" />
                                            {format(new Date(item.assignedDate), 'MMM dd, yyyy')}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                                        {!item.returnDate && (
                                            <button
                                                onClick={() => handleReturn(item.id)}
                                                className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-orange-600"
                                                title="Mark as Returned"
                                            >
                                                <Undo2 className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => openEditModal(item)}
                                            className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-brand-600"
                                            title="Edit Assignment"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-red-600"
                                            title="Delete Assignment"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {assignments.length === 0 && !loading && (
                        <div className="p-20 text-center">
                            <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">No assignments found</p>
                        </div>
                    )}
                </div>
            </main>

            {/* Assignment Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                            <h3 className="text-lg font-bold text-slate-800">
                                {editingAssignment ? 'Edit Assignment' : 'Assign New Asset'}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">&times;</button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 space-y-5">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <SearchableSelect
                                        label="Employee"
                                        placeholder="Search for employee name or code..."
                                        options={employees.map(e => ({
                                            id: e.id,
                                            label: e.fullName,
                                            subLabel: `${e.employeeCode} • ${e.department}`
                                        }))}
                                        value={formData.employeeId}
                                        onChange={(val: string) => setFormData({ ...formData, employeeId: val })}
                                        required
                                    />
                                </div>
                                <div className="col-span-2">
                                    <SearchableSelect
                                        label="Asset"
                                        placeholder="Search for code, brand or model..."
                                        options={editingAssignment ? [
                                            {
                                                id: editingAssignment.asset.id,
                                                label: editingAssignment.asset.assetCode,
                                                subLabel: `${editingAssignment.asset.brand} ${editingAssignment.asset.model} • SN: ${editingAssignment.asset.serialNumber} • ${editingAssignment.asset.category?.name}`
                                            }
                                        ] : assets.map(a => ({
                                            id: a.id,
                                            label: a.assetCode,
                                            subLabel: `${a.brand} ${a.model} • SN: ${a.serialNumber} • ${a.category?.name}`
                                        }))}
                                        value={formData.assetId}
                                        onChange={(val: string) => setFormData({ ...formData, assetId: val })}
                                        disabled={!!editingAssignment}
                                        required
                                    />

                                    {editingAssignment && (
                                        <p className="text-[10px] text-slate-400 mt-1 italic">Asset cannot be changed. Delete and create new if needed.</p>
                                    )}
                                </div>


                                {/* Accountable & Responsible */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Accountable <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input" placeholder="Person accountable" value={formData.accountable} onChange={(e) => setFormData({ ...formData, accountable: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Responsible <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input" placeholder="Person responsible" value={formData.responsible} onChange={(e) => setFormData({ ...formData, responsible: e.target.value })} />
                                </div>

                                {/* Company, Department, Unit */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Company <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input" placeholder="e.g. IPH, ERADDA" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Department <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input" placeholder="e.g. HR, BDC, BDSD" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Unit / Division <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input" placeholder="e.g. ITU, H&O, N/A" value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Request No. <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <input className="input font-mono" placeholder="e.g. REQ-2026-001" value={formData.requestNo} onChange={(e) => setFormData({ ...formData, requestNo: e.target.value })} />
                                </div>

                                {/* Condition Notes */}
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Condition Notes <span className="text-slate-300 font-normal normal-case">(optional)</span></label>
                                    <textarea
                                        className="input min-h-[80px]"
                                        placeholder="Any notes about the device condition..."
                                        value={formData.conditionNotes}
                                        onChange={(e) => setFormData({ ...formData, conditionNotes: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={closeModal} className="btn btn-secondary px-6">Cancel</button>
                                <button type="submit" className="btn btn-primary px-10">
                                    {editingAssignment ? 'Update Assignment' : 'Confirm Assignment'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Assignments;
