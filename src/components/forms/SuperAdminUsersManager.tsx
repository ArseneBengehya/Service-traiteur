"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useToast } from "@/components/ui/Toast";
import { formatDateFr } from "@/lib/format";
import { ROLE_LABELS, type Role } from "@/types";

export interface SuperAdminUserItem {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: Role;
  posteGroupe: string | null;
  entreprise: string | null;
  estActif: boolean;
  createdAt: string;
}

export function SuperAdminUsersManager({
  initialUsers,
  currentUserId,
}: {
  initialUsers: SuperAdminUserItem[];
  currentUserId: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [saving, setSaving] = useState(false);

  // Formulaire création
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [role, setRole] = useState<Role>("ADMIN");
  const [posteGroupe, setPosteGroupe] = useState("");
  const [password, setPassword] = useState("");

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<SuperAdminUserItem | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminUserItem | null>(null);

  const visible =
    roleFilter === "ALL"
      ? initialUsers
      : initialUsers.filter((u) => u.role === roleFilter);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/utilisateurs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prenom,
          nom,
          email,
          telephone,
          role,
          posteGroupe,
          password,
          estActif: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Création impossible.");
      toast.success("Compte créé", `${prenom} ${nom} (${ROLE_LABELS[role]})`);
      setPrenom("");
      setNom("");
      setEmail("");
      setTelephone("");
      setPosteGroupe("");
      setPassword("");
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateUser(
    id: number,
    payload: Record<string, unknown>,
    okMsg: string,
  ) {
    setSaving(true);
    try {
      const res = await fetch(`/api/utilisateurs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mise à jour impossible.");
      toast.success(okMsg);
      router.refresh();
      return true;
    } catch (err) {
      toast.error("Action refusée", err instanceof Error ? err.message : "Veuillez réessayer.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    const ok = await handleUpdateUser(
      resetTarget.id,
      { newPassword },
      "Mot de passe réinitialisé",
    );
    if (ok) {
      setResetTarget(null);
      setNewPassword("");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/utilisateurs/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Suppression impossible.");
      toast.success("Compte supprimé");
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error("Action refusée", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleCreate} className="space-y-4">
          <h2 className="font-bold text-fg">Créer un compte (ADMIN, MEMBRE, SUPER_ADMIN ou CLIENT)</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)} required />
            <Input label="Nom" value={nom} onChange={(e) => setNom(e.target.value)} required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input label="Téléphone" value={telephone} onChange={(e) => setTelephone(e.target.value)} required />
            <Select label="Rôle" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="ADMIN">Administrateur</option>
              <option value="MEMBRE">Membre</option>
              <option value="SUPER_ADMIN">Super Administrateur</option>
              <option value="CLIENT">Client</option>
            </Select>
            <Input label="Poste dans le groupe" value={posteGroupe} onChange={(e) => setPosteGroupe(e.target.value)} />
            <Input label="Mot de passe initial" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" loading={saving}>
            <Plus className="h-4 w-4" />
            Créer le compte
          </Button>
        </form>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-56"
        >
          <option value="ALL">Tous les rôles ({initialUsers.length})</option>
          <option value="SUPER_ADMIN">Super Administrateurs</option>
          <option value="ADMIN">Administrateurs</option>
          <option value="MEMBRE">Membres</option>
          <option value="CLIENT">Clients</option>
        </Select>
      </div>

      <div className="space-y-3">
        {visible.map((u) => {
          const isSelf = u.id === currentUserId;
          return (
            <Card key={u.id} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-fg">
                    {u.prenom} {u.nom}
                  </span>
                  <RoleBadge role={u.role} />
                  <Badge tone={u.estActif ? "emerald" : "coral"}>
                    {u.estActif ? "Actif" : "Suspendu"}
                  </Badge>
                  {isSelf && <Badge tone="neutral">Vous</Badge>}
                </div>
                <p className="text-xs text-fg-muted">
                  {u.email} · {u.telephone}
                  {u.posteGroupe ? ` · ${u.posteGroupe}` : ""} · Créé le{" "}
                  {formatDateFr(u.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={u.role}
                  disabled={saving}
                  onChange={(e) =>
                    void handleUpdateUser(
                      u.id,
                      { role: e.target.value },
                      "Rôle mis à jour",
                    )
                  }
                  className="rounded-xl border border-border-strong bg-bg px-2.5 py-1.5 text-xs font-semibold text-fg cursor-pointer"
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="MEMBRE">MEMBRE</option>
                  <option value="CLIENT">CLIENT</option>
                </select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void handleUpdateUser(
                      u.id,
                      { estActif: !u.estActif },
                      u.estActif ? "Compte suspendu" : "Compte réactivé",
                    )
                  }
                >
                  {u.estActif ? "Suspendre" : "Activer"}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  title="Réinitialiser le mot de passe"
                  onClick={() => setResetTarget(u)}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </Button>

                {!isSelf && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-corail"
                    title="Supprimer le compte"
                    onClick={() => setDeleteTarget(u)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => {
          setResetTarget(null);
          setNewPassword("");
        }}
        title="Réinitialiser le mot de passe"
        subtitle={resetTarget ? `${resetTarget.prenom} ${resetTarget.nom}` : undefined}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <Input
            label="Nouveau mot de passe (min. 8 caractères)"
            type="password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetTarget(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Réinitialiser
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer cet utilisateur ?"
        description={
          deleteTarget
            ? `Supprimer définitivement le compte ${deleteTarget.email} ? (Impossible si lié à des devis/commandes/messages.)`
            : ""
        }
        confirmLabel="Supprimer"
        loading={saving}
      />
    </div>
  );
}
