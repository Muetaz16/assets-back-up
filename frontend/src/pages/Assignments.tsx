import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import {
  ClipboardList,
  Search,
  Plus,
  User,
  Monitor,
  Calendar,
  Undo2,
  Edit2,
  Trash2,
  X,
  Download,
} from "lucide-react";
import Header from "../components/layout/Header";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import { useSearch } from "../context/SearchContext";
import { useDebounce } from "../hooks/useDebounce";
import SearchableSelect from "../components/common/SearchableSelect";
import { useAuth } from "../context/AuthContext";

const Assignments = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { searchQuery, setSearchQuery } = useSearch();
  const debouncedSearch = useDebounce(searchQuery, 400);
  const { t, i18n } = useTranslation();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(
    location.state?.openAddModal || false,
  );
  const [editingAssignment, setEditingAssignment] = useState<any>(null);
  const [offices, setOffices] = useState<any[]>([]);
  const [allDepartments, setAllDepartments] = useState<any[]>([]);
  const [allUnits, setAllUnits] = useState<any[]>([]);
  const [assignmentType, setAssignmentType] = useState<
    "EMPLOYEE" | "DEPARTMENT"
  >("EMPLOYEE");
  const [filterValue, setFilterValue] = useState("ALL");

  const [formData, setFormData] = useState({
    assetId: "",
    employeeId: "",
    assignmentType: "EMPLOYEE" as "EMPLOYEE" | "DEPARTMENT",
    conditionNotes: "",
    accountable: "",
    responsible: "",
    groupId: "",
    officeId: "",
    departmentId: "",
    unitId: "",
    department: "",
    unit: "",
    subLocation: "",
    requestNo: "",
    assignedDate: format(new Date(), "yyyy-MM-dd"),
  });

  useEffect(() => {
    fetchData();

    // Clean up state so we don't reopen on refresh
    if (location.state?.openAddModal) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [debouncedSearch, filterValue]);

  const fetchData = async () => {
    try {
      const params: any = {};
      if (debouncedSearch) params.search = debouncedSearch;
      
      if (filterValue.startsWith("EMP:")) {
        params.employeeId = filterValue.split(":")[1];
      } else if (filterValue.startsWith("DEPT:")) {
        params.departmentId = filterValue.split(":")[1];
      } else if (filterValue.startsWith("OFFICE:")) {
        params.officeId = filterValue.split(":")[1];
      }
      
      if (!debouncedSearch && filterValue === "ALL") {
        params.take = 10;
      }

      const [
        assignmentsRes,
        employeesRes,
        assetsRes,
        companiesRes,
        officesRes,
        deptsRes,
        unitsRes,
      ] = await Promise.all([
        api.get("/assignments", { params }),
        api.get("/employees", { params: { take: 999 } }),
        api.get("/assets", { params: { status: "IN_STOCK", take: 999 } }),
        api.get("/org/groups"),
        api.get("/org/offices"),
        api.get("/org/departments"),
        api.get("/org/units"),
      ]);
      setAssignments(assignmentsRes.data.assignments);
      setEmployees(employeesRes.data.employees);
      setAssets(assetsRes.data.assets);
      setGroups(companiesRes.data);
      setOffices(officesRes.data);
      setAllDepartments(deptsRes.data);
      setAllUnits(unitsRes.data);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAssignment) {
        await api.put(`/assignments/${editingAssignment.id}`, formData);
        toast.success(t("assignments.update_success"));
      } else {
        await api.post("/assignments/assign", formData);
        toast.success(t("assignments.add_success"));
      }
      closeModal();
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save assignment");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("assignments.confirm.delete"))) return;
    try {
      await api.delete(`/assignments/${id}`);
      toast.success(t("assignments.delete_success"));
      fetchData();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to delete assignment",
      );
    }
  };

  const openEditModal = (item: any) => {
    setEditingAssignment(item);
    const type = item.employeeId ? "EMPLOYEE" : "DEPARTMENT";
    setAssignmentType(type);
    setFormData({
      assetId: item.assetId,
      employeeId: item.employeeId || "",
      assignmentType: type,
      conditionNotes: item.conditionNotes || "",
      accountable: item.accountable || "",
      responsible: item.responsible || "",
      groupId: item.groupId || "",
      officeId: item.officeId || "",
      departmentId: item.departmentId || "",
      unitId: item.unitId || "",
      department: item.department || "",
      unit: item.unit || "",
      subLocation: item.subLocation || "",
      requestNo: item.requestNo || "",
      assignedDate: format(new Date(item.assignedDate), "yyyy-MM-dd"),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAssignment(null);
    setAssignmentType("EMPLOYEE");
    setFormData({
      assetId: "",
      employeeId: "",
      assignmentType: "EMPLOYEE",
      conditionNotes: "",
      accountable: "",
      responsible: "",
      groupId: "",
      officeId: "",
      departmentId: "",
      unitId: "",
      department: "",
      unit: "",
      subLocation: "",
      requestNo: "",
      assignedDate: format(new Date(), "yyyy-MM-dd"),
    });
  };

  const handleReturn = async (id: string) => {
    if (!window.confirm(t("assignments.confirm.return"))) return;
    try {
      await api.post(`/assignments/return/${id}`);
      toast.success(t("assignments.return_success"));
      fetchData();
    } catch (error) {
      toast.error("Failed to return asset");
    }
  };

  const handleExport = async () => {
    try {
      const params: any = {
        search: debouncedSearch,
        lang: i18n.language,
      };

      if (filterValue.startsWith("EMP:")) {
        params.employeeId = filterValue.split(":")[1];
      } else if (filterValue.startsWith("DEPT:")) {
        params.departmentId = filterValue.split(":")[1];
      } else if (filterValue.startsWith("OFFICE:")) {
        params.officeId = filterValue.split(":")[1];
      }

      const response = await api.get("/reports/export", {
        params,
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Assignments-${new Date().toISOString().split("T")[0]}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(t("reports.export_success") || "Exported successfully");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export assignments");
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-slate-50">
      <Header title={t("assignments.title")} />

      <main className="p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 bg-white p-2 border border-slate-200 rounded-xl flex-1 max-w-lg">
            <div className="flex items-center gap-2 pl-2 w-full">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t("assignments.search_placeholder")}
                className="bg-transparent border-none focus:ring-0 text-sm flex-1 font-medium placeholder:text-slate-400 outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Consolidated Filter */}
            <div className="relative min-w-[280px]">
              <select
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-500/20 transition-all appearance-none cursor-pointer pr-10 shadow-sm hover:border-slate-300"
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
              >
                <option value="ALL">{t("assignments.filter.all")}</option>
                
                <optgroup label={t("assignments.filter.employees_group")}>
                  <option value="EMP:all_employees">{t("assignments.filter.all_employees")}</option>
                </optgroup>

                <optgroup label={t("assignments.filter.departments_group")}>
                  <option value="DEPT:all_departments">{t("assignments.filter.all_departments")}</option>
                  {allDepartments.map((dept) => (
                    <option key={dept.id} value={`DEPT:${dept.id}`}>
                      {dept.name}
                    </option>
                  ))}
                  {offices.map((off) => (
                    <option key={off.id} value={`OFFICE:${off.id}`}>
                      {off.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
            </div>

            {filterValue !== "ALL" && (
              <button
                onClick={() => {
                  setFilterValue("ALL");
                }}
                className="p-2 text-slate-400 hover:text-brand-600 transition-colors bg-white border border-slate-200 rounded-xl shadow-sm"
                title="Reset Filter"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="btn bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
              title="Export to Excel"
            >
              <Download className="w-4 h-4" />
              {t("common.export") || "Export"}
            </button>
            {(user?.role === "ADMIN" || user?.canEditAssignments) && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="btn btn-primary gap-2"
              >
                <Plus className="w-4 h-4" />
                {t("assignments.add_assignment")}
              </button>
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">{t("assignments.table.employee")}</th>
                <th className="px-6 py-4">{t("assignments.table.asset")}</th>
                <th className="px-6 py-4">{t("assignments.table.status")}</th>
                <th className="px-6 py-4">{t("assignments.table.date")}</th>
                <th className="px-6 py-4 text-right">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center">
                        {item.employee ? (
                          <User className="w-4 h-4 text-brand-600" />
                        ) : (
                          <Monitor className="w-4 h-4 text-orange-600" />
                        )}
                      </div>
                      <div>
                        {item.employee ? (
                          <>
                            <p className="font-semibold text-slate-900">
                              {item.employee.fullName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.employee.department}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-semibold text-slate-900">
                              {item.Department?.name ||
                                item.department ||
                                item.Office?.name ||
                                item.Group?.name ||
                                "N/A"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.Unit?.name || item.unit || (item.Department ? item.Office?.name : item.Group?.name) || "Direct Assignment"}
                            </p>
                            {item.subLocation && (
                              <p className="text-[10px] text-brand-600 font-bold bg-brand-50 px-1.5 py-0.5 rounded mt-1 w-fit">
                                {item.subLocation}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                        <Monitor className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.asset.assetCode}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.asset.brand} {item.asset.model}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-brand-100 text-brand-700">
                      {t("assignments.status.active")}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Calendar className="w-3.3 h-3.3" />
                      {format(new Date(item.assignedDate), "MMM dd, yyyy")}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right flex justify-end gap-2">
                    {(user?.role === "ADMIN" || user?.canEditAssignments) && (
                      <>
                        <button
                          onClick={() => handleReturn(item.id)}
                          className="p-2 hover:bg-white hover:shadow-sm rounded-lg transition-all text-slate-400 hover:text-orange-600"
                          title="Mark as Returned"
                        >
                          <Undo2 className="w-4 h-4" />
                        </button>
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
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {assignments.length === 0 && !loading && (
            <div className="p-20 text-center">
              <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-500 font-medium">
                {t("assignments.no_assignments")}
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            {/* Sticky Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
              <h3 className="text-lg font-bold text-slate-800">
                {editingAssignment
                  ? t("assignments.modal.edit_title")
                  : t("assignments.modal.add_title")}
              </h3>
              <button
                onClick={closeModal}
                className="text-slate-400 hover:text-slate-600 font-bold text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              {/* Scrollable body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar">
                {/* Assignment Type Toggle */}
                <div className="flex p-1 bg-slate-100 rounded-xl w-full max-w-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentType("EMPLOYEE");
                      setFormData((prev) => ({
                        ...prev,
                        assignmentType: "EMPLOYEE",
                        departmentId: "",
                        unitId: "",
                        officeId: "",
                      }));
                    }}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-all ${assignmentType === "EMPLOYEE" ? "bg-white shadow-sm text-brand-600" : "text-slate-500 hover:text-slate-700"}`}
                  >
                    {t("assignments.modal.assign_to_employee")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentType("DEPARTMENT");
                      setFormData((prev) => ({
                        ...prev,
                        assignmentType: "DEPARTMENT",
                        employeeId: "",
                      }));
                    }}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-all ${assignmentType === "DEPARTMENT" ? "bg-white shadow-sm text-brand-600" : "text-slate-500 hover:text-slate-700"}`}
                  >
                    {t("assignments.modal.assign_to_department")}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {assignmentType === "EMPLOYEE" ? (
                    <div className="col-span-2">
                      <SearchableSelect
                        label={t("assignments.modal.employee_select")}
                        placeholder={t("assignments.modal.employee_placeholder")}
                        options={employees.map((e) => ({
                          id: e.id,
                          label: e.fullName,
                          subLabel: `${e.employeeCode} • ${e.department}`,
                        }))}
                        value={formData.employeeId}
                        onChange={(val: string) =>
                          setFormData({ ...formData, employeeId: val })
                        }
                        required
                      />
                    </div>
                  ) : (
                    <>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          {t("assignments.modal.group_company")}
                        </label>
                        <select
                          className="input"
                          value={formData.groupId}
                          onChange={(e) => {
                            setFormData({
                              ...formData,
                              groupId: e.target.value,
                            });
                          }}
                          required
                        >
                          <option value="">{t("assignments.modal.select_group")}</option>
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          {t("common.office")}
                        </label>
                        <select
                          className="input"
                          value={formData.officeId}
                          onChange={(e) =>
                            setFormData({ ...formData, officeId: e.target.value })
                          }
                        >
                          <option value="">{t("assignments.modal.select_office")}</option>
                          {offices
                            .filter((o) => o.groupId === formData.groupId)
                            .map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          {t("common.department")}
                        </label>
                        <select
                          className="input"
                          value={formData.departmentId}
                          onChange={(e) => {
                            const selected = allDepartments.find(
                              (d) => d.id === e.target.value,
                            );
                            setFormData({
                              ...formData,
                              departmentId: e.target.value,
                              department: selected?.name || "",
                            });
                          }}
                        >
                          <option value="">{t("assignments.modal.select_dept")}</option>
                          {allDepartments
                            .filter((d) => d.groupId === formData.groupId)
                            .map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          {t("assignments.modal.sub_location")}
                        </label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. Desk 05, Server Room, etc."
                          value={formData.subLocation}
                          onChange={(e) =>
                            setFormData({ ...formData, subLocation: e.target.value })
                          }
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                          {t("assignments.modal.unit_division")}
                        </label>
                        <select
                          className="input"
                          value={formData.unitId}
                          onChange={(e) => {
                            const selected = allUnits.find(
                              (u) => u.id === e.target.value,
                            );
                            setFormData({
                              ...formData,
                              unitId: e.target.value,
                              unit: selected?.name || "",
                            });
                          }}
                        >
                          <option value="">{t("assignments.modal.select_unit")}</option>
                          {allUnits
                            .filter(
                              (u) => u.departmentId === formData.departmentId,
                            )
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    </>
                  )}

                  <div className="col-span-2">
                    <SearchableSelect
                      label={t("assignments.modal.asset_select")}
                      placeholder={t("assignments.modal.asset_placeholder")}
                      options={
                        editingAssignment
                          ? [
                              {
                                id: editingAssignment.asset.id,
                                label: editingAssignment.asset.assetCode,
                                subLabel: `${editingAssignment.asset.brand} ${editingAssignment.asset.model} • SN: ${editingAssignment.asset.serialNumber} • ${editingAssignment.asset.category?.name}`,
                              },
                            ]
                          : assets.map((a) => ({
                              id: a.id,
                              label: a.assetCode,
                              subLabel: `${a.brand} ${a.model} • SN: ${a.serialNumber} • ${a.category?.name}`,
                            }))
                      }
                      value={formData.assetId}
                      onChange={(val: string) =>
                        setFormData({ ...formData, assetId: val })
                      }
                      disabled={!!editingAssignment}
                      required
                    />

                    {editingAssignment && (
                      <p className="text-[10px] text-slate-400 mt-1 italic">
                        {t("assignments.modal.asset_immutable")}
                      </p>
                    )}
                  </div>

                  {/* Accountable & Responsible */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      {t("assignments.modal.accountable")}{" "}
                      <span className="text-slate-300 font-normal normal-case">
                        {t("common.optional")}
                      </span>
                    </label>
                    <input
                      className="input"
                      placeholder={t("assignments.modal.accountable")}
                      value={formData.accountable}
                      onChange={(e) =>
                        setFormData({ ...formData, accountable: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      {t("assignments.modal.responsible")}{" "}
                      <span className="text-slate-300 font-normal normal-case">
                        {t("common.optional")}
                      </span>
                    </label>
                    <input
                      className="input"
                      placeholder={t("assignments.modal.responsible")}
                      value={formData.responsible}
                      onChange={(e) =>
                        setFormData({ ...formData, responsible: e.target.value })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      {t("assignments.modal.request_no")}{" "}
                      <span className="text-slate-300 font-normal normal-case">
                        {t("common.optional")}
                      </span>
                    </label>
                    <input
                      className="input font-mono"
                      placeholder={t("assignments.modal.request_placeholder")}
                      value={formData.requestNo}
                      onChange={(e) =>
                        setFormData({ ...formData, requestNo: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      {t("assignments.table.date")}
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={formData.assignedDate}
                      onChange={(e) =>
                        setFormData({ ...formData, assignedDate: e.target.value })
                      }
                      required
                    />
                  </div>

                  {/* Condition Notes */}
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      {t("assignments.modal.notes")}{" "}
                      <span className="text-slate-300 font-normal normal-case">
                        {t("common.optional")}
                      </span>
                    </label>
                    <textarea
                      className="input min-h-[80px]"
                      placeholder={t("assignments.modal.notes_placeholder")}
                      value={formData.conditionNotes}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          conditionNotes: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="p-6 border-t border-slate-100 flex justify-end gap-3 flex-shrink-0 bg-slate-50/30">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary px-6"
                >
                  {t("common.cancel")}
                </button>
                <button type="submit" className="btn btn-primary px-10">
                  {editingAssignment
                    ? t("assignments.modal.submit_edit")
                    : t("assignments.modal.submit_add")}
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
