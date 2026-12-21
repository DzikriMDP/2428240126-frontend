
const mongoose = require("mongoose");
const Song = require("../models/songModel");
const Artist = require("../models/artistModel");
const Album = require("../models/albumModel");

const getAlbumName = (album) =>
  typeof album === "string" ? album.trim() : album?.namaAlbum?.trim();

const findOrCreateAlbum = (namaAlbum, artisId) =>
  Album.findOneAndUpdate(
    { namaAlbum, artisId },
    { $setOnInsert: { namaAlbum, artisId } },
    { upsert: true, new: true, runValidators: true }
  );

// Mengambil semua lagu dengan filter, pagination, sorting, dan projection
const getAllSongs = async (req, res, next) => {
  try {
    const {
      artis,
      page = 1,
      limit = 10,
      sort = "-createdAt",
      fields
    } = req.query;

    const filter = {};

    // Filter berdasarkan nama artis
    if (artis) {
      const artist = await Artist.findOne({
        namaArtis: {
          $regex: artis,
          $options: "i"
        }
      });

      if (!artist) {
        return res.status(200).json({
          message: "Data lagu tidak ditemukan",
          data: [],
          pagination: {
            page: Number(page),
            limit: Number(limit),
            totalData: 0,
            totalPages: 0
          }
        });
      }

      filter.artisId = artist._id;
    }

    // Validasi pagination
    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const dataLimit = Math.min(
      Math.max(parseInt(limit, 10) || 10, 1),
      100
    );

    const skip = (currentPage - 1) * dataLimit;

    // Sorting hanya menggunakan field yang diizinkan
    const allowedSortFields = [
      "judul",
      "tahunRilis",
      "durasiDetik",
      "createdAt"
    ];

    let sortQuery = {};
    const sortFields = sort.split(",");

    sortFields.forEach((field) => {
      const sortField = field.startsWith("-")
        ? field.substring(1)
        : field;

      if (allowedSortFields.includes(sortField)) {
        sortQuery[sortField] = field.startsWith("-") ? -1 : 1;
      }
    });

    if (Object.keys(sortQuery).length === 0) {
      sortQuery = { createdAt: -1 };
    }

    // Projection hanya menggunakan field yang diizinkan
    const allowedFields = [
      "judul",
      "artisId",
      "albumId",
      "tahunRilis",
      "durasiDetik",
      "createdAt",
      "updatedAt"
    ];

    let projection = {};

    if (fields) {
      fields.split(",").forEach((field) => {
        if (allowedFields.includes(field)) {
          projection[field] = 1;
        }
      });

      // Tetap sertakan artisId agar populate dapat bekerja
      projection.artisId = 1;
    }

    const songs = await Song.find(filter)
      .select(projection)
      .populate("artisId", "namaArtis genre deskripsi")
      .populate("albumId", "namaAlbum artisId")
      .sort(sortQuery)
      .skip(skip)
      .limit(dataLimit);

    const totalData = await Song.countDocuments(filter);

    res.status(200).json({
      message: "Berhasil mengambil data lagu",
      data: songs,
      pagination: {
        page: currentPage,
        limit: dataLimit,
        totalData,
        totalPages: Math.ceil(totalData / dataLimit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Mengambil satu lagu berdasarkan ID
const getSongById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID lagu tidak valid"
      });
    }

    const song = await Song.findById(id)
      .populate("artisId", "namaArtis genre deskripsi")
      .populate("albumId", "namaAlbum artisId");

    if (!song) {
      return res.status(404).json({
        message: "Data lagu tidak ditemukan"
      });
    }

    res.status(200).json({
      message: "Berhasil mengambil detail lagu",
      data: song
    });
  } catch (error) {
    next(error);
  }
};

// Membuat lagu baru
const createSong = async (req, res, next) => {
  try {
    const {
      judul,
      artis,
      artisId,
      album,
      albumId,
      tahunRilis,
      durasiDetik
    } = req.body;

    if (!judul || (!artis && !artisId) || (!album && !albumId) ||
        tahunRilis === undefined || durasiDetik === undefined) {
      return res.status(400).json({
        message: "judul, artis/artisId, album, tahunRilis, dan durasiDetik wajib diisi"
      });
    }

    let artist;

    // Mencari artis berdasarkan ID atau nama
    if (artisId) {
      if (!mongoose.Types.ObjectId.isValid(artisId)) {
        return res.status(400).json({
          message: "ID artis tidak valid"
        });
      }

      artist = await Artist.findById(artisId);
    } else {
      artist = await Artist.findOne({
        namaArtis: artis
      });
    }

    if (!artist) {
      return res.status(404).json({
        message: "Data artis tidak ditemukan. Buat data artis terlebih dahulu."
      });
    }

    let albumDocument;

    if (albumId) {
      if (!mongoose.Types.ObjectId.isValid(albumId)) {
        return res.status(400).json({ message: "ID album tidak valid" });
      }

      albumDocument = await Album.findById(albumId);
      if (!albumDocument) {
        return res.status(404).json({ message: "Data album tidak ditemukan" });
      }
      if (String(albumDocument.artisId) !== String(artist._id)) {
        return res.status(400).json({ message: "Album tidak sesuai dengan artis lagu" });
      }
    } else {
      const namaAlbum = getAlbumName(album);
      if (!namaAlbum) {
        return res.status(400).json({ message: "Nama album wajib diisi" });
      }
      albumDocument = await findOrCreateAlbum(namaAlbum, artist._id);
    }

    const newSong = await Song.create({
      judul,
      artisId: artist._id,
      albumId: albumDocument._id,
      tahunRilis,
      durasiDetik
    });

    const savedSong = await Song.findById(newSong._id)
      .populate("artisId", "namaArtis genre deskripsi")
      .populate("albumId", "namaAlbum artisId");

    res.status(201).json({
      message: "Lagu berhasil ditambahkan",
      data: savedSong
    });
  } catch (error) {
    next(error);
  }
};

// Memperbarui lagu berdasarkan ID
const updateSong = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID lagu tidak valid"
      });
    }

    const {
      judul,
      artis,
      artisId,
      album,
      albumId,
      tahunRilis,
      durasiDetik
    } = req.body;

    const currentSong = await Song.findById(id).populate("albumId", "namaAlbum artisId");
    if (!currentSong) {
      return res.status(404).json({ message: "Data lagu tidak ditemukan" });
    }

    const updateData = {};

    if (judul !== undefined) {
      updateData.judul = judul;
    }

    if (tahunRilis !== undefined) {
      updateData.tahunRilis = tahunRilis;
    }

    if (durasiDetik !== undefined) {
      updateData.durasiDetik = durasiDetik;
    }

    // Memperbarui relasi artis jika dikirim
    let targetArtistId = currentSong.artisId;

    if (artisId || artis) {
      let artist;

      if (artisId) {
        if (!mongoose.Types.ObjectId.isValid(artisId)) {
          return res.status(400).json({
            message: "ID artis tidak valid"
          });
        }

        artist = await Artist.findById(artisId);
      } else {
        artist = await Artist.findOne({
          namaArtis: artis
        });
      }

      if (!artist) {
        return res.status(404).json({
          message: "Data artis tidak ditemukan"
        });
      }

      updateData.artisId = artist._id;
      targetArtistId = artist._id;
    }

    if (album !== undefined || albumId !== undefined || artisId || artis) {
      let albumDocument;

      if (albumId) {
        if (!mongoose.Types.ObjectId.isValid(albumId)) {
          return res.status(400).json({ message: "ID album tidak valid" });
        }

        albumDocument = await Album.findById(albumId);
        if (!albumDocument) {
          return res.status(404).json({ message: "Data album tidak ditemukan" });
        }
        if (String(albumDocument.artisId) !== String(targetArtistId)) {
          return res.status(400).json({ message: "Album tidak sesuai dengan artis lagu" });
        }
      } else {
        const namaAlbum = album !== undefined
          ? getAlbumName(album)
          : currentSong.albumId?.namaAlbum;
        if (!namaAlbum) {
          return res.status(400).json({ message: "Nama album wajib diisi" });
        }
        albumDocument = await findOrCreateAlbum(namaAlbum, targetArtistId);
      }

      updateData.albumId = albumDocument._id;
    }

    const updatedSong = await Song.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    )
      .populate("artisId", "namaArtis genre deskripsi")
      .populate("albumId", "namaAlbum artisId");

    if (!updatedSong) {
      return res.status(404).json({
        message: "Data lagu tidak ditemukan"
      });
    }

    res.status(200).json({
      message: "Lagu berhasil diperbarui",
      data: updatedSong
    });
  } catch (error) {
    next(error);
  }
};

// Menghapus lagu berdasarkan ID
const deleteSong = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "ID lagu tidak valid"
      });
    }

    const deletedSong = await Song.findByIdAndDelete(id);

    if (!deletedSong) {
      return res.status(404).json({
        message: "Data lagu tidak ditemukan"
      });
    }

    res.status(200).json({
      message: "Lagu berhasil dihapus",
      data: deletedSong
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSongs,
  getSongById,
  createSong,
  updateSong,
  deleteSong
};