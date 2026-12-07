import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import Header from '../components/layout/Header';
import { toast } from 'react-hot-toast';
const UserManagement = () => {
    const { t } = useTranslation();
    const [users, setUsers] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [groups, setGroups] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [units, setUnits] = useState<any[]>([]);
    const [offices, setOffices] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: '',
        role: 'UNIT_MEMBER',
        department: '',
        unit: '',
        groupId: '',
        departmentId: '',
        unitId: '',
        officeId: '',
        canViewAssets: false,
        canViewEmployees: false,
        canViewAssignments: false,
        canViewReports: false,
        canApproveAsDeptHead: false,
        canApproveAsOOSD: false,
        canApproveAsAssetManager: false,
        canManageUsers: false,
        canEditAssets: false,
        canEditEmployees: false,
        canEditAssignments: false,
        canViewArchive: false,
        canManageArchive: false,
        canEditArchive: false,
        canViewStore: false,
        canManageStore: false,
        canViewVehicles: false,
        canEditVehicles: false,
        canManageOrganization: false,
    });

    const fetchUsers = async () => {
        try {
            const [uRes, gRes, dRes, unRes, ofRes] = await Promise.all([
                api.get('/auth/users'),
                api.get('/org/groups'),
                api.get('/org/departments'),
                api.get('/org/units'),
                api.get('/org/offices')
            ]);
            setUsers(uRes.data);
            setGroups(gRes.data);
            setDepartments(dRes.data);
            setUnits(unRes.data);
            setOffices(ofRes.data);
        } catch (error) {
            console.error('Fetch data error:', error);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingUser) {
                await api.put(`/auth/users/${editingUser.id}`, formData);
                toast.success(t('users.update_success'));
            } else {
                await api.post('/auth/users', formData);
                toast.success(t('users.add_success'));
            }
            closeModal();
            fetchUsers();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save user');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm(t('users.delete_confirm'))) return;
        try {
            await api.delete(`/auth/users/${id}`);
            toast.success(t('users.delete_success'));
            fetchUsers();
        } catch (error) {
            toast.error(t('common.error_occurred'));
        }
    };

    const openEditModal = (user: any) => {
        setEditingUser(user);
        setFormData({
            fullName: user.fullName,
            email: user.email,
            password: '',
            role: user.role,
            department: user.department || '',
            unit: user.unit || '',
            groupId: user.groupId || '',
            departmentId: user.departmentId || '',
            unitId: user.unitId || '',
            officeId: user.officeId || '',
            canViewAssets: user.canViewAssets || false,
            canViewEmployees: user.canViewEmployees || false,
            canViewAssignments: user.canViewAssignments || false,
            canViewReports: user.canViewReports || false,
            canApproveAsDeptHead: user.canApproveAsDeptHead || false,
            canApproveAsOOSD: user.canApproveAsOOSD || false,
            canApproveAsAssetManager: user.canApproveAsAssetManager || false,
            canManageUsers: user.canManageUsers || false,
            canEditAssets: user.canEditAssets || false,
            canEditEmployees: user.canEditEmployees || false,
            canEditAssignments: user.canEditAssignments || false,
            canViewArchive: user.canViewArchive || false,
            canManageArchive: user.canManageArchive || false,
            canEditArchive: user.canEditArchive || false,
            canViewStore: user.canViewStore || false,
            canManageStore: user.canManageStore || false,
            canViewVehicles: user.canViewVehicles || false,
            canEditVehicles: user.canEditVehicles || false,
            canManageOrganization: user.canManageOrganization || false,
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setFormData({
            fullName: '',
            email: '',
            password: '',
            role: 'UNIT_MEMBER',
            department: '',
            unit: '',
            groupId: '',
            departmentId: '',
            unitId: '',
            officeId: '',
            canViewAssets: false,
            canViewEmployees: false,
            canViewAssignments: false,
            canViewReports: false,
            canApproveAsDeptHead: false,
            canApproveAsOOSD: false,
            canApproveAsAssetManager: false,
            canManageUsers: false,
            canEditAssets: false,
            canEditEmployees: false,
            canEditAssignments: false,
            canViewArchive: false,
            canManageArchive: false,
            canEditArchive: false,
            canViewStore: false,
            canManageStore: false,
            canViewVehicles: false,
            canEditVehicles: false,
            canManageOrganization: false,
        });
    };

    return (
        <div className="flex-1 overflow-auto bg-slate-50">
            <Header title={t('users.title')} />
            
            <main className="p-8 max-w-7xl mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">{t('users.subtitle')}</h2>
                        <p className="text-sm text-slate-500">{t('users.description')}</p>
                    </div>
                    <button onClick={() => setIsModalOpen(true)} className="btn btn-primary gap-2">
                        <Plus className="w-4 h-4" />
                        {t('users.add_user')}
                    </button>
                </div>

                <div className="card overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{t('users.table.user')}</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{t('users.table.role')}</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{t('users.table.group')}</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{t('users.table.dept_unit')}</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-slate-50 px-6">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                                                {user.fullName[0]}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900">{user.fullName}</p>
                                                <p className="text-sm text-slate-500">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                                            user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                                            user.role === 'ASSET_MANAGER' ? 'bg-blue-100 text-blue-700' :
                                            user.role === 'DEPT_HEAD' ? 'bg-amber-100 text-amber-700' :
                                            user.role === 'OOSD' ? 'bg-emerald-100 text-emerald-700' :
                                            user.role === 'HEAD_DIRECTOR' ? 'bg-purple-100 text-purple-700' :
                                            user.role === 'ARCHIVIST' ? 'bg-indigo-100 text-indigo-700' :
                                            'bg-slate-100 text-slate-700'
                                        }`}>
                                            {t(`users.roles.${user.role}`)}
                                        </span>
                                        <div className="flex gap-1 mt-1">
                                            {user.canViewAssets && <span className="w-2 h-2 rounded-full bg-blue-500" title={t('users.modal.can_view_assets')}></span>}
                                            {user.canApproveAsOOSD && <span className="w-2 h-2 rounded-full bg-emerald-500" title={t('users.modal.can_approve_oosd')}></span>}
                                            {user.canApproveAsAssetManager && <span className="w-2 h-2 rounded-full bg-amber-500" title={t('users.modal.can_approve_asset_mgr')}></span>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-slate-600">
                                        {groups.find(g => g.id === user.groupId)?.name || user.groupId || '-'}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-slate-600">
                                        {departments.find(d => d.id === user.departmentId)?.name || user.department || '-'} / {units.find(u => u.id === user.unitId)?.shortCode || user.unit || '-'}
                                        {user.officeId && <span className="block text-[10px] text-brand-600 font-bold uppercase mt-0.5">Office: {offices.find(o => o.id === user.officeId)?.name || user.officeId}</span>}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button onClick={() => openEditModal(user)} className="p-2 text-slate-400 hover:text-brand-600">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(user.id)} className="p-2 text-slate-400 hover:text-red-600">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </main>

            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="card w-full max-w-lg animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
                        {/* Fixed Header */}
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
                            <h3 className="text-lg font-bold text-slate-800">
                                {editingUser ? t('users.modal.edit_title') : t('users.modal.add_title')}
                            </h3>
                            <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
                        </div>

                        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
                            {/* Scrollable Body */}
                            <div className="p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
                                <div>
                                    <label className="label">{t('users.modal.full_name')}</label>
                                    <input required className="input" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-1 gap-4">
                                    <div>
                                        <label className="label">{t('users.modal.email')}</label>
                                        <input 
                                            type="email" 
                                            required 
                                            className="input" 
                                            value={formData.email} 
                                            onChange={e => {
                                                const email = e.target.value;
                                                const isHead = email.toLowerCase().includes('head');
                                                setFormData({ 
                                                    ...formData, 
                                                    email,
                                                    ...(isHead && formData.role === 'UNIT_MEMBER' ? { role: 'HEAD_DIRECTOR' } : {})
                                                });
                                            }} 
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="label">{t('users.modal.password')} {editingUser && t('users.modal.password_hint')}</label>
                                    <input type="password" required={!editingUser} className="input" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
                                </div>
                                <div>
                                    <label className="label">{t('users.modal.role')}</label>
                                    <select required className="input" value={formData.role} onChange={e => {
                                        const newRole = e.target.value;
                                        const needsOrg = newRole === 'UNIT_MEMBER' || newRole === 'DEPT_HEAD';
                                        setFormData({ 
                                            ...formData, 
                                            role: newRole,
                                            ...(needsOrg ? {} : { groupId: '', departmentId: '', unitId: '', department: '', unit: '' })
                                        });
                                    }}>
                                        <option value="UNIT_MEMBER">{t('users.roles.UNIT_MEMBER')}</option>
                                        <option value="DEPT_HEAD">{t('users.roles.DEPT_HEAD')}</option>
                                        <option value="ASSET_MANAGER">{t('users.roles.ASSET_MANAGER')}</option>
                                        <option value="HEAD_DIRECTOR">{t('users.roles.HEAD_DIRECTOR')}</option>
                                        <option value="OOSD">{t('users.roles.OOSD')}</option>
                                        <option value="ARCHIVIST">{t('users.roles.ARCHIVIST')}</option>
                                        <option value="ADMIN">{t('users.roles.ADMIN')}</option>
                                    </select>
                                </div>
                                {(formData.role === 'UNIT_MEMBER' || formData.role === 'DEPT_HEAD') && (
                                    <div className="space-y-4 border-t border-slate-100 pt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                        <div>
                                            <label className="label">{t('users.modal.group')}</label>
                                            <select 
                                                className="input" 
                                                value={formData.groupId} 
                                                onChange={e => setFormData({ ...formData, groupId: e.target.value, departmentId: '', unitId: '' })}
                                            >
                                                <option value="">{t('users.modal.select_group')}</option>
                                                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="label">Office</label>
                                            <select 
                                                className="input" 
                                                value={formData.officeId} 
                                                disabled={!formData.groupId}
                                                onChange={e => setFormData({ ...formData, officeId: e.target.value })}
                                            >
                                                <option value="">Select Office</option>
                                                {offices.filter(o => o.groupId === formData.groupId).map(o => (
                                                    <option key={o.id} value={o.id}>{o.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="label">{t('users.modal.department')}</label>
                                                <select 
                                                    className="input" 
                                                    value={formData.departmentId} 
                                                    disabled={!formData.groupId}
                                                    onChange={e => {
                                                        const dept = departments.find(d => d.id === e.target.value);
                                                        setFormData({ ...formData, departmentId: e.target.value, department: dept?.name || '', unitId: '' });
                                                    }}
                                                >
                                                    <option value="">{t('users.modal.select_dept')}</option>
                                                    {departments.filter(d => d.groupId === formData.groupId).map(d => (
                                                        <option key={d.id} value={d.id}>{d.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="label">{t('users.modal.unit')}</label>
                                                <select 
                                                    className="input" 
                                                    value={formData.unitId} 
                                                    disabled={!formData.departmentId}
                                                    onChange={e => {
                                                        const unitObj = units.find(u => u.id === e.target.value);
                                                        setFormData({ ...formData, unitId: e.target.value, unit: unitObj?.name || '' });
                                                    }}
                                                >
                                                    <option value="">{t('users.modal.select_unit')}</option>
                                                    {units.filter(u => u.departmentId === formData.departmentId).map(u => (
                                                        <option key={u.id} value={u.id}>{u.shortCode || u.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="border-t border-slate-100 pt-4">
                                    <h4 className="text-sm font-bold text-slate-700 mb-3">{t('users.modal.permissions_title')}</h4>
                                    <div className="grid grid-cols-2 gap-3">
                                        {[
                                            { id: 'canViewAssets', label: 'can_view_assets' },
                                            { id: 'canViewEmployees', label: 'can_view_employees' },
                                            { id: 'canViewAssignments', label: 'can_view_assignments' },
                                            { id: 'canViewReports', label: 'can_view_reports' },
                                            { id: 'canApproveAsDeptHead', label: 'can_approve_dept' },
                                            { id: 'canApproveAsOOSD', label: 'can_approve_oosd' },
                                            { id: 'canApproveAsAssetManager', label: 'can_approve_asset_mgr' },
                                            { id: 'canManageUsers', label: 'can_manage_users' },
                                            { id: 'canEditAssets', label: 'can_edit_assets' },
                                            { id: 'canEditEmployees', label: 'can_edit_employees' },
                                            { id: 'canEditAssignments', label: 'can_edit_assignments' },
                                            { id: 'canViewArchive', label: 'can_view_archive' },
                                            { id: 'canManageArchive', label: 'can_manage_archive' },
                                            { id: 'canEditArchive', label: 'can_edit_archive' },
                                            { id: 'canViewStore', label: 'can_view_store' },
                                            { id: 'canManageStore', label: 'can_manage_store' },
                                            { id: 'canViewVehicles', label: 'can_view_vehicles' },
                                            { id: 'canEditVehicles', label: 'can_edit_vehicles' },
                                            { id: 'canManageOrganization', label: 'can_manage_organization' },
                                        ].map((perm) => (
                                            <label key={perm.id} className="flex items-center gap-2 cursor-pointer group">
                                                <input 
                                                    type="checkbox" 
                                                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                                    checked={(formData as any)[perm.id]}
                                                    onChange={e => setFormData({ ...formData, [perm.id]: e.target.checked })}
                                                />
                                                <span className="text-xs text-slate-600 group-hover:text-slate-900 transition-colors">
                                                    {t(`users.modal.${perm.label}`)}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Sticky Fixed Footer */}
                            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 flex-shrink-0 bg-slate-50/30">
                                <button type="button" onClick={closeModal} className="btn btn-secondary px-6">{t('users.modal.cancel')}</button>
                                <button type="submit" className="btn btn-primary px-8">{t('users.modal.save')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
