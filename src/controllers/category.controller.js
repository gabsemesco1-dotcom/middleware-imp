
import * as categoryService from '../services/category.service.js';

export const getCategories = async (req, res) => {
  const categories = await categoryService.getAllCategories();
  res.json(categories);
};

export const createCategory = async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json(category);
};

export const updateCategory = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  const category = await categoryService.updateCategory(id, req.body);
  res.json(category);
};
