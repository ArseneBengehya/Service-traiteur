import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/jwt";
import { ROLE_HOME_PATHS } from "@/types";

const PROTECTED_PREFIXES = [
  "/super-admin",
  "/admin",
  "/membre",
  "/mon-compte",
  "/chat",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isProtected && pathname !== "/connexion") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Redirige les utilisateurs déjà connectés qui visitent /connexion
  if (pathname === "/connexion") {
    if (session) {
      return NextResponse.redirect(new URL(ROLE_HOME_PATHS[session.role], request.url));
    }
    return NextResponse.next();
  }

  // Visiteur non authentifié -> /connexion
  if (!session) {
    const loginUrl = new URL("/connexion", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const { role } = session;

  // 1. Chat interne d'équipe : STRICTEMENT interdit au rôle CLIENT
  if (pathname === "/chat" || pathname.startsWith("/chat/")) {
    if (role === "CLIENT") {
      return NextResponse.redirect(new URL("/mon-compte?denied=chat", request.url));
    }
    return NextResponse.next();
  }

  // 2. Espace Super Admin : SUPER_ADMIN uniquement
  if (pathname === "/super-admin" || pathname.startsWith("/super-admin/")) {
    if (role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL(ROLE_HOME_PATHS[role], request.url));
    }
    return NextResponse.next();
  }

  // 3. Espace Admin : ADMIN et SUPER_ADMIN (supervision)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL(ROLE_HOME_PATHS[role], request.url));
    }
    return NextResponse.next();
  }

  // 4. Espace Membre : MEMBRE uniquement (ou redirection vers son propre espace)
  if (pathname === "/membre" || pathname.startsWith("/membre/")) {
    if (role !== "MEMBRE") {
      return NextResponse.redirect(new URL(ROLE_HOME_PATHS[role], request.url));
    }
    return NextResponse.next();
  }

  // 5. Espace Client (/mon-compte) : accessible au CLIENT (les autres rôles sont redirigés)
  if (pathname === "/mon-compte" || pathname.startsWith("/mon-compte/")) {
    if (role !== "CLIENT") {
      return NextResponse.redirect(new URL(ROLE_HOME_PATHS[role], request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/super-admin/:path*",
    "/admin/:path*",
    "/membre/:path*",
    "/mon-compte/:path*",
    "/chat/:path*",
    "/connexion",
  ],
};
