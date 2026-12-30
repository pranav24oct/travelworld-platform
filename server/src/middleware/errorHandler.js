function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ error: `A record with this ${field} already exists.` });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }
  const status = err.statusCode || 500;
  if (status >= 500) {
    console.error('[Error]', err.message);
  }
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
  });
}

function notFound(_req, res) {
  return res.status(404).json({ error: 'API endpoint not found.' });
}

module.exports = { errorHandler, notFound };
