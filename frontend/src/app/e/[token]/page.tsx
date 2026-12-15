"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { API } from "@/lib/api";

type Match = { photo_id: number; score: number; url: string };

export default function GuestPage() {
  const { token } = useParams<{ token: string }>();
  const [consent, setConsent] = useState(false);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selfie || !consent) return;
    setBusy(true);
    setError("");
    setMatches(null);
    try {
      const form = new FormData();
      form.append("consent", "true");
      form.append("selfie", selfie);
      const res = await fetch(`${API}/public/events/${token}/match`, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Something went wrong");
        return;
      }
      setMatches(data.matches);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Find your photos</h1>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Your selfie</label>
            <input type="file" accept="image/*" className="block text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-gray-400 file:bg-white file:px-3 file:py-1.5" onChange={(e) => setSelfie(e.target.files?.[0] ?? null)} />
          </div>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              I agree that this service may compare the face in my selfie with the photos of this event to find my
              photos. My selfie is not saved and is used only for this search.
            </span>
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={busy || !consent || !selfie}
            className="rounded-lg bg-black text-white px-4 py-2 disabled:opacity-50"
          >
            {busy ? "Searching..." : "Find my photos"}
          </button>
        </form>

        {matches && matches.length === 0 && (
          <p className="text-gray-600">No photos found. Try a clearer selfie in good light.</p>
        )}
        {matches && matches.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-gray-600">{matches.length} photo(s) found. Tap a photo to open it.</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {matches.map((m) => (
                <a key={m.photo_id} href={`${API}${m.url}`} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${API}${m.url}`} alt="Matched photo" className="w-full h-48 object-cover rounded-lg" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
