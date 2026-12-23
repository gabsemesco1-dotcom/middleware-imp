import { prisma } from '../lib/prisma.js';

export const getAllBooks = () => prisma.book.findMany({
  include: { category: true }
});

export const createBook = (data) => prisma.book.create({
  data,
  include: { category: true }
});

export const updateBook = (id, data) => prisma.book.update({
  where: { id },
  data,
  include: { category: true }
});

export const borrowBook = async (bookId, userId) => prisma.$transaction(async (tx) => {
  const activeLoans = await tx.loan.count({
    where: { userId, returnedAt: null }
  });

  if (activeLoans >= 3) {
    const error = new Error('A member cannot have more than 3 unreturned loans');
    error.status = 409;
    throw error;
  }

  const book = await tx.book.findUnique({ where: { id: bookId } });
  if (!book) {
    const error = new Error('Book not found');
    error.status = 404;
    throw error;
  }

  // Conditional update prevents two concurrent requests borrowing the last copy.
  const stockUpdate = await tx.book.updateMany({
    where: { id: bookId, stock: { gt: 0 } },
    data: { stock: { decrement: 1 } }
  });

  if (stockUpdate.count === 0) {
    const error = new Error('No copies of this book are currently available');
    error.status = 409;
    throw error;
  }

  return tx.loan.create({
    data: { bookId, userId },
    include: {
      book: true,
      user: { select: { id: true, username: true } }
    }
  });
});

export const returnBook = async (bookId, user) => prisma.$transaction(async (tx) => {
  const activeLoanFilter = { bookId, returnedAt: null };
  const loan = await tx.loan.findFirst({
    where: user.role === 'LIBRARIAN'
      ? activeLoanFilter
      : { ...activeLoanFilter, userId: user.id },
    orderBy: { borrowedAt: 'asc' }
  });

  if (!loan) {
    const anotherMemberHasLoan = user.role !== 'LIBRARIAN'
      ? await tx.loan.findFirst({ where: activeLoanFilter, select: { id: true } })
      : null;

    const error = new Error(
      anotherMemberHasLoan
        ? 'Only the borrowing member or a librarian may return this book'
        : 'No active loan found for this book'
    );
    error.status = anotherMemberHasLoan ? 403 : 404;
    throw error;
  }

  const returnedAt = new Date();
  const updatedLoan = await tx.loan.update({
    where: { id: loan.id },
    data: { returnedAt },
    include: { book: true }
  });

  await tx.book.update({
    where: { id: bookId },
    data: { stock: { increment: 1 } }
  });

  return updatedLoan;
});
