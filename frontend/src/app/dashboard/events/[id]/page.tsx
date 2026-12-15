"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { API, api, clearToken, errorText, getToken } from "@/lib/api";

type Photo = {
  id: number;
  original_name: string;
  faces: number;
  url: string;
  thumb_url: string;
};

function EventPhotosContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const res = await api(`/events/${id}/photos`);

    if (res.status === 401) {
      clearToken();
      router.push("/");
      return;
    }

    if (res.ok) setPhotos(await res.json());
  }, [id, router]);

  useEffect(() => {
    if (!getToken()) {
      router.push("/");
      return;
    }
    load();
  }, [load, router]);

  async function upload() {
    if (files.length === 0) return;

    setBusy(true);
    setMessage("");

    let saved = 0;
    let skipped = 0;
    let failed = "";

    for (let i = 0; i < files.length; i += 5) {
      const form = new FormData();
      files.slice(i, i + 5).forEach((f) => form.append("files", f));

      const res = await api(`/events/${id}/photos`, {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        failed = await errorText(res);
        break;
      }

      const data = await res.json();
      saved += data.saved.length;
      skipped += data.skipped.length;

      setMessage(`${Math.min(i + 5, files.length)} / ${files.length} processed...`);
    }

    setMessage(
      failed
        ? `Stopped: ${failed}`
        : `Done: ${saved} saved, ${skipped} skipped`
    );

    setFiles([]);
    setBusy(false);
    load();
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href="/dashboard" className="text-sm underline">
          ← Back to events
        </Link>

        <h1 className="text-2xl font-bold">Event photos</h1>

        <div className="bg-white rounded-2xl shadow p-4 space-y-3">
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="block text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-gray-400 file:bg-white file:px-3 file:py-1.5"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />

          <button
            onClick={upload}
            disabled={busy || files.length === 0}
            className="rounded-lg bg-black text-white px-4 py-2 disabled:opacity-50"
          >
            {busy ? "Uploading..." : `Upload ${files.length} photo(s)`}
          </button>

          {message && <p className="text-sm text-gray-600">{message}</p>}
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <h2 className="font-semibold mb-3">
            Uploaded ({photos.length})
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((p) => (
              <a
                key={p.id}
                href={`${API}${p.url}`}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${API}${p.thumb_url}`}
                  alt={p.original_name}
                  loading="lazy"
                  className="w-full h-36 object-cover rounded-lg bg-gray-100"
                />

                <p className="text-xs text-gray-500 mt-1">
                  {p.faces} face(s)
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function EventPhotos() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center">
          Loading event photos...
        </main>
      }
    >
      <EventPhotosContent />
    </Suspense>
  );
}