import { prisma } from "@/lib/prisma";
import { getParametresGeneraux } from "@/lib/parametres";
import { ParametresManager } from "@/components/forms/ParametresManager";

export const dynamic = "force-dynamic";

export default async function AdminMenusPage() {
  const [parametres, categories, allergenes, plats, services, dates, formules, regles, membres] =
    await Promise.all([
      getParametresGeneraux(),
      prisma.category.findMany({ orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }] }),
      prisma.allergene.findMany({ orderBy: { nom: "asc" } }),
      prisma.plat.findMany({
        include: { category: { select: { nom: true } }, allergenes: true },
        orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
      }),
      prisma.optionService.findMany({ orderBy: [{ categorieService: "asc" }, { nom: "asc" }] }),
      prisma.dateBloquee.findMany({ orderBy: { date: "asc" } }),
      prisma.formulePlat.findMany({ orderBy: [{ prixParPlat: "asc" }, { nom: "asc" }] }),
      prisma.regleNourriture.findMany({ orderBy: [{ prixMinPlat: "asc" }, { nom: "asc" }] }),
      prisma.user.findMany({
        where: { role: "MEMBRE" },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          telephone: true,
          posteGroupe: true,
          estActif: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  return (
    <ParametresManager
      initialTab="plats"
      initialParametres={{
        ...parametres,
        updatedAt: parametres.updatedAt ? parametres.updatedAt.toISOString() : null,
      }}
      initialCategories={categories}
      initialAllergenes={allergenes}
      initialPlats={plats.map((p) => ({ ...p, prixUnitaire: Number(p.prixUnitaire) }))}
      initialServices={services.map((s) => ({ ...s, prix: Number(s.prix) }))}
      initialDates={dates.map((d) => ({
        id: d.id,
        date: d.date.toISOString(),
        motif: d.motif,
      }))}
      initialFormules={formules.map((f) => ({ ...f, prixParPlat: Number(f.prixParPlat) }))}
      initialRegles={regles.map((r) => ({ ...r, prixMinPlat: Number(r.prixMinPlat) }))}
      initialMembres={membres}
      showMembresTab
    />
  );
}
