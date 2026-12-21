const express = require("express");
const router = express.Router();
const verifyToken = require("../middlewares/verifyToken");
const { getAllAlbums, getAlbumById, createAlbum } = require("../controllers/albumController");

router.get("/", getAllAlbums);
router.get("/:id", getAlbumById);
router.post("/", verifyToken, createAlbum);

module.exports = router;
