# TalentHub – Plateforme de gestion de missions freelance

TalentHub est une application web Full-Stack permettant de mettre en relation des clients à la recherche de compétences techniques et des freelances à la recherche de nouvelles missions.

Le projet propose deux espaces adaptés aux rôles des utilisateurs : **Client** et **Freelance**. Il permet de publier des missions, de consulter les opportunités, de gérer les candidatures et de suivre les missions favorites.

Ce projet personnel est développé avec Java, Spring Boot, React et TypeScript.

## Fonctionnalités

### Authentification et gestion des utilisateurs
- Inscription en tant que client ou freelance.
- Authentification sécurisée avec Spring Security et BCrypt.
- Gestion des accès selon le rôle de l'utilisateur.
- Consultation et modification du profil.

### Gestion des missions
- Consultation publique des missions disponibles.
- Publication et gestion des missions par les clients.
- Consultation des détails d'une mission.
- Recherche et filtrage des missions par statut et télétravail.
- Association de compétences aux missions.

### Gestion des candidatures
- Candidature à une mission en tant que freelance.
- Consultation de ses candidatures.
- Suivi du statut des candidatures.
- Acceptation ou refus des candidatures par les clients.
- Retrait d'une candidature.

### Gestion des favoris
- Ajout et suppression de missions favorites.
- Consultation des missions enregistrées.

### Tableau de bord
- Vue adaptée au rôle de l'utilisateur.
- Indicateurs liés aux missions et aux candidatures.
- Mise en avant des missions correspondant aux compétences du freelance.

## Technologies utilisées

### Backend
- Java 21
- Spring Boot
- Spring Web – API REST
- Spring Data JPA
- Spring Security
- Jakarta Validation
- PostgreSQL
- Lombok
- JUnit et Mockito

### Frontend
- React
- TypeScript
- Vite
- React Router
- TanStack Query
- Axios
- CSS Modules
- Lucide React
- Vitest
- React Testing Library

## Architecture du projet

Le dépôt est organisé en deux parties indépendantes :

```text
talenthub/
│
├── talenthub-backend/
│   ├── src/
│   │   ├── main/
│   │   │   └── java/
│   │   └── test/
│   └── pom.xml
│
├── talenthub-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── test/
│   └── package.json
│
└── README.md
```

## Installation et lancement

### Prérequis

- Java 21
- Maven
- Node.js et npm
- PostgreSQL

### 1. Backend

Se placer dans le dossier du backend :

```bash
cd talenthub-backend
```

Configurer la connexion PostgreSQL dans la configuration Spring Boot, puis lancer l'application :

```bash
mvn spring-boot:run
```

Le backend expose son API REST sur :

```text
http://localhost:8080/api
```

### 2. Frontend

Se placer dans le dossier du frontend :

```bash
cd talenthub-frontend
```

Installer les dépendances :

```bash
npm install
```

Configurer l'URL de l'API dans un fichier `.env` :

```env
VITE_API_URL=http://localhost:8080/api
```

Lancer le serveur de développement :

```bash
npm run dev
```

L'application est accessible à l'adresse indiquée par Vite, généralement :

```text
http://localhost:5173
```

## Tests

### Backend

Exécuter les tests automatisés :

```bash
mvn clean test
```

### Frontend

Exécuter les tests d'intégration :

```bash
npm run test:run
```

L'interface est testée avec Vitest et React Testing Library, notamment pour vérifier les interactions utilisateur et les comportements liés aux différents rôles.

## Sécurité

- Authentification HTTP Basic.
- Mots de passe chiffrés avec BCrypt.
- Contrôle des accès selon les rôles Client et Freelance.
- Protection des routes et des ressources nécessitant une authentification.

## État du projet

TalentHub est un projet personnel en cours de développement.

Le backend dispose de ses fonctionnalités principales et de tests automatisés. Le frontend est fonctionnel sur les principaux parcours utilisateur ; les tests d'intégration sont en cours de réalisation.

## Objectifs techniques

Ce projet me permet de mettre en pratique :
- Le développement d'une API REST avec Spring Boot.
- La conception d'une architecture backend structurée.
- La sécurisation d'une application avec Spring Security.
- Le développement d'une interface moderne avec React et TypeScript.
- La communication entre frontend et backend.
- La gestion des données serveur avec TanStack Query.
- La mise en place de tests automatisés.
