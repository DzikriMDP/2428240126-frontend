const mongoose = require("mongoose");
const Album = require("../models/albumModel");
const Artist = require("../models/artistModel");

const getAllAlbums = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.artisId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.artisId)) {
        return res.status(400).json({ message: "ID artis tidak valid" });
      }
      filter.artisId = req.query.artisId;
    }

    const albums = await Album.find(filter)
      .populate("artisId", "namaArtis genre")
      .sort({ namaAlbum: 1 });

    res.status(200).json({
      message: "Berhasil mengambil data album",
      totalData: albums.length,
      data: albums
    });
  } catch (error) {
    next(error);
  }
};

const createAlbum = async (req, res, next) => {
  try {
    const { namaAlbum, artisId } = req.body;

    if (!namaAlbum?.trim() || !artisId) {
      return res.status(400).json({ message: "Nama album dan artis wajib diisi" });
    }
    if (!mongoose.Types.ObjectId.isValid(artisId)) {
      return res.status(400).json({ message: "ID artis tidak valid" });
    }

    const artist = await Artist.findById(artisId);
    if (!artist) {
      return res.status(404).json({ message: "Data artis tidak ditemukan" });
    }

    const namaAlbumBersih = namaAlbum.trim();
    const existingAlbum = await Album.findOne({
      namaAlbum: namaAlbumBersih,
      artisId
    });
    if (existingAlbum) {
      return res.status(409).json({ message: "Album dengan nama tersebut sudah terdaftar untuk artis ini" });
    }

    const album = await Album.create({ namaAlbum: namaAlbumBersih, artisId });
    res.status(201).json({
      message: "Album berhasil ditambahkan",
      data: album
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Album dengan nama tersebut sudah terdaftar untuk artis ini" });
    }
    next(error);
  }
};

const getAlbumById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID album tidak valid" });
    }

    const album = await Album.findById(id)
      .populate("artisId", "namaArtis genre");

    if (!album) {
      return res.status(404).json({ message: "Data album tidak ditemukan" });
    }

    res.status(200).json({
      message: "Berhasil mengambil detail album",
      data: album
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllAlbums,
  getAlbumById,
  createAlbum
};
