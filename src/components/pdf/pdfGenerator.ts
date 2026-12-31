import { jsPDF } from "jspdf";
import { formatDateFr, formatMoney } from "@/lib/format";
import {
  METHODE_PAIEMENT_LABELS,
  STATUT_DEVIS_LABELS,
  STATUT_PAIEMENT_LABELS,
  STATUT_PRODUCTION_LABELS,
  TYPE_PAIEMENT_LABELS,
  type MethodePaiement,
  type PublicParametres,
  type StatutDevis,
  type StatutPaiement,
  type StatutProduction,
  type TypePaiement,
} from "@/types";

export interface PdfDevisPayload {
  kind: "DEVIS" | "COMMANDE" | "FACTURE";
  reference: string;
  dateDocument: string | Date;
  statutLabel?: string;
  statutDevis?: StatutDevis;
  statutProduction?: StatutProduction;
  statutPaiement?: StatutPaiement;
  typeEvenement: string;
  dateEvenement: string | Date;
  heureLivraison: string;
  lieuEvenement: string;
  nombreInvites: number;
  client: {
    nom: string;
    prenom: string;
    email?: string;
    telephone: string;
    entreprise?: string | null;
  };
  lignes: Array<{
    nom: string;
    uniteMesure: string;
    quantite: number;
    prixUnitaireApplique: number;
    sousTotal: number;
  }>;
  options: Array<{
    nom: string;
    quantite: number;
    prixApplique: number;
    sousTotal: number;
  }>;
  remise: number;
  totalHT: number;
  totalTTC: number;
  montantPaye?: number;
  notesClient?: string;
  paiements?: Array<{
    montant: number;
    devise: string;
    methode: MethodePaiement;
    referenceTransaction: string;
    typePaiement: TypePaiement;
    datePaiement: string | Date;
  }>;
}

// Palette stricte : #0B0D10 (11,13,16), #FFFFFF (255,255,255), #D97706 (217,119,6), #10B981 (16,185,129)
const NOIR: [number, number, number] = [11, 13, 16];
const BLANC: [number, number, number] = [255, 255, 255];
const AMBRE: [number, number, number] = [217, 119, 6];
const EMERAUDE: [number, number, number] = [16, 185, 129];

