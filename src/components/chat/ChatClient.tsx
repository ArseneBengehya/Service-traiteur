"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Hash,
  Lock,
  Pin,
  RefreshCw,
  Send,
  Tag,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/Modal";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useToast } from "@/components/ui/Toast";
import { cn, formatDateFr } from "@/lib/format";
import { CANAL_CHAT_LABELS, type CanalChat, type Role, type SessionUser } from "@/types";

export interface ChatMessageItem {
  id: number;
  auteurId: number;
  canal: CanalChat;
  contenu: string;
  referenceCommande: string | null;
  estEpingle: boolean;
  createdAt: string;
  auteur: {
    id: number;
    nom: string;
    prenom: string;
    role: Role;
    posteGroupe: string | null;
    avatarUrl: string | null;
  };
}

interface ChatClientProps {
  user: SessionUser;
  initialMessages: ChatMessageItem[];
  commandeRefs: string[];
}

const CANAUX: Array<{ id: CanalChat; label: string; desc: string }> = [
  { id: "GENERAL", label: "#general", desc: "Coordination quotidienne du groupe" },
  { id: "CUISINE_LOGISTIQUE", label: "#cuisine-logistique", desc: "Préparations, courses, livraisons et matériel" },
  { id: "ANNONCES", label: "#annonces", desc: "Messages officiels de la direction" },
];

