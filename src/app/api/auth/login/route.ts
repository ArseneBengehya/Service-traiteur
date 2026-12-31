import { prisma } from "@/lib/prisma";
import { verifyPassword, setSessionCookie, getRoleHomePath } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      throw new HttpError(
        429,
        `Trop de tentatives de connexion. Réessayez dans ${rate.retryAfterSeconds}s.`,
      );
    }

    const body = await parseJsonBody(request);
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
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
        estActif: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new HttpError(401, "Email ou mot de passe incorrect.");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Email ou mot de passe incorrect.");
    }

    if (!user.estActif) {
      throw new HttpError(
        403,
        "Ce compte est actuellement suspendu. Veuillez contacter l'administration.",
      );
    }

    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom,
    });

    return ok({
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
        telephone: user.telephone,
        role: user.role,
        posteGroupe: user.posteGroupe,
        entreprise: user.entreprise,
        avatarUrl: user.avatarUrl,
      },
      redirectTo: getRoleHomePath(user.role),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
