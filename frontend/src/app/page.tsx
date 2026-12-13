"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorText, setToken } from "@/lib/api";

const input = "w-full rounded-lg border border-gray-300 bg-white text-gray-900 px-3 py-2";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [studio, setStudio] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const res = await api("/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, studio_name: studio || null }),
        });
        if (!res.ok) {
          setError(await errorText(res));
          return;
        }
      }
      const res = await api("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username: email, password }),
      });
      if (!res.ok) {
        setError(await errorText(res));
        return;
      }
      const data = await res.json();
      setToken(data.access_token);
      router.push("/dashboard");
    } catch {
      setError("Could not reach the server. Is the backend running?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold">AI Wedding Photo Finder</h1>
        <p className="text-sm text-gray-500">
          {mode === "login" ? "Photographer login" : "Create photographer account"}
        </p>
        {mode === "signup" && (
          <>
            <input className={input} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            <input className={input} placeholder="Studio name (optional)" value={studio} onChange={(e) => setStudio(e.target.value)} />
          </>
        )}
        <input className={input} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={input} type="password" placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-black text-white py-2 disabled:opacity-50">
          {busy ? "Please wait..." : mode === "login" ? "Login" : "Sign up"}
        </button>
        <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="w-full text-sm text-gray-600 underline">
          {mode === "login" ? "New here? Create an account" : "Already have an account? Login"}
        </button>
      </form>
    </main>
  );
}
