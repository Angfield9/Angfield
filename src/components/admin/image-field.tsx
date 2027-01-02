"use client";
import { useEffect, useState } from "react";
import { IMAGE_ACCEPT, uploadImage } from "@/lib/upload";

type Folder = Parameters<typeof uploadImage>[0];

/** Tap or drag images here. Shared by every image box in the admin area. */
function DropZone({ label, multiple, busy, onFiles }: { label: string; multiple?: boolean; busy: boolean; onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  return <label className={`drop-zone${over ? " is-over" : ""}`} aria-busy={busy}
    onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
    onDrop={e => { e.preventDefault(); setOver(false); if (!busy) onFiles(Array.from(e.dataTransfer.files).slice(0, multiple ? 24 : 1)); }}>
    <b>{busy ? "Uploading…" : label}</b><small>Tap to choose, or drag {multiple ? "photos" : "a photo"} here. JPG, PNG or WebP.</small>
    <input type="file" className="sr-only" accept={IMAGE_ACCEPT} multiple={multiple} disabled={busy} onChange={e => { onFiles(Array.from(e.target.files || [])); e.target.value = ""; }} />
  </label>;
}

/** One image, with a preview before saving, and buttons to replace or remove it. */
export function ImageField({ label, folder, value, onChange, onBusy, contain }: { label: string; folder: Folder; value: string | null; onChange: (url: string) => void; onBusy?: (busy: boolean) => void; contain?: boolean }) {
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState(false);
  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending); }, [pending]);
  async function choose([file]: File[]) {
    if (!file) return;
    setError(""); setPending(URL.createObjectURL(file)); onBusy?.(true);
    const result = await uploadImage(folder, file);
    setPending(""); onBusy?.(false);
    if (result.error !== null) { setError(result.error); return; }
    setFresh(true); onChange(result.url);
  }
  const shown = pending || value;
  return <div className="image-field"><span className="label">{label}</span>
    {shown && <div className="image-preview"><img src={shown} alt={`${label} preview`} style={{ objectFit: contain ? "contain" : "cover", opacity: pending ? .5 : 1 }} />
      {!pending && <button type="button" className="btn-secondary" onClick={() => { setFresh(false); onChange(""); }}>Remove</button>}</div>}
    <DropZone label={value ? "Replace image" : "Add image"} busy={!!pending} onFiles={files => void choose(files)} />
    {fresh && value && !pending && <small role="status">This is a preview. Press Save to put it on the website.</small>}
    {error && <p role="alert" className="field-error">{error}</p>}
  </div>;
}

/** Several images, which can be removed or moved earlier. */
export function GalleryField({ label, folder, value, onChange, onBusy }: { label: string; folder: Folder; value: string[]; onChange: (update: (current: string[]) => string[]) => void; onBusy?: (busy: boolean) => void }) {
  const [progress, setProgress] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  async function choose(files: File[]) {
    if (!files.length) return;
    const room = Math.max(0, 24 - value.length), failed: string[] = files.length > room ? ["A gallery can hold 24 images."] : [];
    onBusy?.(true); setErrors([]);
    for (const [i, file] of files.slice(0, room).entries()) {
      setProgress(`Uploading ${i + 1} of ${Math.min(files.length, room)}…`);
      const result = await uploadImage(folder, file);
      if (result.error !== null) failed.push(result.error); else onChange(current => [...current, result.url]);
    }
    setProgress(""); setErrors(failed); onBusy?.(false);
  }
  return <div className="image-field"><span className="label">{label} ({value.length})</span>
    {!!value.length && <div className="gallery-edit">{value.map((url, i) => <div key={url}><img src={url} alt={`Gallery ${i + 1}`} />
      <div className="button-row">{i > 0 && <button type="button" className="btn-secondary" aria-label={`Move image ${i + 1} earlier`} onClick={() => onChange(c => { const n = [...c]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}>←</button>}
        <button type="button" className="btn btn-danger" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(c => c.filter(x => x !== url))}>Remove</button></div></div>)}</div>}
    <DropZone label="Add gallery images" multiple busy={!!progress} onFiles={files => void choose(files)} />
    {progress && <small role="status">{progress}</small>}
    {errors.map(e => <p role="alert" className="field-error" key={e}>{e}</p>)}
  </div>;
}
