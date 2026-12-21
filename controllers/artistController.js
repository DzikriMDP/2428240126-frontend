const mongoose = require("mongoose");
const Artist = require("../models/artistModel");
const Album = require("../models/albumModel");
const Song = require("../models/songModel");

// Mengambil semua data artis
const getAllArtists = async (req, res, next) => {
  try {
    const artists = await Artist.find().sort({ namaArtis: 1 });

    res.status(200).json({
      message: "Berhasil mengambil data artis",
      totalData: artists.length,
      data: artists
    });
  } catch (error) {
    next(error);
  }
};

// Mengambil detail artis berdasarkan ID
const getArtistById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID artis tidak valid"
      });
    }

    const artist = await Artist.findById(id);

    if (!artist) {
      return res.status(404).json({
        message: "Data artis tidak ditemukan"
      });
    }

    res.status(200).json({
      message: "Berhasil mengambil detail artis",
      data: artist
    });
  } catch (error) {
    next(error);
  }
};

// Menambahkan data artis
const createArtist = async (req, res, next) => {
  try {
    const { namaArtis, genre, deskripsi } = req.body;

    if (!namaArtis || !namaArtis.trim()) {
      return res.status(400).json({
        message: "Nama artis wajib diisi"
      });
    }

    const existingArtist = await Artist.findOne({
      namaArtis: {
        $regex: `^${namaArtis.trim()}$`,
        $options: "i"
      }
    });

    if (existingArtist) {
      return res.status(409).json({
        message: "Artis tersebut sudah terdaftar"
      });
    }

    const newArtist = await Artist.create({
      namaArtis,
      genre,
      deskripsi
    });

    res.status(201).json({
      message: "Artis berhasil ditambahkan",
      data: newArtist
    });
  } catch (error) {
    next(error);
  }
};

// Memperbarui data artis
const updateArtist = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { namaArtis, genre, deskripsi } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID artis tidak valid"
      });
    }

    if (
      namaArtis !== undefined &&
      (!namaArtis || !namaArtis.trim())
    ) {
      return res.status(400).json({
        message: "Nama artis tidak boleh kosong"
      });
    }

    if (namaArtis !== undefined) {
      const existingArtist = await Artist.findOne({
        _id: { $ne: id },
        namaArtis: {
          $regex: `^${namaArtis.trim()}$`,
          $options: "i"
        }
      });

      if (existingArtist) {
        return res.status(409).json({
          message: "Nama artis tersebut sudah digunakan"
        });
      }
    }

    const updateData = {};

    if (namaArtis !== undefined) {
      updateData.namaArtis = namaArtis;
    }

    if (genre !== undefined) {
      updateData.genre = genre;
    }

    if (deskripsi !== undefined) {
      updateData.deskripsi = deskripsi;
    }

    const updatedArtist = await Artist.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedArtist) {
      return res.status(404).json({
        message: "Data artis tidak ditemukan"
      });
    }

    res.status(200).json({
      message: "Data artis berhasil diperbarui",
      data: updatedArtist
    });
  } catch (error) {
    next(error);
  }
};

// Menghapus data artis
const deleteArtist = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID artis tidak valid"
      });
    }

    const artist = await Artist.findById(id);

    if (!artist) {
      return res.status(404).json({
        message: "Data artis tidak ditemukan"
      });
    }

    // Artis tidak dapat dihapus jika masih memiliki lagu
    const relatedSongs = await Song.countDocuments({
      artisId: id
    });
    const relatedAlbums = await Album.countDocuments({
      artisId: id
    });

    if (relatedSongs > 0 || relatedAlbums > 0) {
      return res.status(409).json({
        message: "Artis tidak dapat dihapus karena masih memiliki lagu atau album",
        jumlahLagu: relatedSongs,
        jumlahAlbum: relatedAlbums
      });
    }

    await Artist.findByIdAndDelete(id);

    res.status(200).json({
      message: "Artis berhasil dihapus",
      data: artist
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllArtists,
  getArtistById,
  createArtist,
  updateArtist,
  deleteArtist
};