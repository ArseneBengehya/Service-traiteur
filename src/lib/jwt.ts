import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";
import type { JwtPayloadData } from "@/types";

export const SESSION_COOKIE_NAME = "traiteur_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET manquant ou trop court (minimum 16 caractères requis dans .env).",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: JwtPayloadData): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    nom: payload.nom,
    prenom: payload.prenom,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(token: string): Promise<JwtPayloadData | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.nom !== "string" ||
      typeof payload.prenom !== "string"
    ) {
      return null;
    }
    const validRoles: Role[] = ["SUPER_ADMIN", "ADMIN", "MEMBRE", "CLIENT"];
    if (!validRoles.includes(payload.role as Role)) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role as Role,
      nom: payload.nom,
      prenom: payload.prenom,
    };
  } catch {
    return null;
  }
}
