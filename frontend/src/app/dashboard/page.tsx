"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, clearToken, errorText, getToken } from "@/lib/api";

type EventItem = { id: number; title: string; event_date: string | null; public_token: string };

const input = "w-full rounded-lg border border-gray-300 bg-white text-gray-900 px-3 py-2";

export default function Dashboard() {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [qr, setQr] = useState<{ id: number; url: string } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await api("/events");
    if (res.status === 401) {
      clearToken();
      router.push("/");
      return;
    }
    if (res.ok) setEvents(await res.json());
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.push("/");
      return;
    }
    load();
  }, [load, router]);

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await api("/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, event_date: date || null }),
    });
    if (!res.ok) {
      setError(await errorText(res));
      return;
    }
    setTitle("");
    setDate("");
    load();
  }

  async function showQr(id: number) {
    const res = await api(`/events/${id}/qr`);
    if (!res.ok) return;
    const blob = await res.blob();
    setQr({ id, url: URL.createObjectURL(blob) });
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">My Events</h1>
          <button
            onClick={() => {
              clearToken();
              router.push("/");
            }}
            className="text-sm underline"
          >
            Logout
          </button>
        </div>

        <form onSubmit={createEvent} className="bg-white rounded-2xl shadow p-4 flex flex-col sm:flex-row gap-3">
          <input className={`${input} flex-1`} placeholder="Event name (e.g. Riya & Aman Wedding)" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} />
          <input className={`${input} sm:w-44`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="rounded-lg bg-black text-white px-4 py-2">Create</button>
        </form>
        {error && <p className="text-sm text-red-600">{error}</p>}

        {events.length === 0 && <p className="text-gray-500">No events yet. Create your first event above.</p>}

        {events.map((ev) => (
          <div key={ev.id} className="bg-white rounded-2xl shadow p-4 space-y-3">
            <div>
              <h2 className="font-semibold">{ev.title}</h2>
              <p className="text-sm text-gray-500">{ev.event_date ?? "No date"}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href={`/dashboard/events/${ev.id}`} className="rounded-lg border px-3 py-1.5">Photos</Link>
              <button onClick={() => showQr(ev.id)} className="rounded-lg border px-3 py-1.5">QR code</button>
              <Link href={`/e/${ev.public_token}`} target="_blank" className="rounded-lg border px-3 py-1.5">Guest page</Link>
            </div>
            {qr?.id === ev.id && (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr.url} alt="Event QR code" className="w-48 h-48 border rounded-lg" />
                <a href={qr.url} download={`qr-event-${ev.id}.png`} className="text-sm underline">Download QR</a>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
