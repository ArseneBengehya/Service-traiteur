import {
  PrismaClient,
  Role,
  CategorieService,
  TypeTarification,
  StatutDevis,
  StatutProduction,
  StatutPaiement,
  MethodePaiement,
  TypePaiement,
  CanalChat,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password!2026", 12);

  // 1. Utilisateurs (hiérarchie stricte à 4 rôles)
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@traiteur.local" },
    update: {},
    create: {
      nom: "Kone",
      prenom: "Mamadou",
      email: "superadmin@traiteur.local",
      telephone: "+2250700000001",
      passwordHash,
      role: Role.SUPER_ADMIN,
      posteGroupe: "Direction générale",
      estActif: true,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@traiteur.local" },
    update: {},
    create: {
      nom: "Traore",
      prenom: "Awa",
      email: "admin@traiteur.local",
      telephone: "+2250700000002",
      passwordHash,
      role: Role.ADMIN,
      posteGroupe: "Responsable opérations",
      estActif: true,
    },
  });

  const chef = await prisma.user.upsert({
    where: { email: "chef@traiteur.local" },
    update: {},
    create: {
      nom: "Yao",
      prenom: "Clarisse",
      email: "chef@traiteur.local",
      telephone: "+2250700000003",
      passwordHash,
      role: Role.MEMBRE,
      posteGroupe: "Chef cuisine",
      estActif: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "logistique@traiteur.local" },
    update: {},
    create: {
      nom: "Bamba",
      prenom: "Ibrahim",
      email: "logistique@traiteur.local",
      telephone: "+2250700000004",
      passwordHash,
      role: Role.MEMBRE,
      posteGroupe: "Logistique",
      estActif: true,
    },
  });

  const client = await prisma.user.upsert({
    where: { email: "client@traiteur.local" },
    update: {},
    create: {
      nom: "Diop",
      prenom: "Sophie",
      email: "client@traiteur.local",
      telephone: "+2250700000005",
      passwordHash,
      role: Role.CLIENT,
      entreprise: "Atelier Horizon",
      estActif: true,
    },
  });

  // 2. Paramètres généraux & contacts directs client (WhatsApp / Appel)
  const tauxTaxe = 16;
  const tauxAcompteDefaut = 40;
  const devisePrincipale = "FC";

  await prisma.parametreGeneral.upsert({
    where: { id: 1 },
    update: {},
    create: {
      nomGroupe: "Étoile Traiteur",
      slogan: "Des saveurs qui rapprochent",
      telephoneContact: "+2250700000010",
      numeroWhatsapp: "2250700000010",
      emailContact: "contact@etoile-traiteur.local",
      adresseBase: "Abidjan, Cocody",
      devisePrincipale,
      tauxAcompteDefaut,
      tauxTaxe,
      conditionsGenerales:
        "Les devis sont valables 7 jours. Un acompte confirme la réservation. Solde payable avant ou à la livraison.",
      updatedById: superAdmin.id,
    },
  });

  // 3. Dates bloquées
  await prisma.dateBloquee.createMany({
    data: [
      { date: new Date("2026-12-25T00:00:00.000Z"), motif: "Congés exceptionnels" },
      { date: new Date("2027-01-01T00:00:00.000Z"), motif: "Jour férié" },
    ],
    skipDuplicates: true,
  });

  // 4. Catégories de plats (idempotent via nom unique)
  const entrees = await prisma.category.upsert({
    where: { nom: "Entrées" },
    update: {},
    create: {
      nom: "Entrées",
      description: "Entrées fraîches et généreuses pour ouvrir le repas",
      ordreAffichage: 1,
      estActive: true,
    },
  });
  const platsChauds = await prisma.category.upsert({
    where: { nom: "Plats chauds" },
    update: {},
    create: {
      nom: "Plats chauds",
      description: "Spécialités chaudes à partager pour tous vos convives",
      ordreAffichage: 2,
      estActive: true,
    },
  });
  const buffetsFroids = await prisma.category.upsert({
    where: { nom: "Buffets froids" },
    update: {},
    create: {
      nom: "Buffets froids",
      description: "Assortiments raffinés prêts à déguster",
      ordreAffichage: 3,
      estActive: true,
    },
  });
  const desserts = await prisma.category.upsert({
    where: { nom: "Desserts" },
    update: {},
    create: {
      nom: "Desserts",
      description: "Finitions sucrées et fruitées pour tous les événements",
      ordreAffichage: 4,
      estActive: true,
    },
  });
  const boissons = await prisma.category.upsert({
    where: { nom: "Boissons" },
    update: {},
    create: {
      nom: "Boissons",
      description: "Jus naturels maison et rafraîchissements",
      ordreAffichage: 5,
      estActive: true,
    },
  });

  // 5. Régimes & allergènes
  const allergeneNames = [
    "Halal",
    "Végétarien",
    "Sans gluten",
    "Arachides",
    "Lactose",
    "Fruits de mer",
  ];
  const allergenes = await Promise.all(
    allergeneNames.map((nom) =>
      prisma.allergene.upsert({ where: { nom }, update: {}, create: { nom } }),
    ),
  );
  const allergeneByName = new Map(allergenes.map((a) => [a.nom, a]));

  // 6. Catalogue de plats (idempotent via @@unique([categoryId, nom]))
  const platAtieke = await prisma.plat.upsert({
    where: { categoryId_nom: { categoryId: entrees.id, nom: "Attiéké royal" } },
    update: {},
    create: {
      categoryId: entrees.id,
      nom: "Attiéké royal",
      description: "Attiéké frais, légumes grillés et sauce maison parfumée",
      prixUnitaire: 4500,
      uniteMesure: "par personne",
      minCommande: 10,
      imageUrl: "/images/atieke-royal.jpg",
      estDisponible: true,
      allergenes: {
        connect: [
          { id: allergeneByName.get("Sans gluten")!.id },
          { id: allergeneByName.get("Végétarien")!.id },
        ],
      },
    },
  });

  const platPoulet = await prisma.plat.upsert({
    where: { categoryId_nom: { categoryId: platsChauds.id, nom: "Poulet yassa" } },
    update: {},
    create: {
      categoryId: platsChauds.id,
      nom: "Poulet yassa",
      description: "Poulet mariné aux oignons, citron vert et riz parfumé",
      prixUnitaire: 6500,
      uniteMesure: "par personne",
      minCommande: 10,
      imageUrl: "/images/poulet-yassa.jpg",
      estDisponible: true,
      allergenes: { connect: [{ id: allergeneByName.get("Halal")!.id }] },
    },
  });

  await prisma.plat.upsert({
    where: { categoryId_nom: { categoryId: buffetsFroids.id, nom: "Plateau cocktail mer & terre" } },
    update: {},
    create: {
      categoryId: buffetsFroids.id,
      nom: "Plateau cocktail mer & terre",
      description: "Assortiment de verrines, brochettes et feuilletés salés",
      prixUnitaire: 35000,
      uniteMesure: "plateau 10 pers.",
      minCommande: 2,
      imageUrl: "/images/plateau-cocktail.jpg",
      estDisponible: true,
      allergenes: {
        connect: [
          { id: allergeneByName.get("Fruits de mer")!.id },
          { id: allergeneByName.get("Lactose")!.id },
        ],
      },
    },
  });

  const platDessert = await prisma.plat.upsert({
    where: { categoryId_nom: { categoryId: desserts.id, nom: "Salade de fruits exotiques" } },
    update: {},
    create: {
      categoryId: desserts.id,
      nom: "Salade de fruits exotiques",
      description: "Mangue, ananas, papaye et menthe fraîche de saison",
      prixUnitaire: 2500,
      uniteMesure: "par personne",
      minCommande: 10,
      imageUrl: "/images/salade-fruits.jpg",
      estDisponible: true,
      allergenes: {
        connect: [
          { id: allergeneByName.get("Végétarien")!.id },
          { id: allergeneByName.get("Sans gluten")!.id },
        ],
      },
    },
  });

  const platJus = await prisma.plat.upsert({
    where: { categoryId_nom: { categoryId: boissons.id, nom: "Fontaine bissap & gingembre" } },
    update: {},
    create: {
      categoryId: boissons.id,
      nom: "Fontaine bissap & gingembre",
      description: "Jus naturels faits maison servis bien frais en fontaine",
      prixUnitaire: 1500,
      uniteMesure: "par personne",
      minCommande: 15,
      imageUrl: "/images/jus-maison.jpg",
      estDisponible: true,
      allergenes: {
        connect: [
          { id: allergeneByName.get("Végétarien")!.id },
          { id: allergeneByName.get("Sans gluten")!.id },
        ],
      },
    },
  });

  // 7. Options & types de services (idempotent via nom unique)
  const optionServeur = await prisma.optionService.upsert({
    where: { nom: "Serveur" },
    update: {},
    create: {
      nom: "Serveur",
      categorieService: CategorieService.PERSONNEL,
      typeTarification: TypeTarification.PAR_UNITE,
      prix: 25000,
      description: "Service sur place par un membre de l'équipe",
      estActif: true,
    },
  });

  await prisma.optionService.upsert({
    where: { nom: "Chef sur place" },
    update: {},
    create: {
      nom: "Chef sur place",
      categorieService: CategorieService.PERSONNEL,
      typeTarification: TypeTarification.FORFAIT,
      prix: 75000,
      description: "Chef présent pendant la prestation pour la finition et le service",
      estActif: true,
    },
  });

  await prisma.optionService.upsert({
    where: { nom: "Location vaisselle" },
    update: {},
    create: {
      nom: "Location vaisselle",
      categorieService: CategorieService.MATERIEL,
      typeTarification: TypeTarification.PAR_INVITE,
      prix: 1500,
      description: "Assiettes, couverts et verres complets par invité",
      estActif: true,
    },
  });

  await prisma.optionService.upsert({
    where: { nom: "Nappage & décoration" },
    update: {},
    create: {
      nom: "Nappage & décoration",
      categorieService: CategorieService.MATERIEL,
      typeTarification: TypeTarification.FORFAIT,
      prix: 60000,
      description: "Mise en place élégante des buffets et nappages",
      estActif: true,
    },
  });

  const optionLivraison = await prisma.optionService.upsert({
    where: { nom: "Livraison" },
    update: {},
    create: {
      nom: "Livraison",
      categorieService: CategorieService.LIVRAISON,
      typeTarification: TypeTarification.FORFAIT,
      prix: 30000,
      description: "Livraison et installation dans le périmètre d'Abidjan",
      estActif: true,
    },
  });

  // 7b. Formules de plat (nombre de nourritures différentes selon le prix par plat)
  await Promise.all([
    prisma.formulePlat.upsert({
      where: { nom: "Formule Essentielle 3$" },
      update: {},
      create: {
        nom: "Formule Essentielle 3$",
        prixParPlat: 3,
        maxNourritures: 4,
        description: "Assiette généreuse avec jusqu'à 4 nourritures différentes au choix.",
        elementsSuggere: "riz, banane, haricot, beignets, frites, légumes",
        estActive: true,
      },
    }),
    prisma.formulePlat.upsert({
      where: { nom: "Formule Classique 5$" },
      update: {},
      create: {
        nom: "Formule Classique 5$",
        prixParPlat: 5,
        maxNourritures: 6,
        description: "Menu complet événementiel avec jusqu'à 6 nourritures différentes.",
        elementsSuggere: "viande, poulet, banane, arachides, frites, riz, mashanza, salade",
        estActive: true,
      },
    }),
    prisma.formulePlat.upsert({
      where: { nom: "Formule Prestige 10$" },
      update: {},
      create: {
        nom: "Formule Prestige 10$",
        prixParPlat: 10,
        maxNourritures: 9,
        description: "Buffet gastronomique incluant viandes nobles, poissons et accompagnements variés.",
        elementsSuggere: "poisson, sambaza, crevettes, viande, poulet, banane, frites, mashanza, jus naturels, dessert",
        estActive: true,
      },
    }),
  ]);

  // 7c. Règles de prix minimum par nourriture
  await Promise.all([
    prisma.regleNourriture.upsert({
      where: { nom: "Viande" },
      update: {},
      create: {
        nom: "Viande",
        prixMinPlat: 5,
        motif: "Viande fraîche sélectionnée disponible à partir de la formule 5$.",
        estActive: true,
      },
    }),
    prisma.regleNourriture.upsert({
      where: { nom: "Poulet" },
      update: {},
      create: {
        nom: "Poulet",
        prixMinPlat: 5,
        motif: "Poulet entier / grillé inclus à partir de la formule 5$.",
        estActive: true,
      },
    }),
    prisma.regleNourriture.upsert({
      where: { nom: "Poisson" },
      update: {},
      create: {
        nom: "Poisson",
        prixMinPlat: 7,
        motif: "Poisson frais disponible à partir d'un plat à 7$.",
        estActive: true,
      },
    }),
    prisma.regleNourriture.upsert({
      where: { nom: "Crevettes" },
      update: {},
      create: {
        nom: "Crevettes",
        prixMinPlat: 10,
        motif: "Fruits de mer réservés aux formules Prestige (10$ minimum).",
        estActive: true,
      },
    }),
    prisma.regleNourriture.upsert({
      where: { nom: "Sambaza" },
      update: {},
      create: {
        nom: "Sambaza",
        prixMinPlat: 5,
        motif: "Sambaza grillés inclus à partir de la formule 5$.",
        estActive: true,
      },
    }),
  ]);

  // 8. Devis #1 ACCEPTE -> Commande CMD-2026-0001 (calcul exact)
  const devis1Lignes = [
    { platId: platAtieke.id, quantite: 80, prixUnitaireApplique: 4500, sousTotal: 80 * 4500 },
    { platId: platPoulet.id, quantite: 80, prixUnitaireApplique: 6500, sousTotal: 80 * 6500 },
    { platId: platDessert.id, quantite: 80, prixUnitaireApplique: 2500, sousTotal: 80 * 2500 },
  ];
  const devis1Options = [
    { optionId: optionServeur.id, quantite: 4, prixApplique: 25000, sousTotal: 4 * 25000 },
  ];
  const devis1HT =
    devis1Lignes.reduce((sum, l) => sum + l.sousTotal, 0) +
    devis1Options.reduce((sum, o) => sum + o.sousTotal, 0);
  const devis1TTC = Math.round(devis1HT * (1 + tauxTaxe / 100));
  const devis1Acompte = Math.round((devis1TTC * tauxAcompteDefaut) / 100);

  const devis1 = await prisma.devis.upsert({
    where: { reference: "DEV-2026-0001" },
    update: {},
    create: {
      reference: "DEV-2026-0001",
      clientId: client.id,
      typeEvenement: "Mariage",
      dateEvenement: new Date("2027-02-20T12:00:00.000Z"),
      heureLivraison: "12:00",
      lieuEvenement: "Cocody Riviera Golf, Abidjan",
      nombreInvites: 80,
      statut: StatutDevis.ACCEPTE,
      remise: 0,
      totalHT: devis1HT,
      totalTTC: devis1TTC,
      notesClient: "Installation avant midi.",
      notesInternes: "Prévoir la coordination avec la logistique la veille.",
      lignes: { create: devis1Lignes },
      options: { create: devis1Options },
    },
  });

  const commande = await prisma.commande.upsert({
    where: { reference: "CMD-2026-0001" },
    update: {},
    create: {
      reference: "CMD-2026-0001",
      devisId: devis1.id,
      clientId: client.id,
      statutProduction: StatutProduction.EN_COURS,
      montantTotal: devis1TTC,
      montantPaye: devis1Acompte,
      statutPaiement: StatutPaiement.ACOMPTE_VERSE,
      dateValidation: new Date(),
      paiements: {
        create: {
          montant: devis1Acompte,
          devise: devisePrincipale,
          methode: MethodePaiement.MOBILE_MONEY,
          referenceTransaction: "TX-DEMO-0001",
          typePaiement: TypePaiement.ACOMPTE,
          datePaiement: new Date(),
        },
      },
    },
  });

  // 9. Devis #2 ENVOYE (prêt à être accepté par le client dans /mon-compte)
  const devis2Lignes = [
    { platId: platPoulet.id, quantite: 50, prixUnitaireApplique: 6500, sousTotal: 50 * 6500 },
    { platId: platJus.id, quantite: 50, prixUnitaireApplique: 1500, sousTotal: 50 * 1500 },
  ];
  const devis2Options = [
    { optionId: optionLivraison.id, quantite: 1, prixApplique: 30000, sousTotal: 30000 },
  ];
  const devis2HT =
    devis2Lignes.reduce((sum, l) => sum + l.sousTotal, 0) +
    devis2Options.reduce((sum, o) => sum + o.sousTotal, 0);
  const devis2TTC = Math.round(devis2HT * (1 + tauxTaxe / 100));

  const devis2 = await prisma.devis.upsert({
    where: { reference: "DEV-2026-0002" },
    update: {},
    create: {
      reference: "DEV-2026-0002",
      clientId: client.id,
      typeEvenement: "Séminaire",
      dateEvenement: new Date("2027-03-15T11:30:00.000Z"),
      heureLivraison: "11:30",
      lieuEvenement: "Plateau, Salle Horizon",
      nombreInvites: 50,
      statut: StatutDevis.ENVOYE,
      remise: 0,
      totalHT: devis2HT,
      totalTTC: devis2TTC,
      notesClient: "Pause déjeuner entreprise, service rapide souhaité.",
      notesInternes: "Offre envoyée, en attente de validation client.",
      lignes: { create: devis2Lignes },
      options: { create: devis2Options },
    },
  });

  // 10. Messages du chat interne équipe (idempotent via count)
  const existingMessages = await prisma.messageChat.count();
  if (existingMessages === 0) {
    await prisma.messageChat.createMany({
      data: [
        {
          auteurId: admin.id,
          canal: CanalChat.GENERAL,
          contenu: "Bienvenue dans l'équipe. Merci de confirmer vos disponibilités avant 18h.",
          estEpingle: true,
        },
        {
          auteurId: chef.id,
          canal: CanalChat.CUISINE_LOGISTIQUE,
          contenu: "Prévisions de préparation validées pour le mariage de 80 personnes.",
          referenceCommande: commande.reference,
        },
        {
          auteurId: superAdmin.id,
          canal: CanalChat.ANNONCES,
          contenu: "Le plan opérationnel mensuel est disponible dans l'espace membre.",
          estEpingle: true,
        },
      ],
    });
  }

  console.log("Seed terminé:", {
    utilisateurs: 5,
    categories: 5,
    plats: 5,
    optionsService: 5,
    devis: [
      { reference: devis1.reference, statut: devis1.statut, totalHT: devis1HT, totalTTC: devis1TTC },
      { reference: devis2.reference, statut: devis2.statut, totalHT: devis2HT, totalTTC: devis2TTC },
    ],
    commande: { reference: commande.reference, montantTotal: devis1TTC, acompte: devis1Acompte },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
