import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/jwt";
import type { SessionUser } from "@/types";
import { ADMIN_ROLES, ROLE_HOME_PATHS, TEAM_ROLES } from "@/types";

export { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken };

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function setSessionCookie(user: {
  id: number;
  email: string;
  role: Role;
  nom: string;
  prenom: string;
}): Promise<void> {
  const token = await signSessionToken({
    sub: String(user.id),
    email: user.email,
    role: user.role,
    nom: user.nom,
    prenom: user.prenom,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const userId = Number.parseInt(payload.sub, 10);
  if (!Number.isInteger(userId) || userId <= 0) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      nom: true,
      prenom: true,
      role: true,
      posteGroupe: true,
      entreprise: true,
      avatarUrl: true,
      telephone: true,
      estActif: true,
    },
  });

  if (!user || !user.estActif) return null;

  return {
    id: user.id,
    email: user.email,
    nom: user.nom,
    prenom: user.prenom,
    role: user.role,
    posteGroupe: user.posteGroupe,
    entreprise: user.entreprise,
    avatarUrl: user.avatarUrl,
    telephone: user.telephone,
  };
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new HttpError(401, "Authentification requise.");
  }
  return session;
}

export async function requireRoles(allowedRoles: readonly Role[]): Promise<SessionUser> {
  const session = await requireAuth();
  if (!allowedRoles.includes(session.role)) {
    throw new HttpError(403, "Accès refusé : droits insuffisants pour cette action.");
  }
  return session;
}

export async function requireTeamMember(): Promise<SessionUser> {
  return requireRoles(TEAM_ROLES);
}

export async function requireAdmin(): Promise<SessionUser> {
  return requireRoles(ADMIN_ROLES);
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  return requireRoles(["SUPER_ADMIN"]);
}

export function getRoleHomePath(role: Role): string {
  return ROLE_HOME_PATHS[role];
}

export function isTeamRole(role: Role): boolean {
  return TEAM_ROLES.includes(role);
}

export function isAdminRole(role: Role): boolean {
  return ADMIN_ROLES.includes(role);
}
