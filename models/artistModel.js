const mongoose = require("mongoose");

const artistSchema = new mongoose.Schema(
  {
    namaArtis: {
      type: String,
      required: true,
      trim: true
    },
    genre: {
      type: String,
      trim: true
    },
    deskripsi: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

const Artist = mongoose.model("Artist", artistSchema);

module.exports = Artist;