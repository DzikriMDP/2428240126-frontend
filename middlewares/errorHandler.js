// Membuat error dengan status HTTP tertentu
const errorHttp = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
};

// Middleware untuk endpoint yang tidak ditemukan
const notFound = (req, res, next) => {
  const error = new Error(
    `Endpoint ${req.originalUrl} tidak ditemukan`
  );

  error.statusCode = 404;

  next(error);
};

// Middleware penanganan error
const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || 500;

  // Penanganan error validasi Mongoose
  if (error.name === "ValidationError") {
    statusCode = 400;
  }

  // Penanganan ID MongoDB yang tidak valid
  if (error.name === "CastError") {
    statusCode = 400;
  }

  // Penanganan data duplikat MongoDB
  if (error.code === 11000) {
    statusCode = 409;
  }

  res.status(statusCode).json({
    message: error.message || "Terjadi kesalahan pada server"
  });
};

module.exports = {
  errorHttp,
  notFound,
  errorHandler
};