import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { platCreateSchema } from "@/lib/validators/parametres";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim() ?? "";
    const categoryIdParam = url.searchParams.get("categoryId");
    const allergeneIdParam = url.searchParams.get("allergeneId");
    const includeInactive = url.searchParams.get("includeInactive") === "true";

    const session = includeInactive ? await getSession() : null;
    const canSeeAll =
      includeInactive &&
      session &&
      (session.role === "ADMIN" || session.role === "SUPER_ADMIN" || session.role === "MEMBRE");

    const wherePlat: Prisma.PlatWhereInput = {};
    if (!canSeeAll) {
      wherePlat.estDisponible = true;
      wherePlat.category = { estActive: true };
    }
    if (search) {
      wherePlat.OR = [
        { nom: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }
    if (categoryIdParam) {
      const catId = Number.parseInt(categoryIdParam, 10);
      if (Number.isInteger(catId) && catId > 0) {
        wherePlat.categoryId = catId;
      }
    }
    if (allergeneIdParam) {
      const allId = Number.parseInt(allergeneIdParam, 10);
      if (Number.isInteger(allId) && allId > 0) {
        wherePlat.allergenes = { some: { id: allId } };
      }
    }

    const [categories, allergenes, plats] = await Promise.all([
      prisma.category.findMany({
        where: canSeeAll ? undefined : { estActive: true },
        orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }],
      }),
      prisma.allergene.findMany({ orderBy: { nom: "asc" } }),
      prisma.plat.findMany({
        where: wherePlat,
        include: {
          category: { select: { id: true, nom: true, estActive: true, ordreAffichage: true } },
          allergenes: { select: { id: true, nom: true }, orderBy: { nom: "asc" } },
        },
        orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
      }),
    ]);

    return ok({
      categories,
      allergenes,
      plats: plats.map((p) => ({
        ...p,
        prixUnitaire: Number(p.prixUnitaire),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await parseJsonBody(request);
    const data = platCreateSchema.parse(body);

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new HttpError(404, "Catégorie introuvable.");
    }

    const created = await prisma.plat.create({
      data: {
        categoryId: data.categoryId,
        nom: data.nom,
        description: data.description,
        prixUnitaire: data.prixUnitaire,
        uniteMesure: data.uniteMesure,
        minCommande: data.minCommande,
        imageUrl: data.imageUrl || "/images/plat-default.jpg",
        estDisponible: data.estDisponible,
        allergenes: {
          connect: data.allergeneIds.map((id) => ({ id })),
        },
      },
      include: {
        category: { select: { id: true, nom: true, estActive: true, ordreAffichage: true } },
        allergenes: { select: { id: true, nom: true } },
      },
    });

    return ok({ plat: { ...created, prixUnitaire: Number(created.prixUnitaire) } }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
