# Plateforme Traiteur & Événementiel

Application web Full-Stack construite avec **Next.js 16 (App Router, Turbopack)**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM** et **PostgreSQL**.

## Hiérarchie stricte à 4 rôles

| Rôle | Espace principal | Droits |
| :--- | :--- | :--- |
| **`SUPER_ADMIN`** | `/super-admin` | Contrôle global, gestion des `ADMIN`/`MEMBRE`/`CLIENT`, paramètres critiques, audit financier, **journal d'audit (`AuditLog`)**, modération `#annonces`. |
| **`ADMIN`** | `/admin` | Pilotage quotidien (devis, commandes, paiements, production), paramètres généraux, catalogue, services, dates bloquées, gestion des `MEMBRE` uniquement, `#annonces`. |
| **`MEMBRE`** | `/membre` | **Lecture seule** sur les configurations et le planning, chat interne d'équipe (`/chat`, `#annonces` en lecture seule), modification de son **propre profil uniquement**. |
| **`CLIENT`** | `/mon-compte` | Vitrine, catalogue `/menus`, simulateur de devis `/devis`, suivi devis/commandes, paiements, exports PDF. **Aucun accès à `/chat` ou `/api/chat` (`403`)** ; contact direct via WhatsApp, appel `tel:`, SMS et email. |

## Charte visuelle (5 couleurs strictes)
- Noir Profond `#0B0D10`
- Blanc Pur `#FFFFFF`
- Ambre Gastronomique `#D97706`
- Émeraude Statut Positif `#10B981`
- Corail Alerte & Urgence `#EF4444`

Bascule clair/sombre persistée dans `localStorage`.

## Installation & Démarrage

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Copier `.env.example` vers `.env` et renseigner :
   - `DATABASE_URL` : URL PostgreSQL (encodage URL si le mot de passe contient des caractères spéciaux).
   - `JWT_SECRET` : secret aléatoire d'au moins 32 caractères (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
3. Synchroniser la base et charger les données de démonstration :
   ```bash
   npx prisma db push
   npm run prisma:seed
   ```
4. Lancer en développement ou production :
   ```bash
   npm run dev
   # ou
   npm run build && npm start
   ```

> **Note Windows :** si `npx prisma generate` affiche `EPERM` sur `query_engine-windows.dll.node`, arrêtez d'abord `npm run dev` avant de relancer `npx prisma generate`.

## Comptes de démonstration (`seed.ts`)
Mot de passe commun : `Password!2026` *(à changer avant toute mise en production)* :
- **Super Admin** : `superadmin@traiteur.local`
- **Admin** : `admin@traiteur.local`
- **Membre** : `chef@traiteur.local`, `logistique@traiteur.local`
- **Client** : `client@traiteur.local`

## Sécurité & Médias
- Authentification JWT HS256 (`jose`) dans cookie `httpOnly`, `sameSite: "lax"`, `secure` en production.
- Protection des routes par `src/proxy.ts` + contrôle strict dans chaque Route Handler API (`requireAuth`, `requireTeamMember`, `requireAdmin`, `requireSuperAdmin`).
- Validation systématique par `Zod` et calculs tarifaires côté serveur uniquement (`src/lib/pricing.ts`).
- Rate-limiting sur `POST /api/auth/login` et `POST /api/auth/register` (`src/lib/rateLimit.ts`).
- En-têtes HTTP de sécurité configurés dans `next.config.ts`.
- Upload d'images sécurisé (`POST /api/upload`, 5 Mo max, vérification MIME + magic bytes) stocké hors `public/` dans `storage/uploads/` et servi par `GET /api/uploads/[filename]`.
- Journal d'audit (`AuditLog`) pour les actions critiques, consultable sur `/super-admin/audit`.
