"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PixelIcon } from "@/components/pixel/PixelIcon";
import {
  ACCEPT,
  ALLOWED_FILE_TYPES,
  INLINE_IMAGE,
  MAX_FILE_BYTES,
  fileExt,
  formatBytes,
} from "@/lib/fileTypes";
import {
  BRIEF_SCHEMAS,
  briefInputId,
  type AllBriefValues,
  type BriefCategoryId,
  type BriefFieldDef,
} from "@/lib/checkoutBriefs";

export const MAX_CHECKOUT_FILES = 3;

interface ServiceBriefSectionProps {
  stepNumber: number;
  categories: BriefCategoryId[];
  values: AllBriefValues;
  onChange: (cat: BriefCategoryId, fieldId: string, value: string | string[]) => void;
  files: File[];
  onFilesChange: (next: File[]) => void;
  extraNote: string;
  onExtraNoteChange: (val: string) => void;
}

export function ServiceBriefSection({
  stepNumber,
  categories,
  values,
  onChange,
  files,
  onFilesChange,
  extraNote,
  onExtraNoteChange,
}: ServiceBriefSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  // Build preview URLs for image files and clean them up when files change
  const previews = useMemo(
    () =>
      files.map((f) => ({
        file: f,
        url: INLINE_IMAGE.test(f.type || ALLOWED_FILE_TYPES[fileExt(f.name)] || "")
          ? URL.createObjectURL(f)
          : null,
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      for (const p of previews) {
        if (p.url) URL.revokeObjectURL(p.url);
      }
    };
  }, [previews]);

  const primarySchema = categories.length === 1 ? BRIEF_SCHEMAS[categories[0]] : null;
  const uploadHint = primarySchema
    ? primarySchema.uploadHint
    : "Lampirkan gambar referensi, skin lama (.png), sketsa, atau dokumen pendukung (maks 3 file).";

  const addFiles = (incoming: FileList | File[]) => {
    setFileError(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const next = [...files];
    for (const f of list) {
      if (next.length >= MAX_CHECKOUT_FILES) {
        setFileError(`Maksimal ${MAX_CHECKOUT_FILES} file referensi di checkout. File tambahan bisa dikirim di chat pesanan.`);
        break;
      }
      const ext = fileExt(f.name);
      if (!ALLOWED_FILE_TYPES[ext]) {
        setFileError(`Format "${f.name}" belum didukung. Gunakan gambar (PNG/JPG/WEBP), PDF, ZIP, atau file Minecraft (.mcpack).`);
        continue;
      }
      if (f.size <= 0) {
        setFileError(`File "${f.name}" kosong.`);
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        setFileError(`"${f.name}" melebihi batas 4 MB. Kompres dulu atau kirim lewat link Google Drive.`);
        continue;
      }
      const dup = next.some((e) => e.name === f.name && e.size === f.size);
      if (!dup) next.push(f);
    }
    onFilesChange(next);
  };

  const removeFile = (idx: number) => {
    setFileError(null);
    onFilesChange(files.filter((_, i) => i !== idx));
  };

  const renderField = (cat: BriefCategoryId, field: BriefFieldDef) => {
    const inputId = briefInputId(cat, field.id);
    const current = values[cat]?.[field.id];
    const spanClass = field.colSpan === 2 ? "sm:col-span-2" : "";

    if (field.kind === "choice") {
      const selected = typeof current === "string" ? current : "";
      return (
        <div key={field.id} className={spanClass}>
          <span id={`${inputId}-label`} className="mb-2 block text-sm font-semibold text-ink">
            {field.label}
            {field.required ? (
              <span className="ml-1 text-redstone" aria-hidden="true">*</span>
            ) : (
              <span className="ml-1 font-normal text-ink-3">(opsional)</span>
            )}
          </span>
          <div
            id={inputId}
            tabIndex={-1}
            role="radiogroup"
            aria-labelledby={`${inputId}-label`}
            className="flex flex-wrap gap-2 outline-none"
          >
            {(field.options ?? []).map((opt) => {
              const active = selected === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange(cat, field.id, opt)}
                  className={`px-slot inline-flex min-h-10 items-center gap-2 px-3.5 py-2 text-left text-sm font-semibold ${
                    active ? "is-selected" : ""
                  }`}
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                      active ? "border-grass-d bg-grass-d" : "border-line-strong bg-panel"
                    }`}
                  >
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          {field.hint && <p className="mt-1.5 text-xs text-ink-3">{field.hint}</p>}
        </div>
      );
    }

    if (field.kind === "multi") {
      const selected = Array.isArray(current) ? current : [];
      const toggle = (opt: string) => {
        const next = selected.includes(opt)
          ? selected.filter((x) => x !== opt)
          : [...selected, opt];
        onChange(cat, field.id, next);
      };
      return (
        <div key={field.id} className={spanClass}>
          <span id={`${inputId}-label`} className="mb-2 block text-sm font-semibold text-ink">
            {field.label}
            {field.required ? (
              <span className="ml-1 text-redstone" aria-hidden="true">*</span>
            ) : (
              <span className="ml-1 font-normal text-ink-3">(opsional)</span>
            )}
            <span className="ml-1.5 text-xs font-normal text-ink-3">(bisa pilih lebih dari 1)</span>
          </span>
          <div
            id={inputId}
            tabIndex={-1}
            role="group"
            aria-labelledby={`${inputId}-label`}
            className="flex flex-wrap gap-2 outline-none"
          >
            {(field.options ?? []).map((opt) => {
              const active = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(opt)}
                  className={`px-slot inline-flex min-h-10 items-center gap-2 px-3 py-1.5 text-sm font-semibold ${
                    active ? "is-selected" : ""
                  }`}
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                      active ? "border-grass-d bg-grass-d text-white" : "border-line-strong bg-panel"
                    }`}
                  >
                    {active && <PixelIcon name="check" size={9} />}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          {field.hint && <p className="mt-1.5 text-xs text-ink-3">{field.hint}</p>}
        </div>
      );
    }

    if (field.kind === "textarea") {
      const str = typeof current === "string" ? current : "";
      return (
        <div key={field.id} className={spanClass}>
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
            {field.label}
            {field.required ? (
              <span className="ml-1 text-redstone" aria-hidden="true">*</span>
            ) : (
              <span className="ml-1 font-normal text-ink-3">(opsional)</span>
            )}
          </label>
          <textarea
            id={inputId}
            rows={4}
            maxLength={1200}
            value={str}
            onChange={(e) => onChange(cat, field.id, e.target.value)}
            placeholder={field.placeholder}
            className="px-input min-h-28"
          />
          {field.hint && <p className="mt-1 text-xs text-ink-3">{field.hint}</p>}
        </div>
      );
    }

    const str = typeof current === "string" ? current : "";
    return (
      <div key={field.id} className={spanClass}>
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
          {field.label}
          {field.required ? (
            <span className="ml-1 text-redstone" aria-hidden="true">*</span>
          ) : (
            <span className="ml-1 font-normal text-ink-3">(opsional)</span>
          )}
        </label>
        <input
          id={inputId}
          type="text"
          maxLength={240}
          value={str}
          onChange={(e) => onChange(cat, field.id, e.target.value)}
          placeholder={field.placeholder}
          className="px-input"
        />
        {field.hint && <p className="mt-1 text-xs text-ink-3">{field.hint}</p>}
      </div>
    );
  };

  return (
    <section className="px-panel p-5 md:p-7" aria-labelledby="co-brief">
      <div className="mb-5 flex items-start gap-3">
        <span className="px-slot grid h-10 w-10 shrink-0 place-items-center font-pixel text-xl">
          {stepNumber}
        </span>
        <div className="min-w-0">
          <h2 id="co-brief" className="font-pixel text-2xl leading-tight text-ink">
            {primarySchema ? primarySchema.title : "Detail brief pesanan"}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {primarySchema
              ? primarySchema.subtitle
              : "Isi detail tiap jasa yang kamu pesan supaya pengerjaan langsung akurat."}
          </p>
        </div>
      </div>

      <div className="space-y-7">
        {categories.map((cat, idx) => {
          const schema = BRIEF_SCHEMAS[cat];
          return (
            <div key={cat} className={idx > 0 ? "border-t border-border pt-6" : ""}>
              {categories.length > 1 && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="px-chip bg-sky-l text-grass-d border-grass-d/30">
                    {schema.badge}
                  </span>
                  <span className="text-sm font-bold text-ink">{schema.title}</span>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {schema.fields.map((field) => renderField(cat, field))}
              </div>
            </div>
          );
        })}

        {/* Direct Reference File Upload (uploaded right after order creation via existing buyer endpoint) */}
        <div className="border-t border-border pt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="co-ref-files" className="text-sm font-semibold text-ink">
              Upload gambar / file referensi{" "}
              <span className="font-normal text-ink-3">(opsional, maks {MAX_CHECKOUT_FILES} file)</span>
            </label>
            <span className="text-xs font-medium text-ink-3">Maks 4 MB / file</span>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-ink-2">{uploadHint}</p>

          <input
            ref={fileInputRef}
            id="co-ref-files"
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
              dragging
                ? "border-grass-d bg-sky-l/70"
                : "border-line-strong bg-cream/40 hover:border-grass-d/70"
            }`}
          >
            <p className="text-sm font-semibold text-ink">
              {files.length >= MAX_CHECKOUT_FILES
                ? `Sudah ${MAX_CHECKOUT_FILES} file terlampir`
                : "Tarik file ke sini atau pilih dari perangkat"}
            </p>
            <p className="text-xs text-ink-3">
              PNG, JPG, WEBP, PDF, ZIP, .mcpack, .mcworld
            </p>
            <button
              type="button"
              disabled={files.length >= MAX_CHECKOUT_FILES}
              onClick={() => fileInputRef.current?.click()}
              className="px-btn px-btn-cream px-btn-sm mt-1"
            >
              <PixelIcon name="clip" size={13} /> Pilih file referensi
            </button>
          </div>

          {fileError && (
            <p role="alert" className="mt-2.5 flex items-start gap-2 text-xs font-semibold text-redstone">
              <PixelIcon name="alert" size={13} className="mt-0.5 shrink-0" />
              <span>{fileError}</span>
            </p>
          )}

          {previews.length > 0 && (
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              {previews.map(({ file, url }, idx) => (
                <li
                  key={`${file.name}-${file.size}-${idx}`}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-cream/60 p-2"
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={file.name}
                      className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-panel text-ink-2">
                      <PixelIcon name="scroll" size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">{file.name}</p>
                    <p className="text-[11px] text-ink-3">{formatBytes(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Hapus ${file.name}`}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-3 transition hover:bg-redstone-l hover:text-redstone"
                  >
                    <PixelIcon name="close" size={11} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Optional Extra Note */}
        <div className="border-t border-border pt-5">
          <label htmlFor="co-extra-note" className="mb-1.5 block text-sm font-semibold text-ink">
            Catatan tambahan <span className="font-normal text-ink-3">(opsional)</span>
          </label>
          <input
            id="co-extra-note"
            type="text"
            maxLength={500}
            value={extraNote}
            onChange={(e) => onExtraNoteChange(e.target.value)}
            placeholder="Misal: deadline yang diinginkan atau info tambahan lainnya"
            className="px-input"
          />
        </div>
      </div>
    </section>
  );
}
