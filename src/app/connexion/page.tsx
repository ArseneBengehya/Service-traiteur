import { Suspense } from "react";
import { DEFAULT_PARAMETRES, getPublicParametres } from "@/lib/parametres";
import { AuthForm } from "@/components/forms/AuthForm";

export const dynamic = "force-dynamic";

export default async function ConnexionPage() {
  let nomGroupe = DEFAULT_PARAMETRES.nomGroupe;
  try {
    const p = await getPublicParametres();
    nomGroupe = p.nomGroupe;
  } catch {
    // ignore
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <Suspense fallback={<p className="text-center text-sm text-fg-muted">Chargement...</p>}>
        <AuthForm nomGroupe={nomGroupe} />
      </Suspense>
    </div>
  );
}
