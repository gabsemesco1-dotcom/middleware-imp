import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  createUserSchema,
  updateUserSchema
} from '../validators/user.validator.js';

const router = Router();

// GET all users
router.get('/', userController.getUsers);

// POST create user
router.post(
  '/',
  validate(createUserSchema),
  userController.createUser
);

// PUT update user
router.put(
  '/:id',
  validate(updateUserSchema),
  userController.updateUser
);

export default router;