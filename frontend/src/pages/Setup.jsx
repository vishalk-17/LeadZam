import { useState } from "react";
import axiosClient from "../utils/axiosClient";
import { useDispatch } from "react-redux";
import { checkAuth } from "../authSlice";
import { useNavigate } from "react-router";

export default function Setup() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ organisationName: "", firstName: "", emailId: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await axiosClient.post("/crm/bootstrap", form);
      await dispatch(checkAuth());
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create organisation");
    }
  };

  return (
    <div className="app-enter flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <h1 className="text-2xl font-bold">Create your organisation</h1>
        <p className="mb-6 mt-2 text-sm text-slate-400">This account will become the organisation owner.</p>
        {error && <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</div>}
        {[
          ["organisationName", "Organisation name"],
          ["firstName", "Owner name"],
          ["emailId", "Email"],
          ["password", "Password"]
        ].map(([key, label]) => (
          <label key={key} className="mb-4 block text-sm text-slate-300">{label}
            <input required minLength={key === "password" ? 8 : key === "firstName" ? 2 : 1} maxLength={key === "firstName" ? 100 : undefined} type={key === "password" ? "password" : key === "emailId" ? "email" : "text"} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-blue-500" />
          </label>
        ))}
        <button className="w-full rounded-lg bg-blue-600 py-3 font-semibold">Create Organisation</button>
      </form>
    </div>
  );
}
