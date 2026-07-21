# Fashion Abdel - E-commerce Streetwear

Application web full-stack mobile-first pour vendre des vetements streetwear/casual.

## Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Base de donnees: SQLite + Prisma
- Auth: JWT pour l'espace admin uniquement
- Emails: Nodemailer via SMTP configurable

## Lancement local

```bash
npm run install:all
npm run db:migrate
npm run db:seed
npm run dev
```

URLs locales:

- Boutique: `http://localhost:5173`
- Admin: `http://localhost:5173/admin/login`
- API: `http://localhost:4000/api`

Identifiants admin de demo apres seed:

- Email: `admin@example.com`
- Mot de passe: `admin123`

## Variables d'environnement

Copier et adapter les fichiers:

- `server/.env.example` vers `server/.env`
- `client/.env.example` vers `client/.env`

Variables backend principales:

```env
DATABASE_URL="file:./dev.db"
PORT=4000
FRONTEND_URL="http://localhost:5173"
JWT_SECRET="change-this-long-random-secret"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="admin123"
SMTP_HOST=""
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="Fashion Abdel <no-reply@example.com>"
```

Pour Gmail, utiliser un App Password et renseigner:

```env
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="votre-email@gmail.com"
SMTP_PASS="votre-app-password"
```

Avec Resend, SendGrid ou Mailgun, utiliser les informations SMTP fournies par le service.

Si SMTP n'est pas configure, l'API cree bien la commande et indique dans la console que l'email est ignore en local.

Note: `npm run db:migrate` genere le client Prisma puis initialise les tables SQLite via un script Prisma idempotent. Le script `npm run prisma:migrate --prefix server -- --name init` reste disponible si votre environnement local supporte le moteur Prisma migrate.

## Fonctionnalites

- Accueil public avec sections Nouveautes et Tendances.
- Dark mode boutique et admin.
- Bande defilante de marques streetwear.
- Recherche et filtre par categorie.
- Detail produit avec marque, prix actuel, prix ancien barre, stock, description, tailles, couleurs, categorie et carousel d'images automatique.
- Panier local avec choix obligatoire taille/couleur.
- Checkout invite avec numero unique `CMD-AAAA-000001`.
- Email client + email admin lors d'une commande si SMTP est configure.
- Login admin JWT.
- CRUD produits: nom, marque, prix ancien, prix actuel, description, categorie, tailles, couleurs, images URL ou fichiers locaux, nouveaute, tendance, stock.
- Liste commandes et changement de statut: en attente, confirmee, expediee, livree.

## Deploiement

### Option recommandee: Render, service unique

Le fichier `render.yaml` permet de deployer toute l'app sur Render:

- Frontend React servi par Express en production.
- API disponible sur le meme domaine avec `/api`.
- SQLite dans un persistent disk Render: `/opt/render/project/src/server/data/prod.db`.

Etapes:

1. Pousser ce repo sur GitHub.
2. Dans Render Dashboard, creer un nouveau Blueprint depuis le repo.
3. Render detecte `render.yaml`.
4. Renseigner au minimum `ADMIN_PASSWORD`; ajouter SMTP si vous voulez les emails.
5. Lancer le deploy.

Apres deploy, la boutique, l'admin et l'API sont sur la meme URL Render:

- Boutique: `https://votre-service.onrender.com`
- Admin: `https://votre-service.onrender.com/admin/login`
- API: `https://votre-service.onrender.com/api/health`

Important: le persistent disk Render est necessaire pour garder la base SQLite entre les redeploiements. Sans disk, Render utilise un filesystem ephemere et les donnees peuvent disparaitre apres restart.

Alternative production plus robuste: remplacer SQLite par PostgreSQL managé (Render Postgres, Neon, Supabase, Railway) avant une vraie boutique publique.
