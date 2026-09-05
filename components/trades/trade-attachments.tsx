"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, FileText, Trash2, X } from "lucide-react";
import { uploadAttachment, deleteAttachment } from "@/app/(dashboard)/trades/actions";

interface AttachmentItem {
  id: string;
  url: string;
  type: string; // "SCREENSHOT" | "CHART" | "DOCUMENT"
}

export function TradeAttachments({
  tradeId,
  attachments,
}: {
  tradeId: string;
  attachments: AttachmentItem[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, startUpload] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    setUploadError(null);
    const formData = new FormData();
    formData.set("file", file);

    startUpload(async () => {
      const result = await uploadAttachment(tradeId, formData);
      if (!result.success) {
        setUploadError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  async function handleDelete(attachmentId: string) {
    setDeletingId(attachmentId);
    const result = await deleteAttachment(attachmentId);
    setDeletingId(null);
    if (result.success) {
      router.refresh();
    } else {
      setUploadError(result.error);
    }
  }

  return (
    <div className="rounded-card border border-border bg-surface p-6">
      <p className="mb-3 text-xs text-text-secondary">Attachments</p>

      {attachments.length > 0 && (
        <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {attachments.map((a) => (
            <div
              key={a.id}
              className="group relative aspect-square overflow-hidden rounded-control border border-border bg-surface-elevated"
            >
              {a.type === "DOCUMENT" ? (
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full w-full flex-col items-center justify-center gap-1 text-text-secondary hover:text-text-primary"
                >
                  <FileText size={28} />
                  <span className="text-xs">PDF</span>
                </a>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.url}
                  alt="Trade attachment"
                  className="h-full w-full cursor-pointer object-cover"
                  onClick={() => setLightboxUrl(a.url)}
                />
              )}

              <button
                onClick={() => handleDelete(a.id)}
                disabled={deletingId === a.id}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity hover:bg-loss group-hover:opacity-100 disabled:opacity-100"
                aria-label="Delete attachment"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed p-6 text-center transition-colors " +
          (isDragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-text-secondary")
        }
      >
        <UploadCloud size={20} className="text-text-secondary" />
        <p className="text-sm text-text-secondary">
          {isUploading
            ? "Uploading..."
            : "Drop a screenshot or PDF here, or click to browse"}
        </p>
        <p className="text-xs text-text-secondary">PNG, JPEG, WEBP or PDF · max 5MB</p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {uploadError && (
        <p className="mt-2 text-sm text-loss">{uploadError}</p>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-8"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute right-6 top-6 text-white"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close"
          >
            <X size={24} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Trade attachment full size"
            className="max-h-full max-w-full rounded-card object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
