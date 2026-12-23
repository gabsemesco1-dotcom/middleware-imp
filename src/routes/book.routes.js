import { Router } from 'express';
import * as bookController from '../controllers/book.controller.js';
import { validate } from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import {
  createBookSchema,
  updateBookSchema
} from '../validators/book.validator.js';

const router = Router();

router.get('/', bookController.getBooks);
router.post('/', validate(createBookSchema), bookController.createBook);
router.put('/:id', validate(updateBookSchema), bookController.updateBook);

router.post('/:id/borrow', requireAuth, bookController.borrowBook);
router.post('/:id/return', requireAuth, bookController.returnBook);

export default router;
