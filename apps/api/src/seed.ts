import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { env } from "./env.js";
import { connectDb } from "./db.js";
import { Book } from "./models/index.js";

type SeedBook = {
  _id: string;
  title: string;
  author: string;
  category: "fiction" | "nonfiction";
  blurb: string;
  coverUrl: string;
  accent: string;
  order: number;
};

const books: SeedBook[] = [
  {
    _id: "project-hail-mary",
    title: "Project Hail Mary",
    author: "Andy Weir",
    category: "fiction",
    blurb: "A lone astronaut wakes up far from home with the fate of Earth riding on what he can remember.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780593135204-L.jpg",
    accent: "#B4532A",
    order: 1,
  },
  {
    _id: "the-midnight-library",
    title: "The Midnight Library",
    author: "Matt Haig",
    category: "fiction",
    blurb: "Between life and death, a library of unread lives offers a chance to try another path.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780525559474-L.jpg",
    accent: "#3F5E8C",
    order: 2,
  },
  {
    _id: "klara-and-the-sun",
    title: "Klara and the Sun",
    author: "Kazuo Ishiguro",
    category: "fiction",
    blurb: "An Artificial Friend watches the family she hopes to join, and the sun she believes can heal them.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780593318171-L.jpg",
    accent: "#7A4E7A",
    order: 3,
  },
  {
    _id: "atomic-habits",
    title: "Atomic Habits",
    author: "James Clear",
    category: "nonfiction",
    blurb: "Small habits compound. Clear lays out cues, cravings, and the systems that make change stick.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",
    accent: "#4E7A55",
    order: 4,
  },
  {
    _id: "sapiens",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    category: "nonfiction",
    blurb: "A brief history of how Homo sapiens went from one animal among many to the species that remade the planet.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg",
    accent: "#8A5A2A",
    order: 5,
  },
];

export async function seedBooks() {
  const videoUrl = env.SAMPLE_VIDEO_URL;
  await Book.bulkWrite(
    books.map((book) => {
      const { _id, ...fields } = book;
      return {
        updateOne: {
          filter: { _id },
          update: { $set: { ...fields, videoUrl } },
          upsert: true,
        },
      };
    }),
  );
  return Book.countDocuments();
}

function isDirectRun() {
  const entry = process.argv[1];
  if (!entry) return false;
  return import.meta.url === pathToFileURL(entry).href;
}

if (isDirectRun()) {
  try {
    await connectDb(env.MONGODB_URI);
    const count = await seedBooks();
    console.log(`seeded ${count} books`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
