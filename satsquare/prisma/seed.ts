import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';
import { DEMO_QUIZZES } from '../src/game/quizzes';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'admin@satsquare.test';
const DEMO_PASSWORD = 'SatSquareDemo1!';
const demoQuiz = DEMO_QUIZZES[0];

async function main() {
  // Seed roles
  let adminRole = await prisma.role.findFirst({ where: { nom: 'Admin' } });
  if (!adminRole) {
    adminRole = await prisma.role.create({ data: { nom: 'Admin' } });
  }

  // Seed associations
  const mathClub = await prisma.association.create({
    data: {
      nom: faker.company.name(),
      adresseEclairage: faker.address.streetAddress(),
      valide: 1,
      estConfirme: true,
      logoUrl: faker.image.avatar(),
    },
  });

  // Seed sponsors
  const sponsorInc = await prisma.sponsor.create({
    data: {
      nom: faker.company.name(),
      valide: 1,
      adresseEclairage: faker.address.streetAddress(),
      estConfirme: true,
    },
  });

  const motdepasse = await bcrypt.hash(DEMO_PASSWORD, 10);
  // Seed utilisateurs (users) — fixed demo admin for local testing
  const user1 = await prisma.utilisateur.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      pseudo: 'DemoAdmin',
      mot_de_passe: motdepasse,
      statutCompte: true,
      roleId: adminRole.id,
      associationId: mathClub.id,
      sponsorId: sponsorInc.id,
    },
    create: {
      pseudo: 'DemoAdmin',
      email: DEMO_EMAIL,
      mot_de_passe: motdepasse,
      statutCompte: true,
      roleId: adminRole.id,
      associationId: mathClub.id,
      sponsorId: sponsorInc.id,
    },
  });

  // Seed quiz
  const quiz = await prisma.quiz.create({
    data: {
      room: null,
      manager: null,
      started: false,
      subject: demoQuiz.subject,
      password: demoQuiz.password,
      roundStartTime: 0,
      currentQuestion: 0,
      utilisateurId: user1.id,
      questions: { create: demoQuiz.questions },
    },
    include: { questions: true },
  });

  // Seed events
  const event = await prisma.evenement.create({
    data: {
      nom: faker.company.bs(),
      description: faker.lorem.paragraph(),
      commenceA: faker.date.future(),
      termineA: faker.date.future(),
      estPublic: true,
      estGratuit: true,
      satMinimum: faker.datatype.number({ min: 50, max: 100 }),
      recompenseJoueurs: faker.datatype.number({ min: 1000, max: 5000 }),
      donAssociation: faker.datatype.number({ min: 100, max: 1000 }),
      donPlateforme: faker.datatype.number({ min: 10, max: 100 }),
      userId: user1.id,
      evenementsQuiz: {
        create: {
          quizId: quiz.id,
          score: faker.datatype.number({ min: 50, max: 100 }),
          questionId: quiz.questions[0].id,
          reponseId: 1,
          userId: user1.id,
        },
      },
    },
  });

  // Seed donations
  const donation = await prisma.don.create({
    data: {
      sponsorId: sponsorInc.id,
      evenementId: event.id,
      montant: faker.datatype.number({ min: 1000, max: 5000 }),
    },
  });

  // Seed association donations
  await prisma.associationDon.create({
    data: {
      donId: donation.id,
      associationId: mathClub.id,
    },
  });

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
