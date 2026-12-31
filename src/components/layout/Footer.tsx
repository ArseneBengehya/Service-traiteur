import Link from "next/link";
import { ChefHat, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { PublicParametres } from "@/types";
import { buildMailtoUrl, buildTelUrl, buildWhatsappUrl } from "@/lib/format";

export function Footer({ parametres }: { parametres: PublicParametres }) {
  const whatsappUrl = buildWhatsappUrl(
    parametres.numeroWhatsapp,
    `Bonjour ${parametres.nomGroupe}, je souhaite obtenir des informations sur vos prestations traiteur.`,
  );

  return (
    <footer className="border-t border-border bg-surface mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-fg">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ambre text-blanc">
                <ChefHat className="h-5 w-5" />
              </span>
              <span className="text-lg">{parametres.nomGroupe}</span>
            </div>
            <p className="text-sm text-fg-muted max-w-sm leading-relaxed">
              {parametres.slogan}
            </p>
            <p className="text-xs text-fg-muted">
              Acompte de réservation par défaut : {parametres.tauxAcompteDefaut}% · Devise :{" "}
              {parametres.devisePrincipale}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-fg uppercase tracking-wider">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm text-fg-muted">
              <li>
                <Link href="/" className="hover:text-ambre transition-colors">
                  Accueil
                </Link>
              </li>
              <li>
                <Link href="/menus" className="hover:text-ambre transition-colors">
                  Nos menus & formules
                </Link>
              </li>
              <li>
                <Link href="/devis" className="hover:text-ambre transition-colors">
                  Simulateur de devis
                </Link>
              </li>
              <li>
                <Link href="/connexion" className="hover:text-ambre transition-colors">
                  Espace client & équipe
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-fg uppercase tracking-wider">
              Contact direct
            </h3>
            <ul className="space-y-2.5 text-sm text-fg-muted">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-ambre shrink-0" />
                <span>{parametres.adresseBase}</span>
              </li>
              <li>
                <a
                  href={buildTelUrl(parametres.telephoneContact)}
                  className="flex items-center gap-2 hover:text-emeraude transition-colors"
                >
                  <Phone className="h-4 w-4 text-emeraude shrink-0" />
                  <span>{parametres.telephoneContact}</span>
                </a>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-emeraude transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-emeraude shrink-0" />
                  <span>Discuter sur WhatsApp</span>
                </a>
              </li>
              <li>
                <a
                  href={buildMailtoUrl(parametres.emailContact)}
                  className="flex items-center gap-2 hover:text-ambre transition-colors"
                >
                  <Mail className="h-4 w-4 text-ambre shrink-0" />
                  <span>{parametres.emailContact}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-fg-muted">
          <p>
            © {new Date().getFullYear()} {parametres.nomGroupe}. Tous droits réservés.
          </p>
          <p>Service traiteur & événementiel sur mesure</p>
        </div>
      </div>
    </footer>
  );
}
