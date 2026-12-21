const mongoose = require("mongoose");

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
    albumId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Album",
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