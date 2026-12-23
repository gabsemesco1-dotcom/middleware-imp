import { prisma } from '../lib/prisma.js';

export const getAllUsers = () => {
  return prisma.user.findMany({
    select: {
      id: true,
      username: true,
      phone: true
    }
  });
};

export const createUser = (data) => {
  return prisma.user.create({
    data,
    select: {
      id: true,
      username: true,
      phone: true
    }
  });
};

export const updateUser = (id, data) => {
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      phone: true
    }
  });
};