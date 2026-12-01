import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router";
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Users } from "lucide-react";
import { loginUser } from "../authSlice";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  const onSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    dispatch(loginUser({
      emailId: formData.get("emailId"),
      password: formData.get("password")
    }));
  };

  return (
    <main className="app-enter min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-[#101735] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="absolute -left-36 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-950/30"><Activity size={23} /></div>
            <span className="text-xl font-bold tracking-tight">LeadZam</span>
          </div>

          <div className="relative max-w-xl">
            <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-xs font-medium text-indigo-200">Customer relationship workspace</span>
            <h1 className="mt-7 text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Build stronger<br />customer <span className="text-indigo-300">relationships.</span></h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">Keep your team aligned, organize every lead and make sure the right people have the right access.</p>

            <div className="mt-10 max-w-md rounded-2xl border border-white/10 bg-white/[.07] p-5 shadow-2xl shadow-slate-950/20 backdrop-blur">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-slate-200">Your workspace</p><p className="mt-1 text-xs text-slate-400">Everything in one place</p></div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-200"><Users size={19} /></div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950/30 p-3"><p className="text-xs text-slate-400">Team access</p><p className="mt-1 text-sm font-semibold">Role based</p></div>
                <div className="rounded-xl bg-slate-950/30 p-3"><p className="text-xs text-slate-400">Lead visibility</p><p className="mt-1 text-sm font-semibold">Your choice</p></div>
              </div>
            </div>
          </div>

          <p className="relative text-xs text-slate-500">A clearer view of your customer pipeline.</p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[420px]">
            <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white"><Activity size={21} /></div>
              <span className="text-xl font-bold tracking-tight">LeadZam</span>
            </div>
            <div className="mb-8">
              <p className="text-sm font-semibold text-indigo-600">WELCOME BACK</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Sign in to your account</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Enter your details to access your organisation workspace.</p>
            </div>

            {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{typeof error === "string" ? error : error.message || "Unable to sign in. Please try again."}</div>}

            <form onSubmit={onSubmit} className="space-y-5">
              <label className="block text-sm font-medium text-slate-700">Email address
                <span className="relative mt-2 block">
                  <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required name="emailId" type="email" autoComplete="email" placeholder="you@company.com" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />
                </span>
              </label>

              <label className="block text-sm font-medium text-slate-700">Password
                <span className="relative mt-2 block">
                  <LockKeyhole size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required minLength={8} name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>

              <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "Signing in…" : <>Sign in <ArrowRight size={17} /></>}
              </button>
            </form>

            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} className="text-emerald-600" /> Your workspace is protected with secure authentication</div>
            <p className="mt-8 text-center text-sm text-slate-500">New to LeadZam? <NavLink to="/signup" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an organisation</NavLink></p>
          </div>
        </section>
      </div>
    </main>
  );
}
