import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { Card } from "@/components/ui/Card";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { formatMoney } from "@/lib/format";
import type { Role } from "@/types";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage() {
  const [parametres, commandes, devisCount, usersByRole] = await Promise.all([
    getPublicParametres(),
    prisma.commande.findMany({
      select: { montantTotal: true, montantPaye: true, statutProduction: true },
    }),
    prisma.devis.count(),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
  ]);

  const actives = commandes.filter((c) => c.statutProduction !== "ANNULE");
  const caTotal = actives.reduce((s, c) => s + Number(c.montantTotal), 0);
  const encaissements = actives.reduce((s, c) => s + Number(c.montantPaye), 0);
  const soldeRestant = Math.max(0, caTotal - encaissements);

  const roleCounts = new Map<Role, number>(
    usersByRole.map((r) => [r.role, r._count._all]),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-fg-muted">Chiffre d&apos;affaires total</p>
          <p className="text-2xl font-extrabold text-ambre mt-1">
            {formatMoney(caTotal, parametres.devisePrincipale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Total encaissé</p>
          <p className="text-2xl font-extrabold text-emeraude mt-1">
            {formatMoney(encaissements, parametres.devisePrincipale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Solde restant clients</p>
          <p className="text-2xl font-extrabold text-corail mt-1">
            {formatMoney(soldeRestant, parametres.devisePrincipale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Volume devis / commandes</p>
          <p className="text-2xl font-extrabold text-fg mt-1">
            {devisCount} / {commandes.length}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-fg">Répartition des comptes</h2>
          <Link href="/super-admin/utilisateurs" className="text-xs font-semibold text-ambre hover:underline">
            Gérer les habilitations
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(["SUPER_ADMIN", "ADMIN", "MEMBRE", "CLIENT"] as Role[]).map((role) => (
            <div
              key={role}
              className="rounded-xl border border-border bg-bg p-4 flex items-center justify-between"
            >
              <RoleBadge role={role} />
              <span className="text-2xl font-extrabold text-fg">
                {roleCounts.get(role) ?? 0}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/super-admin/menus">
          <Card interactive className="h-full space-y-1.5 border-ambre/40">
            <h3 className="font-bold text-ambre">+ Menus & Plats</h3>
            <p className="text-xs text-fg-muted">
              Ajouter, modifier ou retirer des plats, prix, photos et catégories.
            </p>
          </Card>
        </Link>
        <Link href="/super-admin/utilisateurs">
          <Card interactive className="h-full space-y-1.5">
            <h3 className="font-bold text-fg">Comptes & Rôles</h3>
            <p className="text-xs text-fg-muted">
              Promouvoir, rétrograder, suspendre ou réinitialiser les mots de passe.
            </p>
          </Card>
        </Link>
        <Link href="/super-admin/parametres">
          <Card interactive className="h-full space-y-1.5">
            <h3 className="font-bold text-fg">Paramètres Critiques</h3>
            <p className="text-xs text-fg-muted">
              Devise, taxes, acomptes, contacts WhatsApp/Appel et catalogue complet.
            </p>
          </Card>
        </Link>
        <Link href="/super-admin/operations">
          <Card interactive className="h-full space-y-1.5">
            <h3 className="font-bold text-fg">Audit Opérationnel</h3>
            <p className="text-xs text-fg-muted">
              Supervision intégrale des devis, commandes et transactions encaissées.
            </p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
