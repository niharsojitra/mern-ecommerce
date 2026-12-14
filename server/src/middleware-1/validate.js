export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join(".");
    res.status(400);
    return next(new Error(field ? `${field}: ${issue.message}` : issue.message));
  }
  req.body = result.data; // cleaned: trimmed, lowercased, unknown fields removed
  next();
};