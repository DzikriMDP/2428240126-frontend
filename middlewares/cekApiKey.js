function cekApiKey(req, res, next) {
  if (req.method === "GET") {
    return next();
  }

  if ((req.headers.authorization || "").startsWith("Bearer ")) {
    return next();
  }

  const apiKey = req.headers["x-api-key"];

  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({
      status: "error",
      message: "API key tidak valid atau tidak ditemukan",
      data: null
    });
  }

  next();
}

module.exports = cekApiKey;