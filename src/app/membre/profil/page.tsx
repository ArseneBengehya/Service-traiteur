import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MembreProfilForm } from "@/components/forms/MembreProfilForm";

export const dynamic = "force-dynamic";

export default async function MembreProfilPage() {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/membre/profil");

  return <MembreProfilForm user={user} />;
}