export function ChatClient({
  user,
  initialMessages,
  commandeRefs,
}: ChatClientProps) {
  const toast = useToast();
  const [canal, setCanal] = useState<CanalChat>("GENERAL");
  const [messages, setMessages] = useState<ChatMessageItem[]>(initialMessages);
  const [contenu, setContenu] = useState("");
  const [referenceCommande, setReferenceCommande] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ChatMessageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isModerator = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  const canPost = canal !== "ANNONCES" || isModerator;

  const fetchMessages = useCallback(
    async (targetCanal: CanalChat, silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/chat?canal=${targetCanal}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        setMessages(json.messages ?? []);
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [],
  );

  // Polling léger toutes les 6 secondes
  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchMessages(canal, true);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [canal, fetchMessages]);

  function handleSelectCanal(nextCanal: CanalChat) {
    setCanal(nextCanal);
    void fetchMessages(nextCanal);
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!contenu.trim() || !canPost) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canal,
          contenu: contenu.trim(),
          referenceCommande: referenceCommande.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Envoi impossible.");
      setMessages((prev) => [...prev, json.message]);
      setContenu("");
      setReferenceCommande("");
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSending(false);
    }
  }

  async function handleTogglePin(msg: ChatMessageItem) {
    try {
      const res = await fetch(`/api/chat/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estEpingle: !msg.estEpingle }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action impossible.");
      setMessages((prev) =>
        prev
          .map((m) => (m.id === msg.id ? json.message : m))
          .sort((a, b) => Number(b.estEpingle) - Number(a.estEpingle) || a.createdAt.localeCompare(b.createdAt)),
      );
      toast.success(json.message.estEpingle ? "Message épinglé" : "Message désépinglé");
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/chat/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Suppression impossible.");
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast.success("Message supprimé");
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setDeleting(false);
    }
  }

  const visibleMessages = messages.filter((m) => m.canal === canal);

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Canaux */}
      <Card className="p-4 space-y-2 self-start">
        <p className="text-xs font-bold uppercase tracking-wider text-fg-muted px-2 pb-1">
          Canaux d&apos;équipe
        </p>
        {CANAUX.map((c) => {
          const active = canal === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleSelectCanal(c.id)}
              className={cn(
                "w-full text-left rounded-xl px-3 py-2.5 border transition-colors cursor-pointer",
                active
                  ? "bg-ambre/15 border-ambre/40 text-ambre"
                  : "bg-transparent border-transparent text-fg hover:bg-surface",
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <Hash className="h-4 w-4 shrink-0" />
                {c.label.slice(1)}
                {c.id === "ANNONCES" && !isModerator && (
                  <Lock className="h-3 w-3 ml-auto text-fg-muted" />
                )}
              </span>
              <span className="block text-[11px] text-fg-muted mt-0.5">{c.desc}</span>
            </button>
          );
        })}
      </Card>

      {/* Fenêtre de messages */}
      <Card elevated className="p-0 overflow-hidden flex flex-col min-h-[580px]">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 bg-surface">
          <div>
            <h2 className="text-base font-bold text-fg">
              {CANAL_CHAT_LABELS[canal]}
            </h2>
            <p className="text-xs text-fg-muted">
              {CANAUX.find((c) => c.id === canal)?.desc}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchMessages(canal)}
            loading={refreshing}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[480px]">
          {visibleMessages.length === 0 ? (
            <p className="text-sm text-fg-muted text-center py-12">
              Aucun message dans ce canal pour le moment.
            </p>
          ) : (
            visibleMessages.map((msg) => {
              const isMine = msg.auteurId === user.id;
              const canDelete = isMine || isModerator;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3",
                    isMine ? "flex-row-reverse" : "flex-row",
                  )}
                >
                  <Avatar
                    prenom={msg.auteur.prenom}
                    nom={msg.auteur.nom}
                    avatarUrl={msg.auteur.avatarUrl}
                    size="sm"
                  />

                  <div
                    className={cn(
                      "max-w-[82%] sm:max-w-[70%] rounded-2xl border px-4 py-3 space-y-1.5",
                      isMine
                        ? "bg-ambre text-blanc border-ambre"
                        : msg.estEpingle
                          ? "bg-surface-elevated border-ambre/50 text-fg"
                          : "bg-surface border-border text-fg",
                    )}
                  >
                    <div
                      className={cn(
                        "flex flex-wrap items-center gap-2 text-xs",
                        isMine ? "text-blanc/90" : "text-fg-muted",
                      )}
                    >
                      <span className={cn("font-bold", isMine ? "text-blanc" : "text-fg")}>
                        {msg.auteur.prenom} {msg.auteur.nom}
                      </span>
                      {!isMine && <RoleBadge role={msg.auteur.role} />}
                      {msg.auteur.posteGroupe && (
                        <span>· {msg.auteur.posteGroupe}</span>
                      )}
                      {msg.estEpingle && (
                        <Badge tone="amber">
                          <Pin className="h-3 w-3" />
                          Épinglé
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.contenu}
                    </p>

                    <div
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]",
                        isMine ? "text-blanc/80" : "text-fg-muted",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span>{formatDateFr(msg.createdAt, true)}</span>
                        {msg.referenceCommande && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold",
                              isMine
                                ? "bg-blanc/20 text-blanc"
                                : "bg-ambre/15 text-ambre",
                            )}
                          >
                            <Tag className="h-2.5 w-2.5" />
                            {msg.referenceCommande}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {isModerator && (
                          <button
                            type="button"
                            onClick={() => handleTogglePin(msg)}
                            title={msg.estEpingle ? "Désépingler" : "Épingler"}
                            className={cn(
                              "rounded p-1 cursor-pointer transition-colors",
                              isMine
                                ? "hover:bg-blanc/20 text-blanc"
                                : "hover:bg-bg text-fg-muted hover:text-ambre",
                            )}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(msg)}
                            title="Supprimer"
                            className={cn(
                              "rounded p-1 cursor-pointer transition-colors",
                              isMine
                                ? "hover:bg-blanc/20 text-blanc"
                                : "hover:bg-bg text-fg-muted hover:text-corail",
                            )}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Formulaire d'envoi */}
        <div className="border-t border-border bg-surface p-4">
          {!canPost ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-bg py-3 text-xs text-fg-muted">
              <Lock className="h-4 w-4 text-ambre" />
              Lecture seule : seuls les administrateurs et le super administrateur publient dans #annonces.
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={contenu}
                  onChange={(e) => setContenu(e.target.value)}
                  placeholder={`Écrire dans ${CANAL_CHAT_LABELS[canal]}...`}
                  className="flex-1 rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted/70 focus:border-ambre focus:outline-none"
                />
                <input
                  type="text"
                  list="cmd-refs"
                  value={referenceCommande}
                  onChange={(e) => setReferenceCommande(e.target.value)}
                  placeholder="Réf. commande (opt.)"
                  className="sm:w-44 rounded-xl border border-border-strong bg-bg px-3 py-2.5 text-sm text-fg placeholder:text-fg-muted/70 focus:border-ambre focus:outline-none"
                />
                <datalist id="cmd-refs">
                  {commandeRefs.map((ref) => (
                    <option key={ref} value={ref} />
                  ))}
                </datalist>
                <Button type="submit" variant="primary" loading={sending}>
                  <Send className="h-4 w-4" />
                  Envoyer
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Supprimer ce message ?"
        description="Cette action est définitive."
        confirmLabel="Supprimer"
        loading={deleting}
      />
    </div>
  );
}
