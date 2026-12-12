![image](https://github.com/user-attachments/assets/aedcc58a-d1b1-4200-a07c-4e5bd45711c0)

# SatSquare

SatSquare is a progressive web application (PWA) that combines blockchain technology with interactive quiz games. Players take part in interactive games while contributing to charitable causes.

## Highlights

- **Interactive quiz games**: real-time gameplay powered by Socket.IO.
- **Blockchain and Lightning tooling**: LNURL and secp256k1 libraries, with QR code generation, for Bitcoin Lightning integrations.
- **Authentication**: user sessions handled with NextAuth.
- **Data layer**: PostgreSQL with Prisma, plus Redis for fast state.
- **Installable PWA**: inclusive, engagement-focused interface built with Next.js and React.
- **Production-ready delivery**: Docker images per environment and CI/CD workflows with Ansible-based deployment.
- **Quality tooling**: Jest unit tests, Cypress end-to-end tests and Storybook.

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Flowbite, NextUI, Framer Motion |
| Real time | Socket.IO |
| Backend and data | Next.js, Prisma, PostgreSQL, Redis |
| Authentication | NextAuth |
| Lightning and crypto | lnurl, bech32, secp256k1 |
| Testing | Jest, Cypress, Storybook |
| DevOps | Docker, GitHub Actions, Ansible |

## Repository layout

```text
satsquare/          Application source (Next.js), Dockerfiles, Cypress and Storybook
.github/workflows/  CI/CD pipelines for dev, test and prod, and Ansible roles
LICENSE             MIT license
```

### Getting Started with SatSquare

This guide explains how to get started with the SatSquare application locally for development, testing environments, and production, with or without Docker.

---

## 1. **Prerequisites**

### A. **Required Tools**
- **Node.js**: Version 16 or higher.
- **NPM**: Typically comes with Node.js.
- **Docker**: For container management (optional if you do not want to use Docker).
- **Git**: For cloning the repository.

### B. **Cloning the Repository**
To begin, clone the SatSquare repository from GitHub using the following commands:
```bash
git clone https://github.com/Ismail-Mouyahada/master-satsquare-app.git
cd master-satsquare-app
```
This repository link points directly to the master branch of your app, ensuring you're working with the latest version.

---

## 2. **Local Startup (Development)**

### A. **Setting up Environment Variables**

Create a file named `.env.local` at the root of the project with the following contents:
```env
POSTGRES_USER=***REMOVED***
POSTGRES_PASSWORD=***REMOVED***
POSTGRES_DB=sat_square_dev_db
POSTGRES_PORT=5432
DATABASE_URL="***REMOVED***"
NEXTAUTH_SECRET="your_dev_secret_key"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_SOCKET_URL="ws://localhost:5157"
```

### B. **Starting without Docker**

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up the database** (ensure PostgreSQL is running):
   ```bash
   npx prisma migrate dev
   ```

3. **Start the application**:
   ```bash
   npm run all-dev
   ```

### C. **Starting with Docker**

1. **Create a `docker-compose.dev.yml` file** (or use the provided one):
   ```yaml
   version: '3.8'
   services:
     app:
       build:
         context: .
         dockerfile: Dockerfile.dev
       ports:
         - "3000:3000"
         - "5157:5157"
       env_file:
         - .env.local
       volumes:
         - .:/app
         - /app/node_modules
       command: npm run all-dev

     db:
       image: postgres:13
       environment:
         POSTGRES_USER: ***REMOVED***
         POSTGRES_PASSWORD: ***REMOVED***
         POSTGRES_DB: sat_square_dev_db
       ports:
         - "5432:5432"
   ```

2. **Start the containers**:
   ```bash
   docker-compose -f docker-compose.dev.yml up --build
   ```

3. **Access the application**: The application will be available at `http://localhost:3000`.

---

Continue this process for testing and production environments as needed, updating paths and environment variables according to your project's requirements.

## Author

**Ismail.M**, Software Engineer & DevOps

- GitHub: [@ghostland-dev](https://github.com/ghostland-dev)
- Website: [ismail-mouyahada.com](https://www.ismail-mouyahada.com)
