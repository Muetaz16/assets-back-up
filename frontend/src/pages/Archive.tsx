import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Archive, Download, Trash2, 
  RefreshCcw, FileUp, Copy, Check
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

interface ArchivedDocument {
  id: string;
  documentCode: string;
  title: string;
  status: 'Active' | 'Obsolete' | 'Archived';
  revisionNumber: number;
  fileName: string | null;
  fileUrl: string | null;
  createdBy: string;
  createdAt: string;
  group?: { name: string, shortCode?: string };
  Office?: { name: string, shortCode?: string };
  department?: { name: string, shortCode?: string };
  unit?: { name: string, shortCode?: string };
  documentType: { name: string, shortCode?: string };
}

const ArchivePage = () => {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const isRtl = i18n.language === 'ar';
  
  const [documents, setDocuments] = useState<ArchivedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<ArchivedDocument | null>(null);

  // Filter States
  const [docTypes, setDocTypes] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedOffice, setSelectedOffice] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('');
  
  const [filterData, setFilterData] = useState<{
    groups: any[],
    offices: any[],
    departments: any[],
    units: any[]
  }>({ groups: [], offices: [], departments: [], units: [] });

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/documents', {
        params: { 
          search, 
          documentTypeId: selectedType,
          groupId: selectedGroup,
          officeId: selectedOffice,
          departmentId: selectedDept,
          unitId: selectedUnit
        }
      });
      setDocuments(res.data.data);
    } catch (err) {
      toast.error('Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [search, selectedType, selectedGroup, selectedOffice, selectedDept, selectedUnit]);

  useEffect(() => {
    // Initial fetch for filter data
    api.get('/documents/types').then(res => setDocTypes(res.data));
    api.get('/org/groups').then(res => setFilterData(prev => ({...prev, groups: res.data})));
    api.get('/org/offices').then(res => setFilterData(prev => ({...prev, offices: res.data})));
  }, []);

  // Hierarchical Filter Loading
  useEffect(() => {
    if (selectedGroup) {
      api.get('/org/offices', { params: { groupId: selectedGroup } }).then(res => setFilterData(prev => ({...prev, offices: res.data})));
      api.get('/org/departments', { params: { groupId: selectedGroup } }).then(res => setFilterData(prev => ({...prev, departments: res.data})));
    } else {
      api.get('/org/offices').then(res => setFilterData(prev => ({...prev, offices: res.data})));
      api.get('/org/departments').then(res => setFilterData(prev => ({...prev, departments: res.data})));
    }
    setSelectedOffice('');
    setSelectedDept('');
    setSelectedUnit('');
  }, [selectedGroup]);

  useEffect(() => {
    if (selectedDept) {
      api.get('/org/units', { params: { departmentId: selectedDept } }).then(res => setFilterData(prev => ({...prev, units: res.data})));
    } else {
      setFilterData(prev => ({...prev, units: []}));
    }
    setSelectedUnit('');
  }, [selectedDept]);

  const handleDownload = (fileUrl: string) => {
    window.open(`${api.defaults.baseURL}${fileUrl}`, '_blank');
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for non-secure contexts (HTTP/IP access)
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedId(id);
      toast.success('Code copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      toast.error('Failed to copy code');
    }
  };

  const handleCreateRevision = async (id: string) => {
    try {
      await api.post(`/documents/${id}/revision`);
      toast.success('New revision created');
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Revision failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await api.delete(`/documents/${id}`);
      toast.success('Document deleted');
      fetchDocuments();
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="flex-1 p-8 overflow-auto bg-slate-50 animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Archive className="text-indigo-600" size={32} />
            {isRtl ? 'أرشيف الوثائق' : 'Document Archive'}
          </h1>
          <p className="text-slate-500 mt-1">
            {isRtl ? 'إدارة الوثائق والأكواد التعريفية' : 'Manage document identification codes and archives'}
          </p>
        </div>

        {(user?.role === 'ADMIN' || user?.canManageArchive) && (
          <button 
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl transition-all shadow-lg shadow-indigo-200"
          >
            <Plus size={20} />
            {isRtl ? 'توليد كود جديد' : 'Generate New Code'}
          </button>
        )}
      </div>

      {/* Filters & Search */}
      <div className="my-filter-card p-6 rounded-3xl shadow-sm mb-6 space-y-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={isRtl ? 'البحث عن وثيقة...' : 'Search documents...'}
              className="input pl-10 w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select 
            className="input min-w-[180px] py-3 cursor-pointer"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="">{isRtl ? 'كل الأنواع' : 'All Types'}</option>
            {docTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter ml-1">{isRtl ? 'المجموعة' : 'Group'}</span>
            <select 
              className="input py-2 text-sm cursor-pointer"
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
            >
              <option value="">{isRtl ? 'كل الشركات' : 'All Companies'}</option>
              {filterData.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter ml-1">{isRtl ? 'المكتب' : 'Office'}</span>
            <select 
              className="input py-2 text-sm cursor-pointer"
              value={selectedOffice}
              onChange={(e) => setSelectedOffice(e.target.value)}
            >
              <option value="">{isRtl ? 'الكل' : 'All Offices'}</option>
              {filterData.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter ml-1">{isRtl ? 'القسم' : 'Department'}</span>
            <select 
              className="input py-2 text-sm cursor-pointer"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
            >
              <option value="">{isRtl ? 'الكل' : 'All Departments'}</option>
              {filterData.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter ml-1">{isRtl ? 'الوحدة' : 'Unit'}</span>
            <select 
              className="input py-2 text-sm cursor-pointer disabled:opacity-50"
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              disabled={!selectedDept}
            >
              <option value="">{isRtl ? 'الكل' : 'All Units'}</option>
              {filterData.units.map(u => <option key={u.id} value={u.id}>{u.shortCode || u.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Document Table */}
      <div className="card overflow-hidden shadow-xl mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'كود الوثيقة' : 'Doc Code'}</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'العنوان' : 'Title'}</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'الوحدة' : 'Unit'}</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'الإصدار' : 'Rev'}</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{isRtl ? 'بواسطة' : 'By'}</th>
                <th className="px-6 py-4 text-right">{isRtl ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic">Loading...</td></tr>
              ) : documents.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic">No documents found</td></tr>
              ) : documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                       <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                         {doc.documentCode}
                       </span>
                       <button 
                         onClick={() => handleCopy(doc.documentCode, doc.id)}
                         className="p-1 hover:bg-slate-100 rounded transition-colors text-slate-400 hover:text-indigo-600"
                         title="Copy Code"
                       >
                         {copiedId === doc.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                       </button>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">{doc.title}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <FileUp size={12} /> {doc.fileName || 'No file attached'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {doc.unit?.shortCode || doc.department?.shortCode || doc.Office?.shortCode || doc.group?.shortCode || 'Central'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                      doc.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                      doc.status === 'Obsolete' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-500">R{doc.revisionNumber.toString().padStart(2, '0')}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{doc.createdBy}</td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      {doc.fileUrl && (
                        <button 
                          onClick={() => handleDownload(doc.fileUrl!)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Download"
                        >
                          <Download size={18} />
                        </button>
                      )}
                      {(user?.role === 'ADMIN' || user?.canEditArchive) && (
                        <>
                          <button 
                            onClick={() => { setSelectedDoc(doc); setShowUploadModal(true); }}
                            className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                            title="Upload/Replace File"
                          >
                            <FileUp size={18} />
                          </button>
                          {doc.status === 'Active' && (
                            <button 
                              onClick={() => handleCreateRevision(doc.id)}
                              className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                              title="New Revision"
                            >
                              <RefreshCcw size={18} />
                            </button>
                          )}
                          <button 
                            onClick={() => handleDelete(doc.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && <CreateDocModal onClose={() => setShowCreateModal(false)} onCreated={() => { fetchDocuments(); setShowCreateModal(false); }} />}
      {showUploadModal && selectedDoc && <UploadDocModal doc={selectedDoc} onClose={() => setShowUploadModal(false)} onUploaded={() => { fetchDocuments(); setShowUploadModal(false); }} />}
    </div>
  );
};

// Sub-components (Modals)
const CreateDocModal = ({ onClose, onCreated }: any) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const [loading, setLoading] = useState(false);
  const [types, setTypes] = useState<any[]>([]);
  const [orgData, setOrgData] = useState<{groups:any[], offices:any[], departments:any[], units:any[]}>({groups:[], offices:[], departments:[], units:[]});
  
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    createdBy: user?.fullName || '',
    groupId: '',
    officeId: '',
    departmentId: '',
    unitId: '',
    documentTypeId: ''
  });

  useEffect(() => {
    api.get('/documents/types').then(res => setTypes(res.data));
    api.get('/org/groups').then(res => setOrgData(prev => ({...prev, groups: res.data})));
    api.get('/org/offices').then(res => setOrgData(prev => ({...prev, offices: res.data})));
  }, []);

  useEffect(() => {
    if (formData.groupId) {
      api.get(`/org/offices`, { params: { groupId: formData.groupId } }).then(res => setOrgData(prev => ({...prev, offices: res.data})));
      api.get(`/org/departments`, { params: { groupId: formData.groupId } }).then(res => setOrgData(prev => ({...prev, departments: res.data})));
    } else {
      api.get('/org/offices').then(res => setOrgData(prev => ({...prev, offices: res.data})));
      api.get('/org/departments').then(res => setOrgData(prev => ({...prev, departments: res.data})));
    }
  }, [formData.groupId]);

  useEffect(() => {
    if (formData.departmentId) {
      api.get(`/org/units`, { params: { departmentId: formData.departmentId } }).then(res => setOrgData(prev => ({...prev, units: res.data})));
    } else {
      setOrgData(prev => ({...prev, units: []}));
    }
  }, [formData.departmentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.documentTypeId) return toast.error('Required fields missing');
    try {
      setLoading(true);
      await api.post('/documents', formData);
      toast.success('Code generated successfully');
      onCreated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error creating document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-white/20">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('common.generate_code')}</h2>
            <p className="text-slate-500 text-sm font-medium mt-0.5">{isRtl ? 'أدخل التفاصيل لتوليد الكود التعريفي' : 'Enter details to generate the unique identifier'}</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm border border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-all text-2xl font-light">×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.doc_title')}</label>
            <input 
              required
              className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-slate-50/30 font-medium placeholder:text-slate-300"
              placeholder={t('common.doc_title_placeholder')}
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.author')}</label>
              <input 
                className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-white font-medium placeholder:text-slate-300"
                placeholder={t('common.author_placeholder')}
                value={formData.createdBy}
                onChange={(e) => setFormData({...formData, createdBy: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.doc_type')}</label>
              <select 
                required 
                className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-white font-medium cursor-pointer" 
                value={formData.documentTypeId} 
                onChange={(e) => setFormData({...formData, documentTypeId: e.target.value})}
              >
                <option value="">{t('common.select_type')}</option>
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>


          <div className="grid grid-cols-1 gap-6 pt-2">
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.office')} {t('common.optional')}</label>
              <select 
                className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-white font-medium appearance-none cursor-pointer"
                value={formData.officeId} 
                onChange={(e) => setFormData({...formData, officeId: e.target.value})}
              >
                <option value="">{isRtl ? 'لا يوجد' : 'None'}</option>
                {orgData.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
          </div>


          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.department')} {t('common.optional')}</label>
              <select 
                className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-white font-medium cursor-pointer" 
                value={formData.departmentId} 
                onChange={(e) => setFormData({...formData, departmentId: e.target.value, unitId: ''})}
              >
                <option value="">{isRtl ? 'اختر الإدارة' : 'Select Dept'}</option>
                {orgData.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('common.unit')} {t('common.optional')}</label>
            <select 
              className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-white font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer" 
              value={formData.unitId} 
              onChange={(e) => setFormData({...formData, unitId: e.target.value})} 
              disabled={!formData.departmentId}
            >
              <option value="">{isRtl ? 'لا يوجد' : 'None'}</option>
              {orgData.units.map(u => <option key={u.id} value={u.id}>{u.shortCode || u.name}</option>)}
            </select>
          </div>

          <div className="bg-indigo-50/50 rounded-2xl p-6 border border-indigo-100/50 mt-4">
            <p className="text-[12px] text-indigo-600 font-bold uppercase tracking-widest text-center mb-3">
              {isRtl ? 'معاينة الكود' : 'Live Code Preview'}
            </p>
            <div className="flex flex-col items-center gap-2">
              <p className="text-2xl font-mono font-black text-slate-800 tracking-tighter">
                {(() => {
                  const segments = ['IPH'];
                  
                  const g = orgData.groups.find(x => x.id === formData.groupId);
                  if (g?.shortCode) segments.push(g.shortCode);

                  const o = orgData.offices.find(x => x.id === formData.officeId);
                  if (o?.shortCode) segments.push(o.shortCode);

                  const d = orgData.departments.find(x => x.id === formData.departmentId);
                  if (d?.shortCode) segments.push(d.shortCode);

                  const u = orgData.units.find(x => x.id === formData.unitId);
                  if (u) segments.push(u.shortCode || 'UNIT');

                  const t = types.find(x => x.id === formData.documentTypeId);
                  segments.push(t?.shortCode || 'TYPE');

                  segments.push('###');
                  segments.push('R##');

                  return segments.join('-');
                })()}
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                {isRtl ? '* الرقم التسلسلي والإصدار يتم توليدهما تلقائياً' : '* Serial number and revision are generated automatically'}
              </p>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-3xl transition-all shadow-xl shadow-indigo-200/50 disabled:opacity-50 text-lg flex items-center justify-center gap-3 active:scale-95 duration-200 mt-4"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isRtl ? 'جاري المعالجة...' : 'Processing...'}
              </>
            ) : (
              <>
                <Plus size={24} />
                {isRtl ? 'توليد الكود' : 'Generate Code'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

const UploadDocModal = ({ doc, onClose, onUploaded }: any) => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file) return toast.error('No file selected');
    const formData = new FormData();
    formData.append('file', file);
    try {
      setLoading(true);
      await api.post(`/documents/${doc.id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('File uploaded successfully');
      onUploaded();
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 animate-in zoom-in-95 duration-200">
        <h2 className="text-xl font-bold mb-2 text-slate-800">{isRtl ? 'رفع ملف' : 'Upload File'}</h2>
        <p className="text-slate-500 mb-6 text-sm">
          {isRtl ? 'رفع الملف الخاص بالكود: ' : 'Uploading file for code: '} 
          <span className="font-mono font-bold text-indigo-600">{doc.documentCode}</span>
        </p>
        
        <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center bg-slate-50 relative group hover:border-indigo-400 transition-colors">
          <input 
            type="file" 
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <FileUp size={48} className="mx-auto text-slate-300 group-hover:text-indigo-400 transition-colors mb-3" />
          <p className="text-slate-600 font-medium">{file ? file.name : (isRtl ? 'اختر ملفاً أو اسحبه هنا' : 'Select a file or drag here')}</p>
          <p className="text-xs text-slate-400 mt-2">PDF, Word, Excel or Images</p>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all font-medium">
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
          <button 
            onClick={handleUpload} 
            disabled={!file || loading}
            className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all font-bold disabled:opacity-50"
          >
            {loading ? 'Uploading...' : (isRtl ? 'رفع الآن' : 'Upload Now')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ArchivePage;
