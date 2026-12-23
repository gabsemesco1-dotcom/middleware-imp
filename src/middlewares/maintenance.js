export const maintenanceMode = (req, res, next) => {
  if (process.env.MAINTENANCE === 'true' &&
      !(req.method === 'GET' && req.path === '/health')) {
    res.set('Retry-After', '3600');
    return res.status(503).json({
      error: 'Service temporarily unavailable for maintenance'
    });
  }

  next();
};
