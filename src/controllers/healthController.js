export function createHealthController(database) {
  return (_request, response) => {
    try {
      database.prepare('SELECT 1').get();
      response.status(200).json({ status: 'ok' });
    } catch (error) {
      console.error('Health check failed:', error);
      response.status(503).json({ status: 'unavailable' });
    }
  };
}
