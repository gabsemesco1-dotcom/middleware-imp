
import { prisma } from '../lib/prisma.js';

export const getAllCategories = () => {
  return prisma.category.findMany({
    include: { books: true }
  });
};

export const createCategory = (data) => {
  return prisma.category.create({
    data
  });
};

export const updateCategory = (id, data) => {
  return prisma.category.update({
    where: { id },
    data
  });
};
