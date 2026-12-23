import express from 'express';
import userRoutes from './routes/user.routes.js';
import bookRoutes from './routes/book.routes.js';
import categoryRoutes from './routes/category.routes.js';
import { maintenanceMode } from './middlewares/maintenance.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(maintenanceMode);
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'REST API is running' });
});

app.use('/api/users', userRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/categories', categoryRoutes);

// Keep the original paths working for existing clients.
app.use('/users', userRoutes);
app.use('/books', bookRoutes);
app.use('/categories', categoryRoutes);

app.use(errorHandler);

export default app;
