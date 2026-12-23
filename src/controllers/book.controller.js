import * as bookService from '../services/book.service.js';

export const getBooks = async (req, res) => {
  const books = await bookService.getAllBooks();
  res.json(books);
};

export const createBook = async (req, res) => {
  const book = await bookService.createBook(req.body);
  res.status(201).json(book);
};

export const updateBook = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid book ID' });
  }
  const book = await bookService.updateBook(id, req.body);
  res.json(book);
};

export const borrowBook = async (req, res, next) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return res.status(400).json({ error: 'Invalid book ID' });
  }

  if (req.user.role !== 'MEMBER') {
    return res.status(403).json({ error: 'Only members may borrow books' });
  }

  try {
    const loan = await bookService.borrowBook(bookId, req.user.id);
    res.status(201).json(loan);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    next(error);
  }
};

export const returnBook = async (req, res, next) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return res.status(400).json({ error: 'Invalid book ID' });
  }

  try {
    const loan = await bookService.returnBook(bookId, req.user);
    res.json(loan);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    next(error);
  }
};