export function downloadDocumentPdf(
  docData: PdfDevisPayload,
  parametres: PublicParametres,
): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const devise = parametres.devisePrincipale;

  // En-tête Noir Profond + accent Ambre
  doc.setFillColor(...NOIR);
  doc.rect(0, 0, pageWidth, 34, "F");
  doc.setFillColor(...AMBRE);
  doc.rect(0, 34, pageWidth, 2, "F");

  doc.setTextColor(...BLANC);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(parametres.nomGroupe, margin, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(parametres.slogan, margin, 22);
  doc.text(
    `${parametres.adresseBase} · ${parametres.telephoneContact} · ${parametres.emailContact}`,
    margin,
    28,
  );

  const kindTitle =
    docData.kind === "FACTURE"
      ? "FACTURE"
      : docData.kind === "COMMANDE"
        ? "RÉCAPITULATIF COMMANDE"
        : "DEVIS";

  doc.setTextColor(...AMBRE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(kindTitle, pageWidth - margin, 15, { align: "right" });
  doc.setTextColor(...BLANC);
  doc.setFontSize(10);
  doc.text(docData.reference, pageWidth - margin, 22, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Émis le ${formatDateFr(docData.dateDocument)}`, pageWidth - margin, 28, {
    align: "right",
  });

  // Blocs Client & Événement
  let y = 46;
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.3);

  doc.setTextColor(...NOIR);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("CLIENT", margin, y);
  doc.text("ÉVÉNEMENT", pageWidth / 2 + 4, y);

  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${docData.client.prenom} ${docData.client.nom}`, margin, y);
  doc.text(`Type : ${docData.typeEvenement}`, pageWidth / 2 + 4, y);

  y += 5;
  if (docData.client.entreprise) {
    doc.text(docData.client.entreprise, margin, y);
  }
  doc.text(
    `Date : ${formatDateFr(docData.dateEvenement)} à ${docData.heureLivraison}`,
    pageWidth / 2 + 4,
    y,
  );

  y += 5;
  doc.text(`Tél : ${docData.client.telephone}`, margin, y);
  doc.text(`Lieu : ${docData.lieuEvenement}`, pageWidth / 2 + 4, y, {
    maxWidth: contentWidth / 2 - 4,
  });

  y += 5;
  if (docData.client.email) {
    doc.text(`Email : ${docData.client.email}`, margin, y);
  }
  doc.text(`Invités : ${docData.nombreInvites}`, pageWidth / 2 + 4, y);

  // Badge de statut
  const statusText = docData.statutLabel
    ? docData.statutLabel
    : docData.statutProduction
      ? `Production : ${STATUT_PRODUCTION_LABELS[docData.statutProduction]}`
      : docData.statutDevis
        ? `Statut : ${STATUT_DEVIS_LABELS[docData.statutDevis]}`
        : "";
  if (statusText) {
    y += 7;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...AMBRE);
    doc.text(statusText, margin, y);
    if (docData.statutPaiement) {
      doc.setTextColor(...(docData.statutPaiement === "SOLDE_PAYE" ? EMERAUDE : AMBRE));
      doc.text(
        `Paiement : ${STATUT_PAIEMENT_LABELS[docData.statutPaiement]}`,
        pageWidth / 2 + 4,
        y,
      );
    }
  }

  // Table des plats
  const drawTableHeader = (title: string, startY: number): number => {
    let posY = startY;
    if (posY > 250) {
      doc.addPage();
      posY = 20;
    }
    doc.setFillColor(...NOIR);
    doc.rect(margin, posY, contentWidth, 7, "F");
    doc.setTextColor(...BLANC);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(title, margin + 2, posY + 4.8);
    doc.text("Qté", margin + 108, posY + 4.8, { align: "right" });
    doc.text("P.U.", margin + 140, posY + 4.8, { align: "right" });
    doc.text("Sous-total", pageWidth - margin - 2, posY + 4.8, { align: "right" });
    return posY + 11;
  };

  y += 10;
  y = drawTableHeader("PLATS SÉLECTIONNÉS", y);

  doc.setTextColor(...NOIR);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (const line of docData.lignes) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text(`${line.nom} (${line.uniteMesure})`, margin + 2, y, { maxWidth: 92 });
    doc.text(String(line.quantite), margin + 108, y, { align: "right" });
    doc.text(formatMoney(line.prixUnitaireApplique, devise), margin + 140, y, {
      align: "right",
    });
    doc.text(formatMoney(line.sousTotal, devise), pageWidth - margin - 2, y, {
      align: "right",
    });
    y += 6.5;
  }

  // Table des services
  if (docData.options.length > 0) {
    y += 4;
    y = drawTableHeader("OPTIONS & SERVICES", y);
    doc.setTextColor(...NOIR);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    for (const opt of docData.options) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(opt.nom, margin + 2, y, { maxWidth: 92 });
      doc.text(String(opt.quantite), margin + 108, y, { align: "right" });
      doc.text(formatMoney(opt.prixApplique, devise), margin + 140, y, {
        align: "right",
      });
      doc.text(formatMoney(opt.sousTotal, devise), pageWidth - margin - 2, y, {
        align: "right",
      });
      y += 6.5;
    }
  }

  // Totaux
  y += 6;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }
  const boxX = pageWidth - margin - 78;
  doc.setDrawColor(...AMBRE);
  doc.setLineWidth(0.4);
  doc.line(boxX, y, pageWidth - margin, y);
  y += 6;

  doc.setTextColor(...NOIR);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  if (docData.remise > 0) {
    doc.text("Remise appliquée", boxX, y);
    doc.text(`- ${formatMoney(docData.remise, devise)}`, pageWidth - margin, y, {
      align: "right",
    });
    y += 5.5;
  }

  doc.text("Total HT", boxX, y);
  doc.text(formatMoney(docData.totalHT, devise), pageWidth - margin, y, {
    align: "right",
  });
  y += 5.5;

  const taxAmount = Math.max(0, docData.totalTTC - docData.totalHT);
  doc.text(`Taxe (${parametres.tauxTaxe}%)`, boxX, y);
  doc.text(formatMoney(taxAmount, devise), pageWidth - margin, y, {
    align: "right",
  });
  y += 7;

  doc.setFillColor(...AMBRE);
  doc.rect(boxX - 2, y - 5, 80, 9, "F");
  doc.setTextColor(...BLANC);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("TOTAL TTC", boxX + 1, y + 1);
  doc.text(formatMoney(docData.totalTTC, devise), pageWidth - margin - 1, y + 1, {
    align: "right",
  });
  y += 10;

  if (docData.montantPaye !== undefined) {
    const restant = Math.max(0, docData.totalTTC - docData.montantPaye);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...EMERAUDE);
    doc.text("Déjà payé", boxX, y);
    doc.text(formatMoney(docData.montantPaye, devise), pageWidth - margin, y, {
      align: "right",
    });
    y += 5.5;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...NOIR);
    doc.text("Solde restant", boxX, y);
    doc.text(formatMoney(restant, devise), pageWidth - margin, y, {
      align: "right",
    });
    y += 6;
  } else {
    const acompte = Math.round((docData.totalTTC * parametres.tauxAcompteDefaut) / 100);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...NOIR);
    doc.text(
      `Acompte indicatif (${parametres.tauxAcompteDefaut}%)`,
      boxX,
      y,
    );
    doc.text(formatMoney(acompte, devise), pageWidth - margin, y, { align: "right" });
    y += 6;
  }

  // Historique des paiements si présent
  if (docData.paiements && docData.paiements.length > 0) {
    y += 4;
    if (y > 255) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...EMERAUDE);
    doc.text("HISTORIQUE DES PAIEMENTS", margin, y);
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...NOIR);
    for (const p of docData.paiements) {
      doc.text(
        `${formatDateFr(p.datePaiement)} · ${TYPE_PAIEMENT_LABELS[p.typePaiement]} · ${METHODE_PAIEMENT_LABELS[p.methode]} (${p.referenceTransaction})`,
        margin,
        y,
      );
      doc.text(formatMoney(p.montant, p.devise), pageWidth - margin, y, {
        align: "right",
      });
      y += 5;
    }
  }

  // Notes & conditions générales
  if (docData.notesClient) {
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...NOIR);
    doc.text("Notes client :", margin, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(docData.notesClient, margin, y, { maxWidth: contentWidth });
    y += 8;
  }

  const footerY = 276;
  doc.setDrawColor(210, 210, 210);
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...NOIR);
  doc.text(parametres.conditionsGenerales, margin, footerY, {
    maxWidth: contentWidth,
  });

  doc.save(`${docData.kind.toLowerCase()}-${docData.reference}.pdf`);
}
