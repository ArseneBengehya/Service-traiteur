"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  X,
} from "lucide-react";
import {
  buildMailtoUrl,
  buildSmsUrl,
  buildTelUrl,
  buildWhatsappUrl,
} from "@/lib/format";
import type { PublicParametres } from "@/types";

interface DirectContactWidgetProps {
  parametres: PublicParametres;
  referenceContext?: string;
}

const HIDDEN_PREFIXES = ["/admin", "/super-admin", "/membre", "/chat"];

export function DirectContactWidget({
  parametres,
  referenceContext,
}: DirectContactWidgetProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Masquer sur les espaces internes d'équipe (qui utilisent le chat interne)
  const shouldHide = HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (shouldHide) return null;

  const contextualMessage = referenceContext
    ? `Bonjour ${parametres.nomGroupe}, je vous contacte au sujet de la référence ${referenceContext}.`
    : pathname.startsWith("/devis")
      ? `Bonjour ${parametres.nomGroupe}, j'ai une question concernant mon estimation de devis.`
      : `Bonjour ${parametres.nomGroupe}, je souhaite être accompagné pour mon événement.`;

  return (
    <div className="fixed bottom-5 left-5 z-40">
      {open && (
        <div className="mb-3 w-72 rounded-2xl border border-border-strong bg-bg shadow-2xl overflow-hidden">
          <div className="bg-emeraude px-4 py-3 text-blanc flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">Contact direct client</p>
              <p className="text-xs opacity-90">{parametres.nomGroupe}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu de contact"
              className="rounded-lg p-1 hover:bg-blanc/20 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-2">
            <a
              href={buildWhatsappUrl(parametres.numeroWhatsapp, contextualMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-emeraude/40 bg-emeraude/10 px-3.5 py-2.5 text-sm font-semibold text-emeraude hover:bg-emeraude hover:text-blanc transition-colors"
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span>Discuter sur WhatsApp</span>
            </a>

            <a
              href={buildTelUrl(parametres.telephoneContact)}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-fg hover:border-emeraude transition-colors"
            >
              <Phone className="h-4 w-4 text-emeraude shrink-0" />
              <div className="min-w-0">
                <p className="leading-tight">Appeler maintenant</p>
                <p className="text-xs text-fg-muted">{parametres.telephoneContact}</p>
              </div>
            </a>

            <a
              href={buildSmsUrl(parametres.telephoneContact, contextualMessage)}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-fg hover:border-ambre transition-colors"
            >
              <MessageSquareText className="h-4 w-4 text-ambre shrink-0" />
              <span>Envoyer un SMS</span>
            </a>

            <a
              href={buildMailtoUrl(
                parametres.emailContact,
                referenceContext
                  ? `Demande concernant ${referenceContext}`
                  : `Demande d'information - ${parametres.nomGroupe}`,
                contextualMessage,
              )}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-fg hover:border-ambre transition-colors"
            >
              <Mail className="h-4 w-4 text-ambre shrink-0" />
              <span className="truncate">{parametres.emailContact}</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Contacter l'équipe sur WhatsApp ou par téléphone"
        title="Nous contacter (WhatsApp, Appel, SMS, Email)"
        className="flex h-12 w-12 sm:h-12 sm:w-auto items-center justify-center sm:gap-2 rounded-full bg-emeraude sm:px-4 text-blanc shadow-xl hover:bg-emeraude/90 transition-all cursor-pointer font-semibold text-sm opacity-95 hover:opacity-100"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <MessageCircle className="h-5 w-5 shrink-0" />
            <span className="hidden md:inline">Contact</span>
          </>
        )}
      </button>
    </div>
  );
}
