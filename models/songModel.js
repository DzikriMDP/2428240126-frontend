const mongoose = require("mongoose");

const albumSchema = new mongoose.Schema(
  {
    namaAlbum: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    _id: false
  }
);

const songSchema = new mongoose.Schema(
  {
    judul: {
      type: String,
      required: true,
      trim: true
    },
    artisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artist",
      required: true
    },
    album: {
      type: albumSchema,
      required: true
    },
    tahunRilis: {
      type: Number,
      required: true,
      min: 1900
    },
    durasiDetik: {
      type: Number,
      required: true,
      min: 1
    }
  },
  {
    timestamps: true
  }
);

const Song = mongoose.model("Song", songSchema);

module.exports = Song;