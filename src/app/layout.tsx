import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { DEFAULT_PARAMETRES, getPublicParametres } from "@/lib/parametres";
import { AppProviders } from "@/components/ui/AppProviders";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DirectContactWidget } from "@/components/client/DirectContactWidget";
import type { PublicParametres, SessionUser } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const parametres = await getPublicParametres();
    return {
      title: `${parametres.nomGroupe} — Service Traiteur & Événementiel`,
      description: parametres.slogan,
    };
  } catch {
    return {
      title: `${DEFAULT_PARAMETRES.nomGroupe} — Service Traiteur & Événementiel`,
      description: DEFAULT_PARAMETRES.slogan,
    };
  }
}

const themeInitScript = `
(function() {
  try {
    var saved = window.localStorage.getItem('theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  let user: SessionUser | null = null;
  let parametres: PublicParametres = DEFAULT_PARAMETRES;

  try {
    const [sessionResult, paramResult] = await Promise.all([
      getSession().catch(() => null),
      getPublicParametres().catch(() => DEFAULT_PARAMETRES),
    ]);
    user = sessionResult;
    parametres = paramResult;
  } catch {
    user = null;
    parametres = DEFAULT_PARAMETRES;
  }

  return (
    <html lang="fr" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-bg text-fg">
        <AppProviders>
          <Navbar nomGroupe={parametres.nomGroupe} user={user} />
          <main className="flex-1 pb-20 lg:pb-0">{children}</main>
          <Footer parametres={parametres} />
          <DirectContactWidget parametres={parametres} />
        </AppProviders>
      </body>
    </html>
  );
}
