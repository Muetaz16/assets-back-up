import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { 
  Plus, 
  Trash2, 
  ChevronRight, 
  Users, 
  Building2, 
  Layers, 
  AlertCircle,
  Edit2
} from 'lucide-react';
import toast from 'react-hot-toast';



interface Group {
  id: string;
  name: string;
  shortCode?: string;
  _count?: { departments: number; users: number };
}

interface Department {
  id: string;
  name: string;
  groupId: string;
  group: { name: string };
  shortCode?: string;
  _count?: { units: number; users: number };
}

interface Unit {
  id: string;
  name: string;
  departmentId: string;
  shortCode?: string;
  department: { name: string; group: { name: string } };
}

interface Office {
  id: string;
  name: string;
  groupId: string;
  shortCode?: string;
  Group?: { name: string };
  group?: { name: string };
  _count?: { Employee?: number; ITUser?: number; employees?: number; users?: number };
}

const OrganizationManagement = () => {
    const { t } = useTranslation();
    const [groups, setGroups] = useState<Group[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [offices, setOffices] = useState<Office[]>([]);
    const [loading, setLoading] = useState(true);

    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupShortCode, setNewGroupShortCode] = useState('');
    const [newDeptName, setNewDeptName] = useState('');
    const [newDeptShortCode, setNewDeptShortCode] = useState('');
    const [newDeptGroupId, setNewDeptGroupId] = useState('');
    const [newUnitName, setNewUnitName] = useState('');
    const [newUnitCode, setNewUnitCode] = useState('');
    const [newUnitDeptId, setNewUnitDeptId] = useState('');
    const [newOfficeName, setNewOfficeName] = useState('');
    const [newOfficeCode, setNewOfficeCode] = useState('');
    const [newOfficeGroupId, setNewOfficeGroupId] = useState('');
    const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
    const [editingDept, setEditingDept] = useState<Department | null>(null);
    const [editingGroup, setEditingGroup] = useState<Group | null>(null);
    const [editingOffice, setEditingOffice] = useState<Office | null>(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [gRes, dRes, uRes, oRes] = await Promise.all([
                api.get('/org/groups'),
                api.get('/org/departments'),
                api.get('/org/units'),
                api.get('/org/offices')
            ]);
            setGroups(gRes.data);
            if (gRes.data.length > 0 && !newDeptGroupId) {
                setNewDeptGroupId(gRes.data[0].id);
            }
            if (gRes.data.length > 0 && !newOfficeGroupId) {
                setNewOfficeGroupId(gRes.data[0].id);
            }
            setDepartments(dRes.data);
            setUnits(uRes.data);
            setOffices(oRes.data);
        } catch (error) {
            toast.error(t('organization.load_error'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);



    const handleAddGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGroupName.trim()) return;
        try {
            await api.post('/org/groups', { name: newGroupName, shortCode: newGroupShortCode });
            setNewGroupName('');
            setNewGroupShortCode('');
            fetchData();
            toast.success(t('organization.create_success.group'));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error creating group');
        }
    };

    const handleUpdateGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingGroup) return;
        try {
            await api.put(`/org/groups/${editingGroup.id}`, {
                name: editingGroup.name,
                shortCode: editingGroup.shortCode
            });
            setEditingGroup(null);
            fetchData();
            toast.success('Group updated successfully');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error updating group');
        }
    };

    const handleAddDept = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newDeptName.trim()) return toast.error('Department name is required');
        if (!newDeptGroupId) return toast.error('Please select a Group');
        try {
            await api.post('/org/departments', { 
                name: newDeptName, 
                groupId: newDeptGroupId,
                shortCode: newDeptShortCode 
            });
            setNewDeptName('');
            setNewDeptShortCode('');
            fetchData();
            toast.success(t('organization.create_success.dept'));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error creating department');
        }
    };

    const handleUpdateDept = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingDept) return;
        try {
            await api.put(`/org/departments/${editingDept.id}`, {
                name: editingDept.name,
                groupId: editingDept.groupId,
                shortCode: editingDept.shortCode
            });
            setEditingDept(null);
            fetchData();
            toast.success('Department updated successfully');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error updating department');
        }
    };

    const handleAddUnit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUnitName.trim()) return toast.error('Unit name is required');
        if (!newUnitDeptId) return toast.error('Please select a Department');
        try {
            await api.post('/org/units', { 
                name: newUnitName, 
                departmentId: newUnitDeptId,
                shortCode: newUnitCode 
            });
            setNewUnitName('');
            setNewUnitCode('');
            fetchData();
            toast.success(t('organization.create_success.unit'));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error creating unit');
        }
    };

    const handleUpdateUnit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUnit) return;
        try {
            await api.put(`/org/units/${editingUnit.id}`, {
                name: editingUnit.name,
                shortCode: editingUnit.shortCode,
                departmentId: editingUnit.departmentId
            });
            setEditingUnit(null);
            fetchData();
            toast.success('Unit updated successfully');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error updating unit');
        }
    };

    const handleAddOffice = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newOfficeName.trim() || !newOfficeGroupId) return;
        try {
            await api.post('/org/offices', { 
                name: newOfficeName, 
                groupId: newOfficeGroupId,
                shortCode: newOfficeCode 
            });
            setNewOfficeName('');
            setNewOfficeCode('');
            fetchData();
            toast.success(t('organization.create_success.office'));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error creating office');
        }
    };

    const handleUpdateOffice = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingOffice) return;
        if (!editingOffice.name.trim()) return toast.error('Office name is required');
        try {
            await api.put(`/org/offices/${editingOffice.id}`, {
                name: editingOffice.name.trim(),
                groupId: editingOffice.groupId,
                shortCode: editingOffice.shortCode
            });
            setEditingOffice(null);
            fetchData();
            toast.success(t('organization.update_success.office', 'Office updated successfully'));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error updating office');
        }
    };

    const handleDelete = async (type: 'groups' | 'departments' | 'units' | 'offices', id: string) => {
        if (!confirm(t('organization.confirm_delete'))) return;
        try {
            await api.delete(`/org/${type}/${id}`);
            fetchData();
            toast.success(t('organization.delete_success'));
        } catch (error: any) {
            toast.error(t('organization.delete_error'));
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto bg-slate-50 min-h-screen animate-in fade-in duration-500">
            <header className="mb-10">
                <h1 className="text-3xl font-bold text-slate-900 mb-2">{t('organization.title')}</h1>
                <p className="text-slate-500">{t('organization.subtitle')}</p>
            </header>



            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Groups Section */}
                <section className="card overflow-hidden">
                    <div className="p-6 border-b border-slate-100/50 dark:border-slate-800/50 bg-slate-50/5">
                        <div className="flex items-center gap-2 mb-4">
                            <Layers className="w-5 h-5 text-indigo-600" />
                            <h2 className="text-lg font-semibold text-slate-800">{t('organization.groups.title')}</h2>
                        </div>
                        <form onSubmit={handleAddGroup} className="space-y-3">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newGroupShortCode}
                                    onChange={(e) => setNewGroupShortCode(e.target.value.toUpperCase())}
                                    placeholder="Code (IPH)"
                                    maxLength={4}
                                    className="input w-24 text-center text-sm font-bold"
                                />
                                <input
                                    type="text"
                                    value={newGroupName}
                                    onChange={(e) => setNewGroupName(e.target.value)}
                                    placeholder={t('organization.groups.placeholder')}
                                    className="input flex-1 text-sm"
                                />
                                <button type="submit" className="btn btn-primary p-2 h-10 w-10 flex items-center justify-center flex-shrink-0">
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        </form>
                    </div>
                    <div className="divide-y divide-slate-100/50 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto custom-scrollbar">
                        {groups.map(g => (
                            <div key={g.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition group flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-1.5 py-0.5 bg-indigo-500/10 dark:bg-amber-500/15 text-indigo-700 dark:text-amber-500 rounded text-[10px] font-mono font-bold">
                                            {g.shortCode || '---'}
                                        </span>
                                        <h3 className="font-bold text-slate-700">{g.name}</h3>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                        {t('organization.groups.counts', { depts: g._count?.departments, users: g._count?.users })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setEditingGroup(g)} className="p-1.5 text-slate-300 hover:text-indigo-600 rounded-md">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete('groups', g.id)} className="p-1.5 text-slate-300 hover:text-rose-500 rounded-md">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Departments Section */}
                <section className="card overflow-hidden">
                    <div className="p-6 border-b border-slate-100/50 dark:border-slate-800/50 bg-slate-50/5">
                        <div className="flex items-center gap-2 mb-4">
                            <Building2 className="w-5 h-5 text-emerald-600" />
                            <h2 className="text-lg font-semibold text-slate-800">{t('organization.departments.title')}</h2>
                        </div>
                        <form onSubmit={handleAddDept} className="space-y-2">
                            <select 
                                value={newDeptGroupId}
                                onChange={(e) => setNewDeptGroupId(e.target.value)}
                                className="input w-full text-sm cursor-pointer"
                            >
                                <option value="">Select Group...</option>
                                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                            </select>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newDeptShortCode}
                                    onChange={(e) => setNewDeptShortCode(e.target.value.toUpperCase())}
                                    placeholder="Code"
                                    maxLength={4}
                                    className="input w-20 text-center text-sm font-bold"
                                />
                                <input
                                    type="text"
                                    value={newDeptName}
                                    onChange={(e) => setNewDeptName(e.target.value)}
                                    placeholder={t('organization.departments.placeholder')}
                                    className="input flex-1 text-sm"
                                />
                                <button type="submit" className="btn btn-primary p-2 h-10 w-10 flex items-center justify-center flex-shrink-0">
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        </form>
                    </div>
                    <div className="divide-y divide-slate-100/50 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto custom-scrollbar">
                        {departments.map(d => (
                            <div key={d.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-1.5 py-0.5 bg-emerald-500/10 dark:bg-amber-500/15 text-emerald-700 dark:text-amber-500 rounded text-[10px] font-mono font-bold">
                                            {d.shortCode || '---'}
                                        </span>
                                        <h3 className="font-bold text-slate-700">{d.name}</h3>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-slate-400">
                                        <span>{d.group?.name}</span>
                                        <ChevronRight className="w-3 h-3" />
                                        <span>{t('organization.departments.counts', { units: d._count?.units })}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setEditingDept(d)} className="p-1.5 text-slate-300 hover:text-emerald-600 rounded-md">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete('departments', d.id)} className="p-1.5 text-slate-300 hover:text-rose-500 rounded-md">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Units Section */}
                <section className="card overflow-hidden">
                    <div className="p-6 border-b border-slate-100/50 dark:border-slate-800/50 bg-slate-50/5">
                        <div className="flex items-center gap-2 mb-4">
                            <Users className="w-5 h-5 text-amber-600" />
                            <h2 className="text-lg font-semibold text-slate-800">{t('organization.units.title')}</h2>
                        </div>
                        <form onSubmit={handleAddUnit} className="space-y-2">
                            <select 
                                value={newUnitDeptId}
                                onChange={(e) => setNewUnitDeptId(e.target.value)}
                                className="input w-full text-sm cursor-pointer"
                            >
                                <option value="">{t('organization.units.select_dept')}</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.group?.name})</option>)}
                            </select>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newUnitName}
                                    onChange={(e) => setNewUnitName(e.target.value)}
                                    placeholder={t('organization.units.placeholder')}
                                    className="input flex-1 text-sm"
                                />
                                <input
                                    type="text"
                                    value={newUnitCode}
                                    onChange={(e) => setNewUnitCode(e.target.value.toUpperCase())}
                                    placeholder="Code"
                                    className="input w-20 text-center text-sm font-bold"
                                    maxLength={4}
                                />
                                <button type="submit" className="btn btn-primary p-2 h-10 w-10 flex items-center justify-center flex-shrink-0">
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        </form>
                    </div>
                    <div className="divide-y divide-slate-100/50 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto custom-scrollbar">
                        {units.map(u => (
                            <div key={u.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-1.5 py-0.5 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-500 rounded text-[10px] font-mono font-bold">
                                            {u.shortCode || '---'}
                                        </span>
                                        <h3 className="font-bold text-slate-700">{u.name}</h3>
                                    </div>
                                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                                        <span>{u.department?.group?.name}</span>
                                        <ChevronRight className="w-3 h-3" />
                                        <span>{u.department?.name}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setEditingUnit(u)} className="p-1.5 text-slate-300 hover:text-indigo-600 rounded-md">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete('units', u.id)} className="p-1.5 text-slate-300 hover:text-rose-500 rounded-md">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Offices Section */}
                <section className="card overflow-hidden lg:col-span-3">
                    <div className="p-6 border-b border-slate-100/50 dark:border-slate-800/50 bg-slate-50/5">
                        <div className="flex items-center gap-2 mb-4">
                            <Building2 className="w-5 h-5 text-purple-600" />
                            <h2 className="text-lg font-semibold text-slate-800">{t('organization.offices.title')}</h2>
                        </div>
                        <form onSubmit={handleAddOffice} className="flex flex-wrap gap-4 items-end">
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">{t('organization.offices.select_group')}</label>
                                <select 
                                    value={newOfficeGroupId}
                                    onChange={(e) => setNewOfficeGroupId(e.target.value)}
                                    className="input w-full text-sm cursor-pointer"
                                >
                                    <option value="">{t('organization.offices.select_group')}</option>
                                    {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">{t('organization.offices.placeholder')}</label>
                                <input
                                    type="text"
                                    value={newOfficeName}
                                    onChange={(e) => setNewOfficeName(e.target.value)}
                                    placeholder={t('organization.offices.placeholder')}
                                    className="input w-full text-sm"
                                />
                            </div>
                            <div className="w-32">
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">{t('organization.offices.code')}</label>
                                <input
                                    type="text"
                                    value={newOfficeCode}
                                    onChange={(e) => setNewOfficeCode(e.target.value.toUpperCase())}
                                    placeholder="CODE"
                                    className="input w-full text-center text-sm font-bold"
                                    maxLength={4}
                                />
                            </div>
                            <button type="submit" className="btn btn-primary px-6 py-2">
                                {t('common.add')}
                            </button>
                        </form>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-6">
                        {offices.map(o => (
                            <div key={o.id} className="p-4 my-filter-card rounded-2xl flex items-center justify-between group hover:shadow-md transition-all">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-1.5 py-0.5 bg-purple-500/10 dark:bg-amber-500/15 text-purple-700 dark:text-amber-500 rounded text-[10px] font-mono font-bold">
                                            {o.shortCode || '---'}
                                        </span>
                                        <h3 className="font-bold text-slate-700">{o.name}</h3>
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-tight">{o.Group?.name || o.group?.name}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button 
                                        type="button"
                                        onClick={() => setEditingOffice(o)} 
                                        className="p-1.5 text-slate-300 hover:text-purple-600 rounded-md transition-colors"
                                        title={t('common.edit')}
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => handleDelete('offices', o.id)} 
                                        className="p-1.5 text-slate-300 hover:text-rose-500 rounded-md transition-colors"
                                        title={t('common.delete')}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
            
            {/* Edit Group Modal */}
            {editingGroup && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-800">Edit Group</h2>
                            <button onClick={() => setEditingGroup(null)} className="text-slate-400 hover:text-slate-600">×</button>
                        </div>
                        
                        <form onSubmit={handleUpdateGroup} className="space-y-4">
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Group Name</label>
                                    <input
                                        type="text"
                                        value={editingGroup.name}
                                        onChange={(e) => setEditingGroup({...editingGroup, name: e.target.value})}
                                        className="input w-full text-sm"
                                    />
                                </div>
                                <div className="w-24">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Code</label>
                                    <input
                                        type="text"
                                        value={editingGroup.shortCode || ''}
                                        onChange={(e) => setEditingGroup({...editingGroup, shortCode: e.target.value.toUpperCase()})}
                                        className="input w-full text-center text-sm font-bold"
                                        maxLength={4}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setEditingGroup(null)} className="flex-1 py-3 btn btn-secondary">
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-1 py-3 btn btn-primary"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Dept Modal */}
            {editingDept && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-800">Edit Department</h2>
                            <button onClick={() => setEditingDept(null)} className="text-slate-400 hover:text-slate-600">×</button>
                        </div>
                        
                        <form onSubmit={handleUpdateDept} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Parent Group</label>
                                <select 
                                    value={editingDept.groupId}
                                    onChange={(e) => setEditingDept({...editingDept, groupId: e.target.value})}
                                    className="input w-full text-sm cursor-pointer"
                                >
                                    {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </div>
                            
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Dept Name</label>
                                    <input
                                        type="text"
                                        value={editingDept.name}
                                        onChange={(e) => setEditingDept({...editingDept, name: e.target.value})}
                                        className="input w-full text-sm"
                                    />
                                </div>
                                <div className="w-24">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Code</label>
                                    <input
                                        type="text"
                                        value={(editingDept as any).shortCode || ''}
                                        onChange={(e) => setEditingDept({...editingDept, shortCode: e.target.value.toUpperCase()})}
                                        className="input w-full text-center text-sm font-bold"
                                        maxLength={4}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setEditingDept(null)} className="flex-1 py-3 btn btn-secondary">
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-1 py-3 btn btn-primary"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {groups.length === 0 && !loading && (
                <div className="mt-10 p-12 text-center bg-indigo-50 rounded-3xl border border-indigo-100">
                    <AlertCircle className="w-12 h-12 text-indigo-400 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-indigo-900 mb-2">{t('organization.get_started.title')}</h3>
                    <p className="text-indigo-600">{t('organization.get_started.description')}</p>
                </div>
            )}

            {/* Edit Unit Modal */}
            {editingUnit && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-800">Edit Unit</h2>
                            <button onClick={() => setEditingUnit(null)} className="text-slate-400 hover:text-slate-600">×</button>
                        </div>
                        
                        <form onSubmit={handleUpdateUnit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Parent Department</label>
                                <select 
                                    value={editingUnit.departmentId}
                                    onChange={(e) => setEditingUnit({...editingUnit, departmentId: e.target.value})}
                                    className="input w-full text-sm cursor-pointer"
                                >
                                    {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.group?.name})</option>)}
                                </select>
                            </div>
                            
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Unit Name</label>
                                    <input
                                        type="text"
                                        value={editingUnit.name}
                                        onChange={(e) => setEditingUnit({...editingUnit, name: e.target.value})}
                                        className="input w-full text-sm"
                                    />
                                </div>
                                <div className="w-24">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Code</label>
                                    <input
                                        type="text"
                                        value={editingUnit.shortCode || ''}
                                        onChange={(e) => setEditingUnit({...editingUnit, shortCode: e.target.value.toUpperCase()})}
                                        className="input w-full text-center text-sm font-bold"
                                        maxLength={4}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setEditingUnit(null)} className="flex-1 py-3 btn btn-secondary">
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-1 py-3 btn btn-primary"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Office Modal */}
            {editingOffice && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="card w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-800">
                                {t('organization.offices.edit_title', 'Edit Office')}
                            </h2>
                            <button onClick={() => setEditingOffice(null)} className="text-slate-400 hover:text-slate-600 text-lg">×</button>
                        </div>
                        
                        <form onSubmit={handleUpdateOffice} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                                    {t('organization.offices.select_group', 'Parent Group')}
                                </label>
                                <select 
                                    value={editingOffice.groupId}
                                    onChange={(e) => setEditingOffice({...editingOffice, groupId: e.target.value})}
                                    className="input w-full text-sm cursor-pointer"
                                >
                                    {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </div>
                            
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                                        {t('organization.offices.name_label', 'Office Name')}
                                    </label>
                                    <input
                                        type="text"
                                        value={editingOffice.name}
                                        onChange={(e) => setEditingOffice({...editingOffice, name: e.target.value})}
                                        className="input w-full text-sm"
                                        required
                                    />
                                </div>
                                <div className="w-24">
                                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                                        {t('organization.offices.code', 'Code')}
                                    </label>
                                    <input
                                        type="text"
                                        value={editingOffice.shortCode || ''}
                                        onChange={(e) => setEditingOffice({...editingOffice, shortCode: e.target.value.toUpperCase()})}
                                        className="input w-full text-center text-sm font-bold"
                                        maxLength={4}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setEditingOffice(null)} className="flex-1 py-3 btn btn-secondary">
                                    {t('common.cancel', 'Cancel')}
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-1 py-3 btn btn-primary"
                                >
                                    {t('common.save', 'Save Changes')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrganizationManagement;
