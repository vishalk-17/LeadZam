import { createElement, useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Activity, ArrowDownToLine, Building2, CheckCircle2, CirclePlus, LayoutDashboard, LogOut, Search, ShieldCheck, Users, X } from "lucide-react";
import axiosClient from "../utils/axiosClient";
import { logoutUser } from "../authSlice";

const emptyLead = { name: "", email: "", phone: "", company: "", status: "new", assignedTo: "" };

export default function CRM() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [tab, setTab] = useState("leads");
  const [me, setMe] = useState(null);
  const [leads, setLeads] = useState([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [leadStats, setLeadStats] = useState({ total: 0, new: 0, qualified: 0 });
  const [page, setPage] = useState(1);
  const [templates, setTemplates] = useState([]);
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [leadForm, setLeadForm] = useState(emptyLead);
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [editLeadForm, setEditLeadForm] = useState(emptyLead);
  const [memberForm, setMemberForm] = useState({ firstName: "", emailId: "", password: "", role: "employee", templateId: "" });
  const [templateForm, setTemplateForm] = useState({
    name: "",
    leadVisibility: "assigned",
    permissions: { viewLeads: true, createLeads: false, editLeads: false, deleteLeads: false, exportLeads: false }
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const isManager = me?.user?.role === "owner" || me?.user?.role === "admin";

  const load = useCallback(async () => {
    try {
      const meResult = await axiosClient.get("/crm/me");
      setMe(meResult.data);
      const [leadResult, statsResult] = await Promise.all([
        axiosClient.get("/crm/leads", { params: { search, page, limit: 10 } }),
        axiosClient.get("/crm/stats")
      ]);
      setLeads(leadResult.data.leads);
      setTotalLeads(leadResult.data.total);
      setLeadStats(statsResult.data);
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
  }, [page, search]);
  useEffect(() => {
    setPage(1);
  }, [search]);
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
      assignedTo: lead.assignedTo?._id || ""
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
    try {
      await axiosClient.post("/crm/members", memberForm);
      setMemberForm({ firstName: "", emailId: "", password: "", role: "employee", templateId: "" });
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not create member"); }
  };

  const deleteMember = async (member) => {
    if (!window.confirm(`Permanently delete ${member.firstName}'s account and linked submissions? Their assigned leads will be kept and unassigned.`)) return;
    setError("");
    try {
      await axiosClient.delete(`/crm/members/${member._id}`);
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
    { label: "Qualified", value: leadStats.qualified, hint: "Potential customers", icon: CheckCircle2, tone: "emerald" },
    { label: "Team members", value: members.length || "—", hint: "In your organisation", icon: ShieldCheck, tone: "amber" }
  ];

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <div className="mb-9 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white"><Activity size={21} /></div>
          <div><p className="text-[17px] font-bold tracking-tight">LeadZam</p><p className="text-[11px] text-slate-400">SALES WORKSPACE</p></div>
        </div>
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Workspace</p>
        <nav className="space-y-1">
          {[
            { id: "leads", label: "Overview", icon: LayoutDashboard },
            ...(isManager ? [{ id: "templates", label: "Permissions", icon: ShieldCheck }, { id: "members", label: "Team members", icon: Users }] : [])
          ].map(({ id, label, icon }) => (
            <button key={id} onClick={() => setTab(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === id ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
              {createElement(icon, { size: 18, strokeWidth: 1.8 })}{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-slate-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700"><Building2 size={15} className="text-indigo-600" /> Organisation</div>
          <p className="truncate text-sm font-medium">{me?.organisation?.name || "Loading…"}</p>
          <p className="mt-1 text-xs text-slate-400">Secure team workspace</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-[5] flex h-[72px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-md sm:px-8">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Workspace / <span className="text-slate-600">{tab === "leads" ? "Overview" : tab === "templates" ? "Permissions" : "Team members"}</span></p>
            <h1 className="mt-0.5 truncate text-sm font-semibold sm:text-base">{me?.organisation?.name || "LeadZam workspace"}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{me?.user?.firstName || user?.firstName}</p><p className="text-xs capitalize text-slate-400">{me?.user?.role || user?.role}</p></div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{(me?.user?.firstName || user?.firstName || "U").slice(0, 1).toUpperCase()}</div>
            <button onClick={() => dispatch(logoutUser())} title="Log out" className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"><LogOut size={18} /></button>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9">
          <nav className="mb-5 flex gap-2 overflow-x-auto lg:hidden">
            {[{ id: "leads", label: "Overview" }, ...(isManager ? [{ id: "templates", label: "Permissions" }, { id: "members", label: "Team" }] : [])].map((item) => (
              <button key={item.id} onClick={() => setTab(item.id)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium ${tab === item.id ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{item.label}</button>
            ))}
          </nav>
          {error && <div role="alert" className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button></div>}

          {tab === "leads" && (
            <>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div><p className="mb-1 text-sm font-medium text-indigo-600">Good to see you, {me?.user?.firstName || user?.firstName || "there"} 👋</p><h2 className="text-2xl font-bold tracking-tight sm:text-[30px]">Your leads at a glance</h2><p className="mt-1 text-sm text-slate-500">Track conversations and keep your pipeline moving.</p></div>
                <div className="flex gap-2">
                  {me?.template?.permissions?.exportLeads && <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"><ArrowDownToLine size={16} /> Export</button>}
                  {me?.template?.permissions?.createLeads && <button onClick={() => document.getElementById("new-lead-name")?.focus()} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"><CirclePlus size={16} /> New lead</button>}
                </div>
              </div>

              <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(({ label, value, hint, icon, tone }) => (
                  <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,.03)]">
                    <div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone === "blue" ? "bg-blue-50 text-blue-600" : tone === "violet" ? "bg-violet-50 text-violet-600" : tone === "emerald" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>{createElement(icon, { size: 18 })}</span></div>
                    <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p>
                  </div>
                ))}
              </div>

              {me?.template?.permissions?.createLeads && (
                <form onSubmit={saveLead} className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,.03)]">
                  <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Add a lead</h3><p className="mt-0.5 text-xs text-slate-400">Capture the details to create a new opportunity.</p></div><CirclePlus size={18} className="text-indigo-500" /></div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                    {["name", "email", "phone", "company"].map((field) => (
                      <input id={field === "name" ? "new-lead-name" : undefined} key={field} required={field === "name" || field === "email"} type={field === "email" ? "email" : "text"} value={leadForm[field]} onChange={(e) => setLeadForm({ ...leadForm, [field]: e.target.value })} placeholder={field[0].toUpperCase() + field.slice(1)} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />
                    ))}
                    <select value={leadForm.assignedTo} onChange={(e) => setLeadForm({ ...leadForm, assignedTo: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"><option value="">Unassigned</option>{members.map((member) => <option key={member._id} value={member._id}>{member.firstName}</option>)}</select>
                    <button className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Create lead</button>
                  </div>
                </form>
              )}

              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,.03)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div><h3 className="font-semibold">Lead pipeline</h3><p className="mt-0.5 text-xs text-slate-400">{totalLeads} records available to you</p></div>
                  <label className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:w-64"><Search size={16} className="shrink-0 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" /></label>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3.5">Contact</th><th>Company</th><th>Status</th><th>Assigned to</th><th className="pr-5 text-right">Actions</th></tr></thead>
                    <tbody>
                      {isLoading ? <tr><td colSpan="5" className="px-5 py-14 text-center text-slate-400">Loading your leads…</td></tr> : leads.map((lead) => (
                        <tr key={lead._id} className="border-t border-slate-100 transition hover:bg-slate-50/60">
                          {editingLeadId === lead._id ? (
                            <>
                              <td className="space-y-2 px-5 py-3">
                                <input aria-label="Lead name" required value={editLeadForm.name} onChange={(event) => setEditLeadForm({ ...editLeadForm, name: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" />
                                <input aria-label="Lead email" required type="email" value={editLeadForm.email} onChange={(event) => setEditLeadForm({ ...editLeadForm, email: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" />
                                <input aria-label="Lead phone" value={editLeadForm.phone} onChange={(event) => setEditLeadForm({ ...editLeadForm, phone: event.target.value })} placeholder="Phone" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" />
                              </td>
                              <td><input aria-label="Lead company" value={editLeadForm.company} onChange={(event) => setEditLeadForm({ ...editLeadForm, company: event.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm" /></td>
                              <td><select aria-label="Lead status" value={editLeadForm.status} onChange={(event) => setEditLeadForm({ ...editLeadForm, status: event.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"><option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option><option value="converted">Converted</option><option value="lost">Lost</option></select></td>
                              <td>{isManager ? <select aria-label="Assign lead" value={editLeadForm.assignedTo} onChange={(event) => setEditLeadForm({ ...editLeadForm, assignedTo: event.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"><option value="">Unassigned</option>{members.map((member) => <option key={member._id} value={member._id}>{member.firstName}</option>)}</select> : lead.assignedTo?.firstName || <span className="text-slate-400">Unassigned</span>}</td>
                              <td className="space-x-1 pr-5 text-right">
                                <button onClick={saveLeadChanges} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50">Save</button>
                                <button onClick={() => setEditingLeadId(null)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100">Cancel</button>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold uppercase text-indigo-600">{lead.name.slice(0, 1)}</span><div><p className="font-semibold text-slate-800">{lead.name}</p><p className="text-xs text-slate-400">{lead.email}</p></div></div></td>
                              <td className="text-slate-600">{lead.company || "—"}</td>
                              <td><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${lead.status === "qualified" || lead.status === "converted" ? "bg-emerald-50 text-emerald-700" : lead.status === "contacted" ? "bg-blue-50 text-blue-700" : lead.status === "lost" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{lead.status}</span></td>
                              <td className="text-slate-600">{lead.assignedTo?.firstName || <span className="text-slate-400">Unassigned</span>}</td>
                              <td className="space-x-1 pr-5 text-right">
                                {me?.template?.permissions?.editLeads && <button onClick={() => startEditingLead(lead)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50">Edit</button>}
                                {me?.template?.permissions?.deleteLeads && <button onClick={() => deleteLead(lead._id)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50">Delete</button>}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                      {!isLoading && !leads.length && <tr><td colSpan="5" className="px-5 py-14 text-center"><div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Search size={18} /></div><p className="font-medium text-slate-600">No leads found</p><p className="mt-1 text-xs text-slate-400">Try adjusting your search or create a lead.</p></td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">Lead visibility: <span className="font-medium text-slate-600">{me?.template?.leadVisibility === "all" ? "All organisation leads" : "Assigned to you"}</span></div>
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                  <p className="text-xs text-slate-400">Page {page} of {Math.max(1, Math.ceil(totalLeads / 10))}</p>
                  <div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-40">Previous</button><button disabled={page * 10 >= totalLeads} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-40">Next</button></div>
                </div>
              </section>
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
            <p className="text-sm text-slate-500">An existing account with no organisation can be added without changing its name or password. Accounts already linked to another organisation cannot be added here. Set a password only when creating a new account.</p>
            <form onSubmit={createMember} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,.03)] md:grid-cols-2 xl:grid-cols-5">
              <input required value={memberForm.firstName} onChange={(e) => setMemberForm({ ...memberForm, firstName: e.target.value })} placeholder="Full name" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              <input required type="email" value={memberForm.emailId} onChange={(e) => setMemberForm({ ...memberForm, emailId: e.target.value })} placeholder="Email address" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              <input type="password" value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} placeholder="Password (new account)" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400" />
              <select required value={memberForm.templateId} onChange={(e) => setMemberForm({ ...memberForm, templateId: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"><option value="">Choose template</option>{templates.map((template) => <option key={template._id} value={template._id}>{template.name}</option>)}</select>
              <button className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Add employee</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,.03)]">
            <table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3.5">Employee</th><th>Email</th><th>Role</th><th>Permission template</th><th>Actions</th></tr></thead><tbody>
              {members.map((member) => <tr key={member._id} className="border-t border-slate-100 hover:bg-slate-50/60"><td className="px-5 py-4 font-medium">{member.firstName}</td><td className="text-slate-500">{member.emailId}</td><td><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">{member.role}</span></td><td><select value={member.permissionTemplate?._id || member.permissionTemplate || ""} onChange={(e) => assignTemplate(member._id, e.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">{templates.map((template) => <option key={template._id} value={template._id}>{template.name}</option>)}</select></td><td>{member.role === "employee" && <button onClick={() => deleteMember(member)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50">Delete</button>}</td></tr>)}
            </tbody></table>
            </div>
          </section>
        )}
        </main>
      </div>
    </div>
  );
}
