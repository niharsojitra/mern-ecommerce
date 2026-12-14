const notFound =  (req, res, next) => {
    res.status(404);
    next(new Error(`Not found: ${req.originalUrl}`));

}

const errorHandler = (err, req, res, next) => {
  let status = res.statusCode === 200 ? 500 : res.statusCode;
  if (err.name === "CastError") status = 400;
  if (err.name === "ValidationError") status = 400;
  if (err.name === "MulterError") status = 400;
  res.status(status).json({
    message: err.message,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

export {
    notFound,
    errorHandler
}