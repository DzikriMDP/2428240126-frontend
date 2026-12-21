const mongoose = require("mongoose");

const albumSchema = new mongoose.Schema(
  {
    namaAlbum: {
      type: String,
      required: true,
      trim: true
    },
    artisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artist",
      required: true
    }
  },
  {
    timestamps: true
  }
);

albumSchema.index({ artisId: 1, namaAlbum: 1 }, { unique: true });

const Album = mongoose.model("Album", albumSchema);

module.exports = Album;
