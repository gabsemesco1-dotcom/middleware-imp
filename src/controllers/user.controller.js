import * as userService from '../services/user.service.js';

// GET all users
export const getUsers = async (req, res) => {
  const users = await userService.getAllUsers();
  res.json(users);
};

// POST create user
export const createUser = async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json(user);
};

// PUT update user
export const updateUser = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const user = await userService.updateUser(id, req.body);
  res.json(user);
};