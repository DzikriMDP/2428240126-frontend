require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const songRoutes = require("./routes/songRoutes");
const artistRoutes = require("./routes/artistRoutes");
const albumRoutes = require("./routes/albumRoutes");
const authRoutes = require("./routes/authRoutes");

const logger = require("./middlewares/logger");
const cekApiKey = require("./middlewares/cekApiKey");
const { notFound, errorHandler } = require("./middlewares/errorHandler");

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST", "PUT", "DELETE"]
}));
app.use(express.json());
app.use(logger);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "RESTful API Lagu",
    nama: "Dzikri Cahayadi Alamsyah",
    nim: "2428240126",
    topik: 15,
    kategori: "Musik",
    resource: "Lagu",
    endpoints: {
      getAllSongs: "GET /songs",
      getSongById: "GET /songs/:id",
      filterByArtist: "GET /songs?artis=Senandung",
      createSong: "POST /songs",
      updateSong: "PUT /songs/:id",
      deleteSong: "DELETE /songs/:id",
      getAllAlbums: "GET /albums",
      getAlbumById: "GET /albums/:id",
      getAllArtists: "GET /artists",
      getArtistById: "GET /artists/:id",
      createArtist: "POST /artists",
      updateArtist: "PUT /artists/:id",
      deleteArtist: "DELETE /artists/:id",
      register: "POST /auth/register",
      login: "POST /auth/login",
      me: "GET /auth/me"
    }
  });
});

app.use("/auth", authRoutes);
app.use("/songs", cekApiKey, songRoutes);
app.use("/albums", cekApiKey, albumRoutes);
app.use("/artists", cekApiKey, artistRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 3000;
const DB_URI = process.env.DB_URI;

async function startServer() {
  if (!DB_URI) {
    throw new Error("DB_URI belum diisi di file .env");
  }

  await mongoose.connect(DB_URI);
  console.log("Berhasil terhubung ke MongoDB");

  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Gagal menjalankan server:", error.message);
    process.exitCode = 1;
  });
}

module.exports = app;