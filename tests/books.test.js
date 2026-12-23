import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.DATABASE_URL = 'file:./storage/test.db';
const { default: app } = await import('../src/app.js');
const { prisma } = await import('../src/lib/prisma.js');

let member;
let otherMember;
let librarian;
let book;

before(async () => {
  await prisma.$connect();
});

beforeEach(async () => {
  await prisma.loan.deleteMany();
  await prisma.book.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  member = await prisma.user.create({
    data: { username: 'member-one', password: 'secret1', phone: '0811111111' }
  });
  otherMember = await prisma.user.create({
    data: { username: 'member-two', password: 'secret2', phone: '0822222222' }
  });
  librarian = await prisma.user.create({
    data: {
      username: 'librarian-one',
      password: 'secret3',
      phone: '0833333333',
      role: 'LIBRARIAN'
    }
  });
  book = await prisma.book.create({
    data: { isbn: `ISBN-${Date.now()}`, title: 'Test Book', stock: 5 }
  });
});

after(async () => {
  await prisma.$disconnect();
});

test('borrow returns 201 and creates a loan while decrementing stock', async () => {
  const response = await request(app)
    .post(`/api/books/${book.id}/borrow`)
    .set('x-user-id', String(member.id));

  assert.equal(response.status, 201);
  assert.equal(response.body.userId, member.id);
  assert.equal((await prisma.book.findUnique({ where: { id: book.id } })).stock, 4);
});

test('borrow returns 401 when the user is not authenticated', async () => {
  const response = await request(app).post(`/api/books/${book.id}/borrow`);
  assert.equal(response.status, 401);
});

test('borrow returns 403 when the authenticated user is a librarian', async () => {
  const response = await request(app)
    .post(`/api/books/${book.id}/borrow`)
    .set('x-user-id', String(librarian.id));
  assert.equal(response.status, 403);
});

test('borrow returns 404 when the book does not exist', async () => {
  const response = await request(app)
    .post('/api/books/999999/borrow')
    .set('x-user-id', String(member.id));
  assert.equal(response.status, 404);
});

test('borrow returns 409 when a member already has three active loans', async () => {
  const books = await Promise.all([1, 2, 3].map((n) =>
    prisma.book.create({
      data: { isbn: `LIMIT-${n}-${Date.now()}`, title: `Limit Book ${n}`, stock: 2 }
    })
  ));
  await prisma.loan.createMany({
    data: books.map((item) => ({ userId: member.id, bookId: item.id }))
  });

  const response = await request(app)
    .post(`/api/books/${book.id}/borrow`)
    .set('x-user-id', String(member.id));

  assert.equal(response.status, 409);
});

test('maintenance mode exempts only GET /health', async () => {
  const previous = process.env.MAINTENANCE;
  process.env.MAINTENANCE = 'true';

  try {
    const health = await request(app).get('/health');
    assert.equal(health.status, 200);

    const blocked = await request(app).get('/api/books');
    assert.equal(blocked.status, 503);
    assert.equal(blocked.headers['retry-after'], '3600');
  } finally {
    if (previous === undefined) delete process.env.MAINTENANCE;
    else process.env.MAINTENANCE = previous;
  }
});

test('the borrowing member can return a book and stock is incremented', async () => {
  const loan = await prisma.loan.create({
    data: { userId: member.id, bookId: book.id }
  });
  await prisma.book.update({
    where: { id: book.id },
    data: { stock: { decrement: 1 } }
  });

  const response = await request(app)
    .post(`/api/books/${book.id}/return`)
    .set('x-user-id', String(member.id));

  assert.equal(response.status, 200);
  assert.ok(response.body.returnedAt);
  assert.equal((await prisma.loan.findUnique({ where: { id: loan.id } })).returnedAt !== null, true);
  assert.equal((await prisma.book.findUnique({ where: { id: book.id } })).stock, 5);
});

test('another member cannot return a book they did not borrow', async () => {
  await prisma.loan.create({ data: { userId: member.id, bookId: book.id } });

  const response = await request(app)
    .post(`/api/books/${book.id}/return`)
    .set('x-user-id', String(otherMember.id));

  assert.equal(response.status, 403);
});

test('a librarian can return a member loan', async () => {
  await prisma.loan.create({ data: { userId: member.id, bookId: book.id } });

  const response = await request(app)
    .post(`/api/books/${book.id}/return`)
    .set('x-user-id', String(librarian.id));

  assert.equal(response.status, 200);
});
