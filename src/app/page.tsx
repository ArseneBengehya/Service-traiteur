import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  HeartHandshake,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PARAMETRES, getPublicParametres } from "@/lib/parametres";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DishImage } from "@/components/client/DishImage";
import { GallerySection } from "@/components/client/GallerySection";
import { buildTelUrl, buildWhatsappUrl, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const EVENT_TYPES = [
  { nom: "Mariages", desc: "Buffets d'exception, service à table et brigade dédiée." },
  { nom: "Séminaires", desc: "Pauses café, déjeuners d'affaires et plateaux livrés à l'heure." },
  { nom: "Cocktails", desc: "Pièces salées, verrines modernes et fontaines de jus maison." },
  { nom: "Anniversaires", desc: "Formules conviviales adaptées à tous vos proches." },
  { nom: "Baptêmes", desc: "Cuisine généreuse et douceurs sucrées pour célébrer en famille." },
  { nom: "Réceptions privées", desc: "Accompagnement discret et logistique complète sur site." },
];

const TESTIMONIALS = [
  {
    auteur: "Sophie Diop",
    role: "Atelier Horizon",
    texte:
      "Un devis clair en quelques minutes, une livraison ponctuelle et des saveurs saluées par tous nos collaborateurs.",
  },
  {
    auteur: "Kouadio Marc",
    role: "Mariage 200 invités",
    texte:
      "L'équipe a géré le service, la vaisselle et la coordination avec une sérénité remarquable.",
  },
  {
    auteur: "Nadia B.",
    role: "Anniversaire privé",
    texte:
      "Pouvoir échanger directement sur WhatsApp tout en suivant l'avancement de ma commande dans mon espace était parfait.",
  },
];

export default async function HomePage() {
  let parametres = DEFAULT_PARAMETRES;
  let featuredPlats: Array<{
    id: number;
    nom: string;
    description: string;
    prixUnitaire: number;
    uniteMesure: string;
    imageUrl: string;
    categoryNom: string;
  }> = [];

  try {
    const [p, platsRows] = await Promise.all([
      getPublicParametres(),
      prisma.plat.findMany({
        where: { estDisponible: true, category: { estActive: true } },
        include: { category: { select: { nom: true } } },
        orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
        take: 6,
      }),
    ]);
    parametres = p;
    featuredPlats = platsRows.map((pl) => ({
      id: pl.id,
      nom: pl.nom,
      description: pl.description,
      prixUnitaire: Number(pl.prixUnitaire),
      uniteMesure: pl.uniteMesure,
      imageUrl: pl.imageUrl,
      categoryNom: pl.category.nom,
    }));
  } catch {
    // Fallback propre tant que la base n'est pas connectée
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:py-24 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <Badge tone="amber">
                <Sparkles className="h-3.5 w-3.5" />
                Collectif traiteur & événementiel
              </Badge>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-fg leading-[1.08]">
                {parametres.nomGroupe},{" "}
                <span className="text-ambre">l&apos;art de recevoir</span> sur mesure.
              </h1>
              <p className="text-base sm:text-lg text-fg-muted max-w-xl leading-relaxed">
                {parametres.slogan}. Composez votre menu en ligne, obtenez une
                estimation instantanée et laissez notre brigade orchestrer votre événement.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/devis">
                  <Button variant="primary" size="lg">
                    Simuler mon devis
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/menus">
                  <Button variant="outline" size="lg">
                    Découvrir les menus
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-fg-muted">
                <span className="flex items-center gap-1.5">
                  <CalendarCheck className="h-4 w-4 text-emeraude" />
                  Devis instantané & PDF
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-ambre" />
                  Équipe coordonnée
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emeraude" />
                  Acompte dès {parametres.tauxAcompteDefaut}%
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-3xl border border-border-strong bg-noir p-8 sm:p-10 text-blanc space-y-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ambre text-blanc">
                    <ChefHat className="h-6 w-6" />
                  </span>
                  <Badge tone="emerald" solid>
                    Réservations ouvertes
                  </Badge>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-ambre">
                    Expérience clé en main
                  </p>
                  <h2 className="text-2xl font-bold leading-snug">
                    Cuisine maison, personnel de salle, matériel et livraison coordonnés.
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-blanc/15 text-center">
                  <div>
                    <p className="text-2xl font-extrabold text-ambre">100%</p>
                    <p className="text-[11px] text-blanc/70">Sur mesure</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-emeraude">PDF</p>
                    <p className="text-[11px] text-blanc/70">Devis & factures</p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-blanc">24/7</p>
                    <p className="text-[11px] text-blanc/70">Suivi en ligne</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Types d'événements */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <Badge tone="amber" className="mb-3">
            Prestations
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
            Pour chaque moment qui compte
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_TYPES.map((ev) => (
            <Card key={ev.nom} interactive className="space-y-2">
              <HeartHandshake className="h-5 w-5 text-ambre" />
              <h3 className="text-base font-bold text-fg">{ev.nom}</h3>
              <p className="text-sm text-fg-muted">{ev.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Aperçu catalogue */}
      {featuredPlats.length > 0 && (
        <section className="border-y border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <Badge tone="amber" className="mb-3">
                  Carte du moment
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
                  Sélection de nos spécialités
                </h2>
              </div>
              <Link href="/menus">
                <Button variant="outline">
                  Voir tout le catalogue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredPlats.map((plat) => (
                <Card
                  key={plat.id}
                  elevated
                  interactive
                  className="group p-0 overflow-hidden flex flex-col"
                >
                  <div className="relative h-40 w-full overflow-hidden">
                    <DishImage
                      src={plat.imageUrl}
                      alt={plat.nom}
                      className="h-40 w-full"
                      iconSize="md"
                    />
                    <span className="absolute top-3 left-3 z-10 rounded-full bg-noir/80 border border-blanc/20 px-2.5 py-0.5 text-[11px] font-semibold text-blanc">
                      {plat.categoryNom}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-fg">{plat.nom}</h3>
                      <p className="mt-1 text-sm text-fg-muted line-clamp-2">
                        {plat.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <span className="text-base font-bold text-ambre">
                        {formatMoney(plat.prixUnitaire, parametres.devisePrincipale)}
                      </span>
                      <span className="text-xs text-fg-muted">{plat.uniteMesure}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Galerie réalisations */}
      <GallerySection />

      {/* Témoignages */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <Badge tone="emerald" className="mb-3">
              Confiance
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
              Ils nous ont fait confiance
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.auteur} elevated className="space-y-4">
                <div className="flex gap-1 text-ambre">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-ambre" />
                  ))}
                </div>
                <p className="text-sm text-fg-muted leading-relaxed">
                  &ldquo;{t.texte}&rdquo;
                </p>
                <div className="pt-2 border-t border-border">
                  <p className="text-sm font-bold text-fg">{t.auteur}</p>
                  <p className="text-xs text-fg-muted">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-noir border border-border-strong p-8 sm:p-12 text-blanc flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Prêt à organiser votre prochain événement ?
            </h2>
            <p className="text-sm text-blanc/75">
              Estimez votre budget gratuitement en ligne ou contactez directement notre équipe.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/devis">
              <Button variant="primary" size="lg">
                Lancer le simulateur
              </Button>
            </Link>
            <a
              href={buildWhatsappUrl(
                parametres.numeroWhatsapp,
                `Bonjour ${parametres.nomGroupe}, je souhaite discuter de mon événement.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="emerald" size="lg">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Button>
            </a>
            <a href={buildTelUrl(parametres.telephoneContact)}>
              <Button
                variant="outline"
                size="lg"
                className="border-blanc/30 text-blanc hover:bg-blanc/10"
              >
                <Phone className="h-4 w-4" />
                Appeler
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
