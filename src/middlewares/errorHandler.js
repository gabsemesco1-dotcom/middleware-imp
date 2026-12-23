export const errorHandler = (error, req, res, next) => {
  if (error?.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }

  if (error?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this value already exists' });
  }

  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
};
