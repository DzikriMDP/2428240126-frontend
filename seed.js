require("dotenv").config();

const mongoose = require("mongoose");
const Artist = require("./models/artistModel");
const Album = require("./models/albumModel");
const Song = require("./models/songModel");

const ARTISTS = [
  {
    namaArtis: "Nada Pagi",
    genre: "Pop akustik",
    deskripsi: "Proyek musik fiktif dengan lagu-lagu bernuansa hangat.",
  },
  {
    namaArtis: "Langit Sore",
    genre: "Indie pop",
    deskripsi: "Grup fiktif yang memadukan melodi pop dan suasana senja.",
  },
  {
    namaArtis: "Kota Hujan",
    genre: "Alternative",
    deskripsi: "Band fiktif dengan aransemen alternative yang dinamis.",
  },
  {
    namaArtis: "Ruang Rima",
    genre: "Folk",
    deskripsi: "Duo fiktif dengan komposisi folk dan lirik reflektif.",
  },
  {
    namaArtis: "Gelombang Kecil",
    genre: "Jazz pop",
    deskripsi: "Kolektif musik fiktif dengan sentuhan jazz ringan.",
  },
];

const SONGS = [
  { judul: "Jendela Kota", namaArtis: "Langit Sore", namaAlbum: "Pulang Sebelum Hujan", tahunRilis: 2024, durasiDetik: 228 },
  { judul: "Kertas Terbang", namaArtis: "Langit Sore", namaAlbum: "Pulang Sebelum Hujan", tahunRilis: 2024, durasiDetik: 201 },
  { judul: "Lampu di Ujung Jalan", namaArtis: "Kota Hujan", namaAlbum: "Peta Setelah Gelap", tahunRilis: 2023, durasiDetik: 246 },
  { judul: "Rintik Pertama", namaArtis: "Kota Hujan", namaAlbum: "Peta Setelah Gelap", tahunRilis: 2023, durasiDetik: 219 },
  { judul: "Pagi yang Pelan", namaArtis: "Nada Pagi", namaAlbum: "Jarak yang Dekat", tahunRilis: 2025, durasiDetik: 195 },
  { judul: "Secangkir Cerita", namaArtis: "Nada Pagi", namaAlbum: "Jarak yang Dekat", tahunRilis: 2025, durasiDetik: 212 },
  { judul: "Surat untuk Rumah", namaArtis: "Ruang Rima", namaAlbum: "Catatan di Beranda", tahunRilis: 2022, durasiDetik: 257 },
  { judul: "Pohon Kenangan", namaArtis: "Ruang Rima", namaAlbum: "Catatan di Beranda", tahunRilis: 2022, durasiDetik: 231 },
  { judul: "Warna yang Berubah", namaArtis: "Gelombang Kecil", namaAlbum: "Biru di Antara Kita", tahunRilis: 2024, durasiDetik: 238 },
  { judul: "Berjalan Tanpa Peta", namaArtis: "Gelombang Kecil", namaAlbum: "Biru di Antara Kita", tahunRilis: 2024, durasiDetik: 205 },
];

async function main() {
  if (!process.env.DB_URI) {
    throw new Error("DB_URI belum diisi di file .env");
  }

  await mongoose.connect(process.env.DB_URI);

  try {
    const artistByName = new Map();

    for (const artistData of ARTISTS) {
      const artist = await Artist.findOneAndUpdate(
        { namaArtis: artistData.namaArtis },
        { $setOnInsert: artistData },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      artistByName.set(artistData.namaArtis, artist);
    }

    for (const songData of SONGS) {
      const artist = artistByName.get(songData.namaArtis);
      const album = await Album.findOneAndUpdate(
        { namaAlbum: songData.namaAlbum, artisId: artist._id },
        { $setOnInsert: { namaAlbum: songData.namaAlbum, artisId: artist._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      const lagu = {
        judul: songData.judul,
        artisId: artist._id,
        albumId: album._id,
        tahunRilis: songData.tahunRilis,
        durasiDetik: songData.durasiDetik,
      };

      await Song.findOneAndUpdate(
        {
          judul: lagu.judul,
          artisId: lagu.artisId,
          albumId: lagu.albumId,
        },
        { $setOnInsert: lagu },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
      );
    }

    console.log(`Seed selesai: ${ARTISTS.length} artis dan ${SONGS.length} lagu tersedia.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Gagal menjalankan seed: ${error.message}`);
  process.exitCode = 1;
});