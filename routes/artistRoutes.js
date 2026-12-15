const express = require("express");
const router = express.Router();
const verifyToken = require("../middlewares/verifyToken");
const hanyaRole = require("../middlewares/hanyaRole");

const {
  getAllArtists,
  getArtistById,
  createArtist,
  updateArtist,
  deleteArtist
} = require("../controllers/artistController");

router.get("/", getAllArtists);
router.get("/:id", getArtistById);
router.post("/", verifyToken, createArtist);
router.put("/:id", verifyToken, updateArtist);
router.delete("/:id", verifyToken, hanyaRole("admin"), deleteArtist);

module.exports = router;