import type { Prisma, StatutPaiement, TypeTarification } from "@prisma/client";
import { HttpError } from "@/lib/http";

export interface PricedLineInput {
  platId: number;
  nom: string;
  prixUnitaire: number;
  minCommande: number;
  estDisponible: boolean;
  quantite: number;
}

export interface PricedLineResult {
  platId: number;
  quantite: number;
  prixUnitaireApplique: number;
  sousTotal: number;
}

export interface PricedOptionInput {
  optionId: number;
  nom: string;
  typeTarification: TypeTarification;
  prix: number;
  estActif: boolean;
  quantiteDemandee: number;
}

export interface PricedOptionResult {
  optionId: number;
  quantite: number;
  prixApplique: number;
  sousTotal: number;
}

export interface DevisTotalsResult {
  lignes: PricedLineResult[];
  options: PricedOptionResult[];
  sousTotalPlats: number;
  sousTotalOptions: number;
  remise: number;
  totalHT: number;
  montantTaxe: number;
  totalTTC: number;
  montantAcompte: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeDevisTotals(params: {
  lignes: PricedLineInput[];
  options: PricedOptionInput[];
  nombreInvites: number;
  remise?: number;
  tauxTaxe: number;
  tauxAcompteDefaut: number;
}): DevisTotalsResult {
  const { lignes, options, nombreInvites, tauxTaxe, tauxAcompteDefaut } = params;
  const remiseRaw = params.remise ?? 0;

  if (nombreInvites <= 0) {
    throw new HttpError(400, "Le nombre d'invités doit être supérieur à 0.");
  }

  const lignesCalculees: PricedLineResult[] = lignes.map((item) => {
    if (!item.estDisponible) {
      throw new HttpError(400, `Le plat « ${item.nom} » n'est plus disponible.`);
    }
    if (!Number.isInteger(item.quantite) || item.quantite < item.minCommande) {
      throw new HttpError(
        400,
        `Quantité insuffisante pour « ${item.nom} » (minimum requis : ${item.minCommande}).`,
      );
    }
    const prix = roundMoney(item.prixUnitaire);
    const sousTotal = roundMoney(prix * item.quantite);
    return {
      platId: item.platId,
      quantite: item.quantite,
      prixUnitaireApplique: prix,
      sousTotal,
    };
  });

  const optionsCalculees: PricedOptionResult[] = options.map((opt) => {
    if (!opt.estActif) {
      throw new HttpError(400, `Le service « ${opt.nom} » n'est plus actif.`);
    }
    const quantite =
      opt.typeTarification === "FORFAIT"
        ? 1
        : opt.typeTarification === "PAR_INVITE"
          ? nombreInvites
          : opt.quantiteDemandee;

    if (!Number.isInteger(quantite) || quantite <= 0) {
      throw new HttpError(
        400,
        `Quantité invalide pour le service « ${opt.nom} ».`,
      );
    }

    const prix = roundMoney(opt.prix);
    const sousTotal = roundMoney(prix * quantite);
    return {
      optionId: opt.optionId,
      quantite,
      prixApplique: prix,
      sousTotal,
    };
  });

  const sousTotalPlats = roundMoney(
    lignesCalculees.reduce((sum, l) => sum + l.sousTotal, 0),
  );
  const sousTotalOptions = roundMoney(
    optionsCalculees.reduce((sum, o) => sum + o.sousTotal, 0),
  );
  const brutHT = roundMoney(sousTotalPlats + sousTotalOptions);

  if (remiseRaw < 0) {
    throw new HttpError(400, "La remise ne peut pas être négative.");
  }
  const remise = Math.min(roundMoney(remiseRaw), brutHT);
  const totalHT = roundMoney(Math.max(0, brutHT - remise));
  const montantTaxe = roundMoney((totalHT * tauxTaxe) / 100);
  const totalTTC = roundMoney(totalHT + montantTaxe);
  const montantAcompte = roundMoney((totalTTC * tauxAcompteDefaut) / 100);

  return {
    lignes: lignesCalculees,
    options: optionsCalculees,
    sousTotalPlats,
    sousTotalOptions,
    remise,
    totalHT,
    montantTaxe,
    totalTTC,
    montantAcompte,
  };
}

export function computeStatutPaiement(
  montantTotal: number,
  montantPaye: number,
): StatutPaiement {
  if (montantPaye <= 0) return "EN_ATTENTE";
  if (montantPaye + 0.01 >= montantTotal) return "SOLDE_PAYE";
  return "ACOMPTE_VERSE";
}

export async function generateNextReference(
  tx: Prisma.TransactionClient,
  kind: "DEV" | "CMD",
  year = new Date().getUTCFullYear(),
): Promise<string> {
  const prefix = `${kind}-${year}-`;
  const last =
    kind === "DEV"
      ? await tx.devis.findFirst({
          where: { reference: { startsWith: prefix } },
          orderBy: { reference: "desc" },
          select: { reference: true },
        })
      : await tx.commande.findFirst({
          where: { reference: { startsWith: prefix } },
          orderBy: { reference: "desc" },
          select: { reference: true },
        });

  const lastSeq = last ? Number.parseInt(last.reference.slice(prefix.length), 10) : 0;
  const nextSeq = Number.isFinite(lastSeq) ? lastSeq + 1 : 1;
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}
