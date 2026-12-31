import Link from "next/link";
import { CalendarDays, Lock, MessageSquare, UserCircle2, UtensilsCrossed } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function MembreHomePage() {
  const user = await getSession();
  const [commandesActives, platsCount, servicesCount, messagesCount] = await Promise.all([
    prisma.commande.count({
      where: { statutProduction: { in: ["A_PREPARER", "EN_COURS", "PRET"] } },
    }),
    prisma.plat.count({ where: { estDisponible: true } }),
    prisma.optionService.count({ where: { estActif: true } }),
    prisma.messageChat.count(),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-4 flex items-center gap-3">
        <Lock className="h-5 w-5 text-ambre shrink-0" />
        <p className="text-sm text-fg-muted">
          Bienvenue <strong className="text-fg">{user?.prenom}</strong>. Les menus, tarifs,
          options et paramètres sont affichés en <strong className="text-fg">lecture seule</strong>{" "}
          (définis par l&apos;administration).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-fg-muted">Commandes actives</p>
          <p className="text-3xl font-extrabold text-ambre mt-1">{commandesActives}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Plats au catalogue</p>
          <p className="text-3xl font-extrabold text-fg mt-1">{platsCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Services configurés</p>
          <p className="text-3xl font-extrabold text-fg mt-1">{servicesCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Messages d&apos;équipe</p>
          <p className="text-3xl font-extrabold text-emeraude mt-1">{messagesCount}</p>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/membre/configurations">
          <Card interactive className="space-y-2 h-full">
            <div className="flex items-center justify-between">
              <UtensilsCrossed className="h-5 w-5 text-ambre" />
              <Badge tone="neutral">Lecture seule</Badge>
            </div>
            <h2 className="font-bold text-fg">Configurations du groupe</h2>
            <p className="text-sm text-fg-muted">
              Consultez les catégories, plats, prix unitaires, options et dates bloquées.
            </p>
          </Card>
        </Link>

        <Link href="/membre/planning">
          <Card interactive className="space-y-2 h-full">
            <CalendarDays className="h-5 w-5 text-emeraude" />
            <h2 className="font-bold text-fg">Planning & commandes</h2>
            <p className="text-sm text-fg-muted">
              Préparez le terrain avec les quantités de plats et la logistique des événements à venir.
            </p>
          </Card>
        </Link>

        <Link href="/chat">
          <Card interactive className="space-y-2 h-full">
            <MessageSquare className="h-5 w-5 text-ambre" />
            <h2 className="font-bold text-fg">Chat d&apos;équipe</h2>
            <p className="text-sm text-fg-muted">
              Coordonnez-vous avec la cuisine, la logistique et l&apos;administration.
            </p>
          </Card>
        </Link>

        <Link href="/membre/profil">
          <Card interactive className="space-y-2 h-full">
            <UserCircle2 className="h-5 w-5 text-emeraude" />
            <h2 className="font-bold text-fg">Mon profil</h2>
            <p className="text-sm text-fg-muted">
              Seule zone modifiable : mettez à jour votre nom, téléphone, avatar et mot de passe.
            </p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
