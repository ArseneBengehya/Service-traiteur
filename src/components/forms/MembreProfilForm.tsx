"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useToast } from "@/components/ui/Toast";
import { ImageUploader } from "@/components/forms/ImageUploader";
import type { SessionUser } from "@/types";

export function MembreProfilForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const toast = useToast();
  const [prenom, setPrenom] = useState(user.prenom);
  const [nom, setNom] = useState(user.nom);
  const [telephone, setTelephone] = useState(user.telephone);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prenom,
          nom,
          telephone,
          avatarUrl,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mise à jour impossible.");
      toast.success("Profil mis à jour");
      setCurrentPassword("");
      setNewPassword("");
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-xl space-y-6">
      <div className="flex items-center gap-4 pb-4 border-b border-border">
        <Avatar prenom={prenom} nom={nom} avatarUrl={avatarUrl || null} size="lg" />
        <div className="space-y-1">
          <p className="font-bold text-fg text-lg">
            {prenom} {nom}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={user.role} />
            {user.posteGroupe && (
              <span className="text-xs text-fg-muted">{user.posteGroupe}</span>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            id="mp-prenom"
            label="Prénom"
            value={prenom}
            onChange={(e) => setPrenom(e.target.value)}
            required
          />
          <Input
            id="mp-nom"
            label="Nom"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
          />
        </div>
        <Input
          id="mp-tel"
          label="Téléphone"
          value={telephone}
          onChange={(e) => setTelephone(e.target.value)}
          required
        />
        <ImageUploader
          label="Photo de profil / avatar (optionnel)"
          value={avatarUrl}
          onChange={setAvatarUrl}
          purpose="avatar"
        />

        <div className="pt-3 border-t border-border space-y-3">
          <p className="text-sm font-semibold text-fg">
            Modifier mon mot de passe (optionnel)
          </p>
          <Input
            id="mp-cur"
            label="Mot de passe actuel"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            id="mp-new"
            label="Nouveau mot de passe"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <Button type="submit" variant="primary" loading={saving}>
          Enregistrer mon profil
        </Button>
      </form>
    </Card>
  );
}
