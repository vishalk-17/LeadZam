import { createElement, useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowDownToLine, BarChart3, Building2, CalendarDays, CheckCircle2, ChevronDown, CirclePlus, Clock3, LayoutDashboard, LogOut, Search, ShieldCheck, Users, X } from "lucide-react";
import axiosClient from "../utils/axiosClient";
import { logoutUser } from "../authSlice";

const emptyLead = { name: "", email: "", phone: "", company: "", status: "new", assignedTo: "" };

const getLeadAssigneeLabel = (lead) => {
  if (lead.assignedRoster) return `${lead.assignedRoster.firstName} (no login)`;
  return lead.assignedTo?.firstName || "";
};

const formatTimeAgo = (date) => {
  if (!date) return "Recently";
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return "Recently";
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function CRM() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [tab, setTab] = useState("leads");
  const [me, setMe] = useState(null);
  const [leads, setLeads] = useState([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [leadStats, setLeadStats] = useState({ total: 0, new: 0, contacted: 0, qualified: 0, converted: 0, lost: 0, thisMonth: 0 });
  const [recentLeads, setRecentLeads] = useState([]);
  const [page, setPage] = useState(1);
  const [templates, setTemplates] = useState([]);
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [leadForm, setLeadForm] = useState(emptyLead);
  const [isLeadFormOpen, setIsLeadFormOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [editLeadForm, setEditLeadForm] = useState(emptyLead);
  const [memberForm, setMemberForm] = useState({ firstName: "", emailId: "", password: "", role: "employee", templateId: "" });
  const [templateForm, setTemplateForm] = useState({
    name: "",
    leadVisibility: "assigned",
    permissions: { viewLeads: true, createLeads: false, editLeads: false, deleteLeads: false, exportLeads: false }
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const isManager = me?.user?.role === "owner" || me?.user?.role === "admin";
  const memberTemplates = memberForm.role === "user"
    ? templates.filter((template) => template.permissions?.viewLeads)
    : memberForm.role === "roster" ? [] : templates;

  const load = useCallback(async () => {
    try {
      const meResult = await axiosClient.get("/crm/me");
      setMe(meResult.data);
      const [leadResult, statsResult, recentResult] = await Promise.all([
        axiosClient.get("/crm/leads", { params: { search, page, limit: 10, status: statusFilter || undefined } }),
        axiosClient.get("/crm/stats"),
        axiosClient.get("/crm/leads", { params: { page: 1, limit: 4 } })
      ]);
      setLeads(leadResult.data.leads);
      setTotalLeads(leadResult.data.total);
      setLeadStats(statsResult.data);
      setRecentLeads(recentResult.data.leads);
      if (meResult.data.user.role === "owner" || meResult.data.user.role === "admin") {
        const [templateResult, memberResult] = await Promise.all([
          axiosClient.get("/crm/templates"),
          axiosClient.get("/crm/members")
        ]);
        setTemplates(templateResult.data);
        setMembers(memberResult.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load CRM data");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter]);
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);
  useEffect(() => {
    const timer = setTimeout(() => load(), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const saveLead = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await axiosClient.post("/crm/leads", leadForm);
      setLeadForm(emptyLead);
      setIsLeadFormOpen(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create lead");
    }
  };

  const deleteLead = async (id) => {
    if (!window.confirm("Delete this lead?")) return;
    try { await axiosClient.delete(`/crm/leads/${id}`); await load(); }
    catch (err) { setError(err.response?.data?.message || "Delete denied"); }
  };

  const startEditingLead = (lead) => {
    setEditingLeadId(lead._id);
    setEditLeadForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone || "",
      company: lead.company || "",
      status: lead.status,
      assignedTo: lead.assignedRoster
        ? `roster:${lead.assignedRoster._id}`
        : lead.assignedTo?._id ? `account:${lead.assignedTo._id}` : ""
    });
    setError("");
  };

  const saveLeadChanges = async () => {
    setError("");
    const updates = { ...editLeadForm };
    if (!isManager) delete updates.assignedTo;
    try {
      await axiosClient.patch(`/crm/leads/${editingLeadId}`, updates);
      setEditingLeadId(null);
      setEditLeadForm(emptyLead);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update lead");
    }
  };

  const saveTemplate = async (event) => {
    event.preventDefault();
    try {
      await axiosClient.post("/crm/templates", templateForm);
      setTemplateForm({ name: "", leadVisibility: "assigned", permissions: { viewLeads: true, createLeads: false, editLeads: false, deleteLeads: false, exportLeads: false } });
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not create template"); }
  };

  const assignTemplate = async (memberId, templateId) => {
    try { await axiosClient.patch(`/crm/members/${memberId}/template`, { templateId }); await load(); }
    catch (err) { setError(err.response?.data?.message || "Could not assign template"); }
  };

  const createMember = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsAddingMember(true);
    try {
      if (memberForm.role === "roster") {
        await axiosClient.post("/crm/roster", { firstName: memberForm.firstName, emailId: memberForm.emailId });
      } else {
        await axiosClient.post("/crm/members", memberForm);
      }
      setMemberForm({ firstName: "", emailId: "", password: "", role: "employee", templateId: "" });
      setSuccess(memberForm.role === "roster" ? "Roster employee added successfully. This entry cannot log in." : "Team member added successfully.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create member");
      setSuccess("");
    } finally {
      setIsAddingMember(false);
    }
  };

  const deleteMember = async (member) => {
    const isRoster = member.memberType === "roster";
    const confirmation = isRoster
      ? `Remove ${member.firstName} from the team roster? Their assigned leads will be kept and unassigned.`
      : `Permanently delete ${member.firstName}'s account and linked submissions? Their assigned leads will be kept and unassigned.`;
    if (!window.confirm(confirmation)) return;
    setError("");
    try {
      await axiosClient.delete(isRoster ? `/crm/roster/${member._id}` : `/crm/members/${member._id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete team member");
    }
  };

  const updateTemplate = async (template) => {
    try {
      await axiosClient.patch(`/crm/templates/${template._id}`, {
        name: template.name,
        permissions: template.permissions,
        leadVisibility: template.leadVisibility
      });
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not update template"); }
  };

  const exportCsv = async () => {
    try {
      const response = await axiosClient.get("/crm/leads/export/csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "leads.csv";
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) { setError(err.response?.data?.message || "Export denied"); }
  };

  const stats = [
    { label: "Total leads", value: leadStats.total, hint: "Visible to your role", icon: Users, tone: "blue" },
    { label: "New leads", value: leadStats.new, hint: "Ready for follow-up", icon: CirclePlus, tone: "violet" },
    { label: "This month", value: leadStats.thisMonth, hint: "Leads created this month", icon: CalendarDays, tone: "emerald" },
    { label: "Team members", value: isManager ? members.filter((member) => member.memberType === "roster" || ["employee", "user"].includes(member.role)).length : "—", hint: "In your organisation", icon: ShieldCheck, tone: "amber" }
  ];

  return (
    <div className="app-enter min-h-screen bg-[#f3f6fc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col bg-[#101b3a] px-4 py-6 text-white lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/30"><BarChart3 size={24} /></div>
          <div><p className="text-[18px] font-bold tracking-tight">LeadZam</p><p className="text-[11px] text-slate-400">CRM Platform</p></div>
        </div>
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Workspace</p>
        <div className="mb-7 flex items-center justify-between rounded-xl bg-white/10 px-3 py-3 text-sm">
          <span className="flex min-w-0 items-center gap-2"><Building2 size={16} className="shrink-0 text-blue-300" /><span className="truncate">{me?.organisation?.name || "Loading…"}</span></span>
          <ChevronDown size={16} className="shrink-0 text-slate-400" />
        </div>
        <nav className="space-y-1">
          {[
            { id: "leads", label: "Dashboard", icon: LayoutDashboard },
            { id: "lead-list", label: "Leads", icon: Users },
            ...(isManager ? [{ id: "templates", label: "Permission Templates", icon: ShieldCheck }, { id: "members", label: "Team Members", icon: Users }] : [])
          ].map(({ id, label, icon }) => (
            <button key={id} onClick={() => id === "lead-list" ? document.getElementById("lead-management")?.scrollIntoView({ behavior: "smooth" }) : setTab(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === id ? "bg-blue-600 text-white shadow-md shadow-blue-950/20" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
              {createElement(icon, { size: 18, strokeWidth: 1.8 })}{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-200"><Building2 size={15} /> Organisation</div>
          <p className="truncate text-sm font-medium">{me?.organisation?.name || "Loading…"}</p>
          <p className="mt-1 text-xs text-slate-400">Secure team workspace</p>
          <div className="mt-7 border-t border-white/10 pt-4 text-[11px] text-slate-500">© 2026 LeadZam<br />Built for growing teams</div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-[5] flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur-md sm:px-8">
          <div className="hidden w-full max-w-[500px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 md:flex">
            <Search size={17} className="shrink-0 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </div>
          <div className="min-w-0 md:hidden">
            <p className="text-xs text-slate-400">Workspace / {tab === "leads" ? "Dashboard" : tab === "templates" ? "Permission Templates" : "Team Members"}</p>
            <h1 className="truncate text-sm font-semibold">{me?.organisation?.name || "LeadZam workspace"}</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{me?.user?.firstName || user?.firstName}</p><p className="text-xs capitalize text-slate-400">{me?.user?.role || user?.role}</p></div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{(me?.user?.firstName || user?.firstName || "U").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</div>
            <button onClick={() => dispatch(logoutUser())} title="Log out" className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"><LogOut size={18} /></button>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-6 sm:px-8 sm:py-8">
          <nav className="mb-5 flex gap-2 overflow-x-auto lg:hidden">
            {[{ id: "leads", label: "Dashboard" }, ...(isManager ? [{ id: "templates", label: "Permissions" }, { id: "members", label: "Team Members" }] : [])].map((item) => (
              <button key={item.id} onClick={() => setTab(item.id)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium ${tab === item.id ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{item.label}</button>
            ))}
          </nav>
          {error && <div role="alert" className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button></div>}

          {tab === "leads" && (
            <>
              <div className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#e7f0ff] via-[#f2f6ff] to-[#e5edff] px-6 py-7 sm:px-9 sm:py-8">
                <div className="pointer-events-none absolute -right-8 -top-20 h-56 w-56 rounded-full border-[28px] border-white/50" />
                <div className="pointer-events-none absolute right-24 top-8 hidden text-blue-300/70 sm:block"><BarChart3 size={92} strokeWidth={1.4} /></div>
                <p className="relative text-sm font-medium text-blue-700">Welcome back, {me?.user?.firstName || user?.firstName || "there"}!</p>
                <h2 className="relative mt-2 text-2xl font-bold tracking-tight text-[#15254b] sm:text-[30px]">Here&apos;s your workspace at a glance</h2>
                <p className="relative mt-2 text-sm text-slate-600">Keep your team aligned and move every lead forward.</p>
                <div className="relative mt-4 flex gap-2 md:hidden">
                  <label className="flex w-full items-center gap-2 rounded-xl border border-white/80 bg-white/80 px-3 py-2"><Search size={16} className="text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="w-full bg-transparent text-sm outline-none" /></label>
                </div>
              </div>

              <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(({ label, value, hint, icon, tone }) => (
                  <div key={label} className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(15,23,42,.04)] ${tone === "blue" ? "border-b-2 border-b-blue-400" : tone === "violet" ? "border-b-2 border-b-violet-400" : tone === "emerald" ? "border-b-2 border-b-emerald-400" : "border-b-2 border-b-amber-400"}`}>
                    <div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone === "blue" ? "bg-blue-50 text-blue-600" : tone === "violet" ? "bg-violet-50 text-violet-600" : tone === "emerald" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>{createElement(icon, { size: 19 })}</span></div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#15254b]">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p>
                  </div>
                ))}
              </div>

              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_285px]">
                <div className="min-w-0">
              {isLeadFormOpen && me?.template?.permissions?.createLeads && (
                <form onSubmit={saveLead} className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(15,23,42,.04)]">
                  <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Add a lead</h3><p className="mt-0.5 text-xs text-slate-400">Capture the details to create a new opportunity.</p></div><button type="button" onClick={() => setIsLeadFormOpen(false)} aria-label="Close lead form" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={16} /></button></div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {["name", "email", "phone", "company"].map((field) => (
                      <input key={field} required={field === "name" || field === "email"} type={field === "email" ? "email" : "text"} value={leadForm[field]} onChange={(e) => setLeadForm({ ...leadForm, [field]: e.target.value })} placeholder={field[0].toUpperCase() + field.slice(1)} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
                    ))}
                    {isManager && <select value={leadForm.assignedTo} onChange={(e) => setLeadForm({ ...leadForm, assignedTo: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"><option value="">Unassigned</option>{members.map((member) => <option key={`${member.memberType}:${member._id}`} value={member.memberType === "roster" ? `roster:${member._id}` : `account:${member._id}`}>{member.firstName}{member.memberType === "roster" ? " (no login)" : ""}</option>)}</select>}
                    <button className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">Create lead</button>
                  </div>
                </form>
              )}

              <section id="lead-management" className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_12px_rgba(15,23,42,.04)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div><h3 className="font-semibold">Lead Management</h3><p className="mt-0.5 text-xs text-slate-400">{totalLeads} records available to you{statusFilter ? ` · ${statusFilter}` : ""}</p></div>
                  <div className="flex gap-2">
                    <select aria-label="Filter leads by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50">
                      <option value="">All statuses</option>
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                    {me?.template?.permissions?.createLeads && <button onClick={() => setIsLeadFormOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"><CirclePlus size={15} /> Add lead</button>}
                    {me?.template?.permissions?.exportLeads && <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ArrowDownToLine size={15} /> Export CSV</button>}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3.5">Contact</th><th>Phone</th><th>Company</th><th>Status</th><th>Assigned to</th><th className="pr-5 text-right">Actions</th></tr></thead>
                    <tbody>
                      {isLoading ? <tr><td colSpan="6" className="px-5 py-14 text-center text-slate-400">Loading your leads…</td></tr> : leads.map((lead) => (
                        <tr key={lead._id} className="border-t border-slate-100 transition hover:bg-slate-50/60">
                          {editingLeadId === lead._id ? (
                            <>
                              <td className="space-y-2 px-5 py-3">
                                <input aria-label="Lead name" required value={editLeadForm.name} onChange={(event) => setEditLeadForm({ ...editLeadForm, name: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
                                <input aria-label="Lead email" required type="email" value={editLeadForm.email} onChange={(event) => setEditLeadForm({ ...editLeadForm, email: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" />
                              </td>
                              <td><input aria-label="Lead phone" value={editLeadForm.phone} onChange={(event) => setEditLeadForm({ ...editLeadForm, phone: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" /></td>
                              <td><input aria-label="Lead company" value={editLeadForm.company} onChange={(event) => setEditLeadForm({ ...editLeadForm, company: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" /></td>
                              <td><select aria-label="Lead status" value={editLeadForm.status} onChange={(event) => setEditLeadForm({ ...editLeadForm, status: event.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"><option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option><option value="converted">Converted</option><option value="lost">Lost</option></select></td>
                              <td>{isManager ? <select aria-label="Assign lead" value={editLeadForm.assignedTo} onChange={(event) => setEditLeadForm({ ...editLeadForm, assignedTo: event.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"><option value="">Unassigned</option>{members.map((member) => <option key={`${member.memberType}:${member._id}`} value={member.memberType === "roster" ? `roster:${member._id}` : `account:${member._id}`}>{member.firstName}{member.memberType === "roster" ? " (no login)" : ""}</option>)}</select> : getLeadAssigneeLabel(lead) || <span className="text-slate-400">Unassigned</span>}</td>
                              <td className="space-x-1 pr-5 text-right">
                                <button onClick={saveLeadChanges} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50">Save</button>
                                <button onClick={() => setEditingLeadId(null)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100">Cancel</button>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold uppercase text-indigo-600">{lead.name.slice(0, 1)}</span><div><p className="font-semibold text-slate-800">{lead.name}</p><p className="text-xs text-slate-400">{lead.email}</p></div></div></td>
                              <td className="text-slate-600">{lead.phone || "—"}</td>
                              <td className="text-slate-600">{lead.company || "—"}</td>
                              <td><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${lead.status === "qualified" || lead.status === "converted" ? "bg-emerald-50 text-emerald-700" : lead.status === "contacted" ? "bg-blue-50 text-blue-700" : lead.status === "lost" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{lead.status}</span></td>
                              <td className="text-slate-600">{getLeadAssigneeLabel(lead) || <span className="text-slate-400">Unassigned</span>}</td>
                              <td className="space-x-1 pr-5 text-right">
                                {me?.template?.permissions?.editLeads && <button onClick={() => startEditingLead(lead)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50">Edit</button>}
                                {me?.template?.permissions?.deleteLeads && <button onClick={() => deleteLead(lead._id)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50">Delete</button>}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                      {!isLoading && !leads.length && <tr><td colSpan="6" className="px-5 py-14 text-center"><div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Search size={18} /></div><p className="font-medium text-slate-600">No leads found</p><p className="mt-1 text-xs text-slate-400">Try adjusting your search or create a lead.</p></td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Lead visibility: <span className="font-medium text-slate-600">{me?.template?.leadVisibility === "all" ? "All organisation leads" : "Assigned to you"}</span></div>
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                  <p className="text-xs text-slate-400">Page {page} of {Math.max(1, Math.ceil(totalLeads / 10))}</p>
                  <div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-40">Previous</button><button disabled={page * 10 >= totalLeads} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-40">Next</button></div>
                </div>
              </section>
                  </div>

                  <aside className="space-y-5">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(15,23,42,.04)]">
                      <div className="mb-4 flex items-center gap-2"><ShieldCheck size={19} className="text-blue-600" /><h3 className="font-semibold">Your Permissions</h3></div>
                      <div className="space-y-2.5">
                        {[
                          ["View leads", "viewLeads"],
                          ["Create leads", "createLeads"],
                          ["Edit leads", "editLeads"],
                          ["Delete leads", "deleteLeads"],
                          ["Export leads", "exportLeads"]
                        ].map(([label, key]) => {
                          const enabled = Boolean(me?.template?.permissions?.[key]);
                          return <div key={key} className="flex items-center gap-2.5 text-sm"><span className={`flex h-5 w-5 items-center justify-center rounded-full ${enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>{enabled ? <CheckCircle2 size={14} /> : <X size={13} />}</span><span className={enabled ? "text-slate-700" : "text-slate-400"}>{label}</span></div>;
                        })}
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="font-medium text-slate-500">Lead visibility</span><span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">{me?.template?.leadVisibility === "all" ? "All organisation" : "Assigned only"}</span></div>
                      {isManager && <button onClick={() => setTab("templates")} className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">Manage permission templates</button>}
                    </section>

                    <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-blue-50 p-5">
                      <div className="mb-3 flex items-center gap-2 text-indigo-700"><Building2 size={18} /><h3 className="text-sm font-semibold">Organisation</h3></div>
                      <p className="truncate text-lg font-bold text-slate-800">{me?.organisation?.name || "Loading…"}</p>
                      <p className="mt-1 text-xs capitalize text-slate-500">{me?.user?.role} account · {me?.template?.leadVisibility === "all" ? "All organisation leads" : "Assigned leads only"}</p>
                      {isManager && <button onClick={() => setTab("members")} className="mt-4 w-full rounded-lg border border-indigo-200 bg-white/70 py-2 text-xs font-semibold text-indigo-700 hover:bg-white">Manage team members</button>}
                    </section>
                  </aside>
                </div>

                <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(15,23,42,.04)]">
                    <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Lead Pipeline</h3><p className="mt-1 text-xs text-slate-400">Lead stages within your access scope</p></div><BarChart3 size={20} className="text-blue-600" /></div>
                    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                      {[
                        { label: "New", value: leadStats.new, color: "bg-blue-500" },
                        { label: "Contacted", value: leadStats.contacted, color: "bg-cyan-500" },
                        { label: "Qualified", value: leadStats.qualified, color: "bg-violet-500" },
                        { label: "Converted", value: leadStats.converted, color: "bg-emerald-500" },
                        { label: "Lost", value: leadStats.lost, color: "bg-rose-400" }
                        ].map(({ label, value, color }) => (
                          <button key={label} type="button" onClick={() => {
                            setStatusFilter(label.toLowerCase());
                            setPage(1);
                            document.getElementById("lead-management")?.scrollIntoView({ behavior: "smooth" });
                          }} className="rounded-lg text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
                          <div className="mb-1.5 flex justify-between text-xs"><span className="text-slate-600">{label}</span><span className="font-semibold text-slate-700">{value}</span></div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${leadStats.total ? Math.min(100, (value / leadStats.total) * 100) : 0}%` }} /></div>
                          </button>
                      ))}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs"><span className="text-slate-500">Total visible leads</span><span className="font-bold text-slate-800">{leadStats.total}</span></div>
                  </section>
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(15,23,42,.04)]">
                    <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Recent Activities</h3><p className="mt-1 text-xs text-slate-400">Latest leads in your access scope</p></div><Clock3 size={19} className="text-blue-600" /></div>
                    <div className="space-y-3">
                      {recentLeads.length ? recentLeads.map((lead) => (
                        <div key={lead._id} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"><CirclePlus size={14} /></span>
                          <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-700">New lead added: {lead.name}</p><p className="mt-1 text-[11px] text-slate-400">{formatTimeAgo(lead.createdAt)}</p></div>
                        </div>
                      )) : <p className="py-5 text-center text-sm text-slate-400">No recent leads yet.</p>}
                    </div>
                  </section>
                </div>
            </>
          )}

        {tab === "templates" && isManager && (
          <section className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={saveTemplate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_8px_rgba(15,23,42,.03)]">
              <h2 className="text-lg font-semibold">Create permission template</h2>
              <p className="mb-5 mt-1 text-sm text-slate-400">Choose what members using this template can do.</p>
              <input required value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder="Template name" className="mb-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              {Object.entries(templateForm.permissions).map(([key, value]) => (
                <label key={key} className="mb-1 flex items-center justify-between rounded-xl px-3 py-2.5 text-sm capitalize transition hover:bg-slate-50"><span>{key.replace("Leads", " Leads")}</span><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={value} onChange={(e) => setTemplateForm({ ...templateForm, permissions: { ...templateForm.permissions, [key]: e.target.checked } })} /></label>
              ))}
              <label className="mt-3 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-medium">Lead visibility
                <select value={templateForm.leadVisibility} onChange={(e) => setTemplateForm({ ...templateForm, leadVisibility: e.target.value })} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"><option value="assigned">Assigned only</option><option value="all">All organisation leads</option></select>
              </label>
              <button className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Create Template</button>
            </form>
            <div className="space-y-4">{templates.map((template) => <div key={template._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,.03)]">
              <div className="mb-4 flex items-center gap-2 text-indigo-600"><ShieldCheck size={18} /><span className="text-xs font-semibold uppercase tracking-wider">Active template</span></div>
              <input value={template.name} onChange={(e) => setTemplates((items) => items.map((item) => item._id === template._id ? { ...item, name: e.target.value } : item))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold outline-none focus:border-indigo-400" />
              <div className="my-3 grid gap-x-4 sm:grid-cols-2">{Object.keys(template.permissions).map((key) => <label key={key} className="flex items-center justify-between rounded-lg py-2 text-sm capitalize text-slate-600"><span>{key.replace("Leads", " Leads")}</span><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={template.permissions[key]} onChange={(e) => setTemplates((items) => items.map((item) => item._id === template._id ? { ...item, permissions: { ...item.permissions, [key]: e.target.checked } } : item))} /></label>)}</div>
              <select value={template.leadVisibility} onChange={(e) => setTemplates((items) => items.map((item) => item._id === template._id ? { ...item, leadVisibility: e.target.value } : item))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"><option value="assigned">Assigned leads only</option><option value="all">All organisation leads</option></select>
              <button onClick={() => updateTemplate(template)} className="mt-3 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Save Changes</button>
            </div>)}</div>
          </section>
        )}

        {tab === "members" && isManager && (
          <section className="space-y-5">
            <p className="text-sm text-slate-500">Login accounts need a unique email. Unassigned accounts can be linked without changing their password; accounts linked elsewhere cannot. Roster employees have no login, may share email addresses, and can still be assigned leads. The User role can view leads but cannot create, edit, delete or export them.</p>
            {success && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
            <form onSubmit={createMember} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,.03)] md:grid-cols-2 xl:grid-cols-5">
              <input required value={memberForm.firstName} onChange={(e) => setMemberForm({ ...memberForm, firstName: e.target.value })} placeholder="Full name" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              <input required type="email" value={memberForm.emailId} onChange={(e) => setMemberForm({ ...memberForm, emailId: e.target.value })} placeholder="Email address" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              <select aria-label="Account role" value={memberForm.role} onChange={(e) => {
                const role = e.target.value;
                const available = role === "user"
                  ? templates.filter((template) => template.permissions?.viewLeads)
                  : role === "roster" ? [] : templates;
                setMemberForm((current) => ({
                  ...current,
                  role,
                  templateId: available.some((template) => template._id === current.templateId) ? current.templateId : ""
                }));
              }} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"><option value="employee">Employee (login)</option><option value="user">User (view-only login)</option><option value="roster">Employee (no login)</option></select>
              {memberForm.role !== "roster" && <input type="password" value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} placeholder="Password (new account)" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />}
              {memberForm.role !== "roster" && <select required value={memberForm.templateId} onChange={(e) => setMemberForm({ ...memberForm, templateId: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"><option value="">Choose template</option>{memberTemplates.map((template) => <option key={template._id} value={template._id}>{template.name}</option>)}</select>}
              {memberForm.role === "user" && !memberTemplates.length && <p className="text-xs text-amber-700 md:col-span-2 xl:col-span-5">Create a permission template with View leads enabled before adding a view-only user.</p>}
              <button disabled={isAddingMember} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isAddingMember ? "Adding…" : memberForm.role === "roster" ? "Add roster employee" : `Add ${memberForm.role === "user" ? "user" : "employee"}`}</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,.03)]">
            <table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3.5">Employee</th><th>Email</th><th>Role</th><th>Permission template</th><th>Actions</th></tr></thead><tbody>
              {members.map((member) => <tr key={`${member.memberType}:${member._id}`} className="border-t border-slate-100 hover:bg-slate-50/60">
                <td className="px-5 py-4 font-medium">{member.firstName}</td>
                <td className="text-slate-500">{member.emailId}</td>
                <td><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">{member.memberType === "roster" ? "employee · no login" : member.role === "user" ? "user · view-only" : member.role}</span></td>
                <td>{member.memberType === "roster" ? <span className="text-slate-400">—</span> : <select value={member.permissionTemplate?._id || member.permissionTemplate || ""} onChange={(e) => assignTemplate(member._id, e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">{(member.role === "user" ? templates.filter((template) => template.permissions?.viewLeads) : templates).map((template) => <option key={template._id} value={template._id}>{template.name}</option>)}</select>}</td>
                <td>{member.memberType === "roster" || ["employee", "user"].includes(member.role) ? <button onClick={() => deleteMember(member)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50">Delete</button> : null}</td>
              </tr>)}
            </tbody></table>
            </div>
          </section>
        )}
        </main>
      </div>
    </div>
  );
}
