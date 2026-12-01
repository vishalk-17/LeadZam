import { createElement, useState } from "react";
import { useDispatch } from "react-redux";
import { NavLink, useNavigate } from "react-router";
import { Activity, ArrowRight, Building2, LockKeyhole, Mail, UserRound } from "lucide-react";
import axiosClient from "../utils/axiosClient";
import { checkAuth } from "../authSlice";

const initialForm = { organisationName: "", firstName: "", emailId: "", password: "" };

export default function Signup() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [accountExists, setAccountExists] = useState(false);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setAccountExists(false);
    setLoading(true);
    try {
      await axiosClient.post("/crm/bootstrap", form);
      await dispatch(checkAuth()).unwrap();
      navigate("/", { replace: true });
    } catch (requestError) {
      if (requestError.response?.status === 409) {
        setAccountExists(true);
        setError("This email already has an account. Sign in with that account, or use a different email to create another organisation.");
      } else {
        setError(requestError.response?.data?.message || requestError.message || "Could not create your organisation.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "organisationName", label: "Organisation name", placeholder: "Acme Inc.", icon: Building2, autoComplete: "organization" },
    { name: "firstName", label: "Your name", placeholder: "Full name", icon: UserRound, autoComplete: "name" },
    { name: "emailId", label: "Work email", placeholder: "you@company.com", icon: Mail, autoComplete: "email", type: "email" },
    { name: "password", label: "Password", placeholder: "At least 8 characters", icon: LockKeyhole, autoComplete: "new-password", type: "password" }
  ];

  return (
    <main className="app-enter min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
        <section className="relative hidden overflow-hidden bg-[#101735] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="absolute -right-40 -top-32 h-[26rem] w-[26rem] rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-950/30"><Activity size={23} /></div>
            <span className="text-xl font-bold tracking-tight">LeadZam</span>
          </div>
          <div className="relative max-w-xl">
            <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-xs font-medium text-indigo-200">A better way to work together</span>
            <h1 className="mt-7 text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Start with a<br /><span className="text-indigo-300">strong foundation.</span></h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">Create your organisation, invite your team and decide how customer information is shared.</p>
            <div className="mt-10 space-y-3">
              {["One secure workspace for your organisation", "Flexible permissions for every team member", "Control who can see each lead"].map((item) => <div key={item} className="flex items-center gap-3 text-sm text-slate-300"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">✓</span>{item}</div>)}
            </div>
          </div>
          <p className="relative text-xs text-slate-500">Set up your team workspace in a few steps.</p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[440px]">
            <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white"><Activity size={21} /></div>
              <span className="text-xl font-bold tracking-tight">LeadZam</span>
            </div>
            <div className="mb-7">
              <p className="text-sm font-semibold text-indigo-600">GET STARTED</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Create your workspace</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Your account will be the organisation owner.</p>
            </div>

            {error && (
              <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
                {accountExists && <div className="mt-2"><NavLink to="/login" className="font-semibold underline underline-offset-2">Go to sign in</NavLink></div>}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              {fields.map(({ name, label, placeholder, icon: FieldIcon, autoComplete, type = "text" }) => (
                <label key={name} className="block text-sm font-medium text-slate-700">{label}
                  <span className="relative mt-2 block">
                    {createElement(FieldIcon, { size: 17, className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" })}
                    <input required minLength={name === "password" ? 8 : name === "firstName" ? 2 : undefined} maxLength={name === "firstName" ? 100 : undefined} name={name} value={form[name]} onChange={updateField} type={type} autoComplete={autoComplete} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />
                  </span>
                </label>
              ))}
              <button disabled={loading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "Creating workspace…" : <>Create workspace <ArrowRight size={17} /></>}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-500">Already have an account? <NavLink to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Sign in</NavLink></p>
          </div>
        </section>
      </div>
    </main>
  );
}
