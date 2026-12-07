import express from "express";
import pg from "pg";
import axios from "axios";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

// PostgreSQL Connection using pg.Client()
const db = process.env.DATABASE_URL
  ? new pg.Client({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    })
  : new pg.Client({
      user: "postgres",
      password: "123456",
      host: "localhost",
      port: 5432,
      database: "notes_app",
    });

db.connect()
  .then(() => console.log("Connected to PostgreSQL"))
  .catch((err) => console.error("Connection error:", err.stack));

// 1. Home Route: Fetch notes from Postgres + quote from external API
app.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM notes ORDER BY id DESC");

    let quote = "Write it down before you forget it.";
    try {
      const apiRes = await axios.get("https://dummyjson.com" + "/quotes/random");
      quote = `"${apiRes.data.quote}" — ${apiRes.data.author}`;
    } catch (apiErr) {
      console.error("External API error:", apiErr.message);
    }

    res.render("index.ejs", { notes: result.rows, quote });
  } catch (err) {
    console.error("Database error:", err.message);
    res.status(500).send("Database error");
  }
});

// 2. Add a Note
app.post("/add", async (req, res) => {
  const { title, content, color } = req.body;
  try {
    await db.query(
      "INSERT INTO notes (title, content, color) VALUES ($1, $2, $3)",
      [title, content, color || "yellow"]
    );
    res.redirect("/");
  } catch (err) {
    console.error("Insert error:", err.message);
    res.status(500).send("Failed to save note");
  }
});

// 3. Delete a Note
app.post("/delete/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM notes WHERE id = $1", [req.params.id]);
    res.redirect("/");
  } catch (err) {
    console.error("Delete error:", err.message);
    res.status(500).send("Failed to delete note");
  }
});

app.listen(PORT, () => {
  console.log(`Notes App running on port ${PORT}`);
});
