require("dotenv").config();

const mongoose = require("mongoose");
const Album = require("./models/albumModel");
const Song = require("./models/songModel");

async function main() {
  if (!process.env.DB_URI) {
    throw new Error("DB_URI belum diisi di file .env");
  }

  await mongoose.connect(process.env.DB_URI);

  try {
    const legacySongs = await Song.collection
      .find({ album: { $exists: true }, albumId: { $exists: false } })
      .toArray();
    let migrated = 0;
    let skipped = 0;

    for (const song of legacySongs) {
      const namaAlbum = song.album?.namaAlbum?.trim();
      if (!namaAlbum || !song.artisId) {
        skipped += 1;
        continue;
      }

      const album = await Album.findOneAndUpdate(
        { namaAlbum, artisId: song.artisId },
        { $setOnInsert: { namaAlbum, artisId: song.artisId } },
        { upsert: true, new: true, runValidators: true }
      );

      await Song.collection.updateOne(
        { _id: song._id },
        { $set: { albumId: album._id }, $unset: { album: "" } }
      );
      migrated += 1;
    }

    console.log(`Migrasi album selesai: ${migrated} lagu dipindahkan, ${skipped} dilewati.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Gagal memigrasikan album: ${error.message}`);
  process.exitCode = 1;
});
