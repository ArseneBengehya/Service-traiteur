import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, getRoleHomePath } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { registerSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) {
      throw new HttpError(
        429,
        `Trop d'inscriptions depuis cette adresse. Réessayez dans ${rate.retryAfterSeconds}s.`,
      );
    }

    const body = await parseJsonBody(request);
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      throw new HttpError(409, "Un compte existe déjà avec cette adresse email.");
    }

    const passwordHash = await hashPassword(data.password);

    // L'inscription publique crée STRICTEMENT un compte CLIENT
    const user = await prisma.user.create({
      data: {
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        telephone: data.telephone,
        entreprise: data.entreprise ? data.entreprise : null,
        passwordHash,
        role: "CLIENT",
        estActif: true,
      },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        telephone: true,
        role: true,
        posteGroupe: true,
        entreprise: true,
        avatarUrl: true,
      },
    });

    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom,
    });

    return ok({ user, redirectTo: getRoleHomePath(user.role) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
