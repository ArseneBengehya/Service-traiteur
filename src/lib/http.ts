import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class HttpError extends Error {
  public readonly status: number;
  public readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(status: number, message: string, details?: unknown) {
  return NextResponse.json(
    details !== undefined ? { error: message, details } : { error: message },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof HttpError) {
    return fail(error.status, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return fail(400, "Données invalides", error.flatten());
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return fail(409, "Cette ressource existe déjà (contrainte d'unicité).");
    }
    if (error.code === "P2025") {
      return fail(404, "Ressource introuvable.");
    }
    if (error.code === "P2003") {
      return fail(
        409,
        "Action impossible : cette ressource est liée à d'autres enregistrements.",
      );
    }
  }

  console.error("[API ERROR]", error);
  return fail(500, "Erreur interne du serveur.");
}

export function parsePositiveIntId(raw: string, label = "identifiant"): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== raw) {
    throw new HttpError(400, `Paramètre ${label} invalide.`);
  }
  return parsed;
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Corps de requête JSON invalide.");
  }
}

export function serializeDecimal(value: Prisma.Decimal | number | string): number {
  return Number(value);
}
