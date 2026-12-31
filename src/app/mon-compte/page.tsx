import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getPublicParametres } from "@/lib/parametres";
import { MonCompteClient } from "@/components/client/MonCompteClient";
import { Badge } from "@/components/ui/Badge";
import { ROLE_HOME_PATHS } from "@/types";

export const dynamic = "force-dynamic";

export default async function MonComptePage() {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/mon-compte");
  if (user.role !== "CLIENT") redirect(ROLE_HOME_PATHS[user.role]);

  const [parametres, devisRows, commandesRows] = await Promise.all([
    getPublicParametres(),
    prisma.devis.findMany({
      where: { clientId: user.id },
      include: {
        lignes: {
          include: { plat: { select: { id: true, nom: true, uniteMesure: true } } },
        },
        options: { include: { option: { select: { id: true, nom: true } } } },
        commande: { select: { id: true, reference: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.commande.findMany({
      where: { clientId: user.id },
      include: {
        devis: {
          include: {
            lignes: {
              include: { plat: { select: { id: true, nom: true, uniteMesure: true } } },
            },
            options: { include: { option: { select: { id: true, nom: true } } } },
          },
        },
        paiements: { orderBy: { datePaiement: "desc" } },
      },
      orderBy: { dateValidation: "desc" },
    }),
  ]);

  const initialDevis = devisRows.map((d) => ({
    id: d.id,
    reference: d.reference,
    typeEvenement: d.typeEvenement,
    dateEvenement: d.dateEvenement.toISOString(),
    heureLivraison: d.heureLivraison,
    lieuEvenement: d.lieuEvenement,
    adresseNormalisee: d.adresseNormalisee,
    latitude: d.latitude,
    longitude: d.longitude,
    nombreInvites: d.nombreInvites,
    modeCreation: d.modeCreation,
    prixParPlat: d.prixParPlat !== null ? Number(d.prixParPlat) : null,
    elementsDemandes: d.elementsDemandes,
    fruitsDemandes: d.fruitsDemandes,
    resumeIA: d.resumeIA,
    statut: d.statut,
    remise: Number(d.remise),
    totalHT: Number(d.totalHT),
    totalTTC: Number(d.totalTTC),
    notesClient: d.notesClient,
    createdAt: d.createdAt.toISOString(),
    lignes: d.lignes.map((l) => ({
      id: l.id,
      quantite: l.quantite,
      prixUnitaireApplique: Number(l.prixUnitaireApplique),
      sousTotal: Number(l.sousTotal),
      plat: l.plat,
    })),
    options: d.options.map((o) => ({
      id: o.id,
      quantite: o.quantite,
      prixApplique: Number(o.prixApplique),
      sousTotal: Number(o.sousTotal),
      option: o.option,
    })),
    commande: d.commande,
  }));

  const initialCommandes = commandesRows.map((c) => ({
    id: c.id,
    reference: c.reference,
    statutProduction: c.statutProduction,
    statutPaiement: c.statutPaiement,
    montantTotal: Number(c.montantTotal),
    montantPaye: Number(c.montantPaye),
    dateValidation: c.dateValidation.toISOString(),
    devis: {
      reference: c.devis.reference,
      typeEvenement: c.devis.typeEvenement,
      dateEvenement: c.devis.dateEvenement.toISOString(),
      heureLivraison: c.devis.heureLivraison,
      lieuEvenement: c.devis.lieuEvenement,
      adresseNormalisee: c.devis.adresseNormalisee,
      latitude: c.devis.latitude,
      longitude: c.devis.longitude,
      nombreInvites: c.devis.nombreInvites,
      modeCreation: c.devis.modeCreation,
      prixParPlat: c.devis.prixParPlat !== null ? Number(c.devis.prixParPlat) : null,
      elementsDemandes: c.devis.elementsDemandes,
      fruitsDemandes: c.devis.fruitsDemandes,
      resumeIA: c.devis.resumeIA,
      remise: Number(c.devis.remise),
      totalHT: Number(c.devis.totalHT),
      totalTTC: Number(c.devis.totalTTC),
      notesClient: c.devis.notesClient,
      lignes: c.devis.lignes.map((l) => ({
        id: l.id,
        quantite: l.quantite,
        prixUnitaireApplique: Number(l.prixUnitaireApplique),
        sousTotal: Number(l.sousTotal),
        plat: l.plat,
      })),
      options: c.devis.options.map((o) => ({
        id: o.id,
        quantite: o.quantite,
        prixApplique: Number(o.prixApplique),
        sousTotal: Number(o.sousTotal),
        option: o.option,
      })),
    },
    paiements: c.paiements.map((p) => ({
      id: p.id,
      montant: Number(p.montant),
      devise: p.devise,
      methode: p.methode,
      referenceTransaction: p.referenceTransaction,
      typePaiement: p.typePaiement,
      datePaiement: p.datePaiement.toISOString(),
    })),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-1.5">
        <Badge tone="emerald">Espace client</Badge>
        <h1 className="text-3xl font-bold text-fg tracking-tight">
          Bonjour {user.prenom} {user.nom}
        </h1>
        <p className="text-sm text-fg-muted">
          Suivez vos devis, validez vos commandes, versez vos acomptes et téléchargez vos factures PDF.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-fg-muted">Chargement...</p>}>
        <MonCompteClient
          user={user}
          parametres={parametres}
          initialDevis={initialDevis}
          initialCommandes={initialCommandes}
        />
      </Suspense>
    </div>
  );
}
