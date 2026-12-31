import { MessageCircle, Phone } from "lucide-react";
import { buildTelUrl, buildWhatsappUrl } from "@/lib/format";
import type { PublicParametres } from "@/types";

interface ContactActionsProps {
  parametres: PublicParametres;
  reference: string;
  labelPrefix?: string;
}

export function ContactActions({
  parametres,
  reference,
  labelPrefix = "le dossier",
}: ContactActionsProps) {
  const message = `Bonjour ${parametres.nomGroupe}, j'ai une question concernant ${labelPrefix} ${reference}.`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={buildWhatsappUrl(parametres.numeroWhatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-xl border border-emeraude/40 bg-emeraude/15 px-3 py-1.5 text-xs font-semibold text-emeraude hover:bg-emeraude hover:text-blanc transition-colors"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </a>
      <a
        href={buildTelUrl(parametres.telephoneContact)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-fg hover:border-emeraude hover:text-emeraude transition-colors"
      >
        <Phone className="h-3.5 w-3.5" />
        Appeler
      </a>
    </div>
  );
}
