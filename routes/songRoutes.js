const express = require("express");
const router = express.Router();
const verifyToken = require("../middlewares/verifyToken");
const hanyaRole = require("../middlewares/hanyaRole");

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
router.post("/", verifyToken, createSong);

// PUT memperbarui lagu
router.put("/:id", verifyToken, updateSong);

// DELETE menghapus lagu
router.delete("/:id", verifyToken, hanyaRole("admin"), deleteSong);

module.exports = router;