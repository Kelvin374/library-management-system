import * as bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const genres = [
  { name: "Science Fiction", slug: "science-fiction" },
  { name: "Fantasy", slug: "fantasy" },
  { name: "Mystery", slug: "mystery" },
  { name: "Non-Fiction", slug: "non-fiction" },
];

const spaces = [
  { name: "Quiet Study Pod 1", slug: "quiet-pod-1", location: "Floor 1", capacity: 1, description: "Individual quiet study pod" },
  { name: "Quiet Study Pod 2", slug: "quiet-pod-2", location: "Floor 1", capacity: 1, description: "Individual quiet study pod" },
  { name: "Group Study Room A", slug: "group-room-a", location: "Floor 2", capacity: 6, description: "Collaborative group study room" },
  { name: "Group Study Room B", slug: "group-room-b", location: "Floor 2", capacity: 8, description: "Collaborative group study room" },
  { name: "Multimedia & Audio Studio", slug: "multimedia-studio", location: "Floor 3", capacity: 4, description: "Audio and multimedia production studio" },
  { name: "Conference & Seminar Hall", slug: "conference-hall", location: "Floor 3", capacity: 30, description: "Large presentation and seminar space" },
  { name: "Silent Individual Research Carrel", slug: "silent-carrel", location: "Floor 4", capacity: 1, description: "Silent research carrel" },
];

const books = [
  // Science Fiction
  { title: "Dune", author: "Frank Herbert", isbn: "9780441013593", genre: "science-fiction" },
  { title: "Neuromancer", author: "William Gibson", isbn: "9780441569595", genre: "science-fiction" },
  { title: "The Left Hand of Darkness", author: "Ursula K. Le Guin", isbn: "9780441478125", genre: "science-fiction" },
  { title: "Foundation", author: "Isaac Asimov", isbn: "9780553293357", genre: "science-fiction" },
  // Fantasy
  { title: "The Hobbit", author: "J.R.R. Tolkien", isbn: "9780547928227", genre: "fantasy" },
  { title: "A Wizard of Earthsea", author: "Ursula K. Le Guin", isbn: "9780547773742", genre: "fantasy" },
  { title: "The Name of the Wind", author: "Patrick Rothfuss", isbn: "9780756404741", genre: "fantasy" },
  { title: "Mistborn: The Final Empire", author: "Brandon Sanderson", isbn: "9780765311788", genre: "fantasy" },
  // Mystery
  { title: "The Hound of the Baskervilles", author: "Arthur Conan Doyle", isbn: "9780141034379", genre: "mystery" },
  { title: "And Then There Were None", author: "Agatha Christie", isbn: "9780062073488", genre: "mystery" },
  { title: "The Big Sleep", author: "Raymond Chandler", isbn: "9780394758282", genre: "mystery" },
  { title: "Gone Girl", author: "Gillian Flynn", isbn: "9780307588371", genre: "mystery" },
  // Non-Fiction
  { title: "Sapiens", author: "Yuval Noah Harari", isbn: "9780062316110", genre: "non-fiction" },
  { title: "Educated", author: "Tara Westover", isbn: "9780399590504", genre: "non-fiction" },
  { title: "The Immortal Life of Henrietta Lacks", author: "Rebecca Skloot", isbn: "9781400052189", genre: "non-fiction" },
  { title: "Thinking, Fast and Slow", author: "Daniel Kahneman", isbn: "9780374533557", genre: "non-fiction" },
];

async function main() {
  const genreIds: Record<string, number> = {};
  for (const g of genres) {
    const genre = await prisma.genre.upsert({
      where: { slug: g.slug },
      update: {},
      create: g,
    });
    genreIds[genre.slug] = genre.id;
  }

  for (const s of spaces) {
    await prisma.space.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        location: s.location,
        capacity: s.capacity,
        description: s.description,
      },
      create: s,
    });
  }

  for (const b of books) {
    await prisma.book.upsert({
      where: { isbn: b.isbn },
      update: {},
      create: {
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        totalCopies: 3,
        availableCopies: 3,
        genreId: genreIds[b.genre],
      },
    });
  }

  // Seed sample users
  const readerPassword = await bcrypt.hash("password123", 10);
  const user = await prisma.user.upsert({
    where: { email: "reader@example.com" },
    update: {
      password: readerPassword,
      role: Role.PATRON,
    },
    create: {
      email: "reader@example.com",
      name: "Sample Reader",
      password: readerPassword,
      role: Role.PATRON,
    },
  });

  const librarianPassword = await bcrypt.hash("librarian123", 10);
  await prisma.user.upsert({
    where: { email: "librarian@example.com" },
    update: {
      password: librarianPassword,
      role: Role.LIBRARIAN,
    },
    create: {
      email: "librarian@example.com",
      name: "Head Librarian",
      password: librarianPassword,
      role: Role.LIBRARIAN,
    },
  });

  // Sample reviews
  const sampleBooks = await prisma.book.findMany({ take: 3, orderBy: { id: "asc" } });
  for (const [i, book] of sampleBooks.entries()) {
    await prisma.review.upsert({
      where: { userId_bookId: { userId: user.id, bookId: book.id } },
      update: {},
      create: {
        userId: user.id,
        bookId: book.id,
        rating: 5 - i,
        comment: "Seeded sample review.",
      },
    });
  }

  console.log(`Seeded ${genres.length} genres, ${spaces.length} spaces, ${books.length} books, 2 users, and ${sampleBooks.length} reviews.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
