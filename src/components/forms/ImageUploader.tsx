"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { DishImage } from "@/components/client/DishImage";
import { cn } from "@/lib/format";

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  purpose: "plat" | "avatar";
}

export function ImageUploader({
  label = "Image",
  value,
  onChange,
  purpose,
}: ImageUploaderProps) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const isAvatar = purpose === "avatar";

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", purpose);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Échec de l'importation.");
      }

      onChange(json.url);
      toast.success("Image importée", "Pensez à enregistrer vos modifications.");
    } catch (err) {
      toast.error(
        "Upload impossible",
        err instanceof Error ? err.message : "Veuillez réessayer.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2">
      {label && <p className="text-sm font-medium text-fg">{label}</p>}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-border-strong bg-surface p-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          aria-label={`Choisir ${label.toLowerCase()} depuis l'appareil`}
          className={cn(
            "group relative shrink-0 overflow-hidden border border-border cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50",
            isAvatar ? "h-20 w-20 rounded-full" : "h-24 w-32 rounded-xl",
          )}
        >
          <DishImage
            src={value}
            alt={label}
            className="h-full w-full"
            iconSize="sm"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-noir/45 opacity-0 group-hover:opacity-100 transition-opacity">
            <Upload className="h-5 w-5 text-blanc" />
          </span>
        </button>

        <div className="flex-1 min-w-[200px] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              {value ? "Changer l'image" : "Choisir depuis l'appareil"}
            </Button>

            {value && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-corail border-corail/40 hover:border-corail"
                onClick={() => onChange("")}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Retirer
              </Button>
            )}
          </div>
          <p className="text-xs text-fg-muted">
            Ouvre le gestionnaire de fichiers · JPG, PNG, WebP ou GIF (5 Mo max).
          </p>
        </div>
      </div>
    </div>
  );
}
