import { Book } from "./models/index.js";
import { createApp } from "./app.js";
import { connectDb } from "./db.js";
import { env } from "./env.js";
import { seedBooks } from "./seed.js";

await connectDb(env.MONGODB_URI);
if ((await Book.countDocuments()) === 0) {
  const count = await seedBooks();
  console.log(`seeded ${count} books`);
}

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`listening on ${env.PORT}`);
});
