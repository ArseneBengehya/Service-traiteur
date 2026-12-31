"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChefHat, KeyRound, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/format";

export function AuthForm({ nomGroupe }: { nomGroupe: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [entreprise, setEntreprise] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : { nom, prenom, email, telephone, entreprise, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Authentification impossible.");
      }

      toast.success(
        mode === "login" ? "Connexion réussie" : "Compte client créé",
        `Bienvenue ${json.user.prenom} !`,
      );

      const requestedRedirect = searchParams.get("redirect");
      const target =
        requestedRedirect && requestedRedirect.startsWith("/")
          ? requestedRedirect
          : json.redirectTo;

      router.push(target);
      router.refresh();
    } catch (err) {
      toast.error(
        "Échec",
        err instanceof Error ? err.message : "Vérifiez vos identifiants.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ambre text-blanc shadow">
          <ChefHat className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-fg">{nomGroupe}</h1>
        <p className="text-sm text-fg-muted">
          Connectez-vous pour accéder à votre espace dédié selon votre rôle.
        </p>
      </div>

      <Card elevated className="p-6 space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer",
              mode === "login"
                ? "bg-ambre text-blanc"
                : "text-fg-muted hover:text-fg",
            )}
          >
            <KeyRound className="h-4 w-4" />
            Connexion
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer",
              mode === "register"
                ? "bg-ambre text-blanc"
                : "text-fg-muted hover:text-fg",
            )}
          >
            <UserPlus className="h-4 w-4" />
            Inscription client
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="reg-prenom"
                  label="Prénom"
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  required
                />
                <Input
                  id="reg-nom"
                  label="Nom"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  required
                />
              </div>
              <Input
                id="reg-tel"
                label="Téléphone / WhatsApp"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                required
              />
              <Input
                id="reg-entreprise"
                label="Entreprise (optionnel)"
                value={entreprise}
                onChange={(e) => setEntreprise(e.target.value)}
              />
            </>
          )}

          <Input
            id="auth-email"
            label="Adresse email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            required
          />
          <Input
            id="auth-password"
            label="Mot de passe"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "register" ? "8 caractères minimum" : "••••••••"}
            required
          />

          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            {mode === "login" ? "Se connecter" : "Créer mon compte client"}
          </Button>
        </form>
      </Card>

      {mode === "login" && (
        <Card className="p-4 text-xs text-fg-muted space-y-1.5">
          <p className="font-semibold text-fg">Comptes de démonstration (seed)</p>
          <p>Mot de passe commun : <code className="text-ambre font-semibold">Password!2026</code></p>
          <ul className="space-y-0.5 pt-1">
            <li>• Super Admin : <code>superadmin@traiteur.local</code></li>
            <li>• Admin : <code>admin@traiteur.local</code></li>
            <li>• Membre : <code>chef@traiteur.local</code></li>
            <li>• Client : <code>client@traiteur.local</code></li>
          </ul>
        </Card>
      )}
    </div>
  );
}
