import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MembreProfilForm } from "@/components/forms/MembreProfilForm";

export const dynamic = "force-dynamic";

export default async function SuperAdminProfilPage() {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/super-admin/profil");

  return <MembreProfilForm user={user} />;
}
