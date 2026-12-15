"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { API } from "@/lib/api";

type Match = {
  photo_id: number;
  score: number;
  url: string;
  thumb_url: string;
  download_url: string;
};

type Info = {
  title: string;
  event_date: string | null;
  studio: string;
};

function GuestPageContent() {
  const { token } = useParams<{ token: string }>();

  const [info, setInfo] = useState<Info | null>(null);
  const [missing, setMissing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/public/events/${token}`)
      .then((r) => {
        if (!r.ok) {
          setMissing(true);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (data) setInfo(data);
      })
      .catch(() => setMissing(true));
  }, [token]);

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

      const res = await fetch(
        `${API}/public/events/${token}/match`,
        { method: "POST", body: form }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(
          typeof data.detail === "string"
            ? data.detail
            : "Something went wrong"
        );
        return;
      }

      setMatches(data.matches);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (missing) {
    return (
      <main className="min-h-screen bg-gray-50 text-gray-900 flex items-center justify-center p-4">
        <p>This event link is not valid.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            {info ? info.title : "Find your photos"}
          </h1>

          {info && (
            <p className="text-sm text-gray-500">
              Photos by {info.studio}
              {info.event_date ? ` · ${info.event_date}` : ""}
            </p>
          )}
        </div>

        <form
          onSubmit={submit}
          className="bg-white rounded-2xl shadow p-4 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1">
              Your selfie
            </label>

            <input
              type="file"
              accept="image/*"
              className="block text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-gray-400 file:bg-white file:px-3 file:py-1.5"
              onChange={(e) =>
                setSelfie(e.target.files?.[0] ?? null)
              }
            />
          </div>

          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />

            <span>
              I agree that this service may compare the face in my selfie
              with the photos of this event to find my photos. My selfie
              is not saved and is used only for this search.
            </span>
          </label>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            disabled={busy || !consent || !selfie}
            className="rounded-lg bg-black text-white px-4 py-2 disabled:opacity-50"
          >
            {busy ? "Searching..." : "Find my photos"}
          </button>
        </form>

        {matches && matches.length === 0 && (
          <p className="text-gray-600">
            No photos found. Try a clearer selfie in good light.
          </p>
        )}

        {matches && matches.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-gray-600">
              {matches.length} photo(s) found. Tap a photo to open it.
            </p>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {matches.map((m) => (
                <div key={m.photo_id} className="space-y-1">
                  <a
                    href={`${API}${m.url}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${API}${m.thumb_url}`}
                      alt="Matched photo"
                      loading="lazy"
                      className="w-full h-48 object-cover rounded-lg bg-gray-100"
                    />
                  </a>

                  <a
                    href={`${API}${m.download_url}`}
                    className="text-sm underline"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function GuestPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center">
          Loading...
        </main>
      }
    >
      <GuestPageContent />
    </Suspense>
  );
}