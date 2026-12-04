export const notFound = (req, res) =>
  res.status(404).json({ message: `Not found: ${req.originalUrl}` });
export const errorHandler = (err, req, res, next) => {
  let status = res.statusCode >= 400 ? res.statusCode : 500;
  let message = err.message;
  if (err.code === 11000) {
    status = 409;
    message = `Duplicate value: ${Object.keys(err.keyValue)}`;
  }
  if (err.name === "ValidationError") status = 400;
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired token";
  }
  res.status(status).json({ message });
};
