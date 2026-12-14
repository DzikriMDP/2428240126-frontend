const express = require("express");
const router = express.Router();

const {
  getAllSongs,
  getSongById,
  createSong,
  updateSong,
  deleteSong
} = require("../controllers/songController");

// GET semua lagu
router.get("/", getAllSongs);

// GET detail lagu berdasarkan ID
router.get("/:id", getSongById);

// POST menambahkan lagu
router.post("/", createSong);

// PUT memperbarui lagu
router.put("/:id", updateSong);

// DELETE menghapus lagu
router.delete("/:id", deleteSong);

module.exports = router;