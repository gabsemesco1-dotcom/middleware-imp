# NusaPerpus REST API

## Academic project overview

NusaPerpus is a REST API for basic library operations. It is implemented with
Node.js, Express 5, Prisma 6, and SQLite. Prisma models users, books,
categories, and loans, while Express exposes CRUD routes and the assignment
specific borrowing and return operations.

The project uses:

- Express 5 for the HTTP application and routing
- Prisma 6 with `@prisma/client` for database access
- SQLite as the configured database
- Zod for request-body validation
- Node.js's built-in test runner and Supertest for automated API tests

The default development server is available at `http://localhost:3000`.

## Installation and setup

### Requirements

- Node.js 20 or newer
- npm

### 1. Install dependencies

```powershell
npm install
```

### 2. Configure the environment

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

The example configuration is:

```dotenv
DATABASE_URL="file:./storage/dev.db"
PORT=3000
MAINTENANCE=false
```

`DATABASE_URL` may point to a relative SQLite database path. `PORT` controls the
HTTP listener and defaults to `3000` when it is not set.

### 3. Prepare the Prisma database

Generate the Prisma Client and synchronize the development database with the
Prisma schema:

```powershell
npm run db:generate
npm run db:push
```

- `npm run db:generate` generates `@prisma/client` from
  `prisma/schema.prisma`.
- `npm run db:push` synchronizes the SQLite database with the current Prisma
  schema without requiring migration steps.

Existing migration files are present in `prisma/migrations/` for the schema
history.

## Running the application

Start the development server with nodemon:

```powershell
npm run dev
```

Start it without nodemon:

```powershell
npm start
```

The health endpoint is:

```http
GET http://localhost:3000/health
```

A successful response is:

```json
{
  "status": "OK",
  "message": "REST API is running"
}
```

## Maintenance middleware

Maintenance mode is controlled by the `MAINTENANCE` environment variable:

```dotenv
MAINTENANCE=true
```

Set `MAINTENANCE=false` or remove the variable to restore normal operation.

When maintenance mode is enabled:

- only `GET /health` is exempt;
- every other request receives HTTP `503 Service Unavailable`;
- the response includes `Retry-After: 3600`;
- the response body contains:

  ```json
  {
    "error": "Service temporarily unavailable for maintenance"
  }
  ```

This behavior is implemented in the global maintenance middleware before the
API routes.

## Authentication and roles

The project does not include login, sessions, or signed tokens. It uses a
lightweight assignment-friendly identity header:

```http
x-user-id: 1
```

The `requireAuth` middleware validates that `x-user-id` is a positive integer,
then looks up that user in the database. The request identity and role come
from the database record rather than from additional request headers.

- `MEMBER` is the default role for a user.
- `LIBRARIAN` must be stored in the user's `role` field.

Invalid or missing `x-user-id` values receive HTTP `401`. The borrow controller
allows only members to borrow books and returns HTTP `403` for librarians.
This header mechanism is not production authentication and should be replaced
with verified sessions or signed access tokens before public deployment.

## Book borrowing and return endpoints

Existing client routes remain available at `/books`, `/users`, and
`/categories`. The borrowing operations are under `/api`.

### Borrow a book

```http
POST /api/books/:id/borrow
x-user-id: <member-user-id>
```

A successful borrow returns HTTP `201` and creates a loan whose
`returnedAt` value is initially `null`. The borrow service decrements the
book's available stock.

The borrow operation may return:

- `201` - loan created
- `401` - missing or invalid user identity
- `403` - the authenticated role is not `MEMBER`
- `404` - the book does not exist
- `409` - the member has three active loans or the book has no available stock

### Return a book

```http
POST /api/books/:id/return
x-user-id: <member-or-librarian-user-id>
```

A member may return only a loan that belongs to that member. A librarian may
return an active loan for the specified book. A successful return returns HTTP
`200`, sets `returnedAt`, and increments the book's stock.

Return operations may return:

- `200` - loan returned
- `401` - missing or invalid user identity
- `403` - another member attempts to return a loan they did not borrow
- `404` - no eligible active loan exists

## Three-active-loan restriction

A member may have no more than three loans at a time. An active loan is a loan
whose `returnedAt` field is `null`. When a member with three active loans
attempts to borrow another book, the service returns HTTP `409 Conflict`.

This business rule belongs in the service layer rather than generic
maintenance or authentication middleware because it:

- depends on database state and the member's identity;
- is a library-domain policy instead of HTTP transport or infrastructure
  behavior;
- must run together with the borrow's stock update and loan creation in one
  transaction; and
- can be reused by any future interface or entry point that uses the service.

Generic middleware is intended to handle concerns such as maintenance mode,
identity lookup, validation, and error formatting. It should not encode
member-specific loan limits or modify service data.

## Prisma transactions

Both borrowing and returning are implemented with `prisma.$transaction()`, so
their database changes commit together or roll back together.

The borrow transaction:

1. counts the member's active loans;
2. rejects a fourth active loan with HTTP `409`;
3. confirms that the book exists;
4. conditionally decrements stock only when `stock > 0`;
5. rejects the request with HTTP `409` if no copy is available; and
6. creates the loan record.

The conditional stock update also prevents two concurrent requests from
borrowing the final copy.

The return transaction:

1. finds an active loan for the book;
2. verifies that the member owns it or that the requester is a librarian;
3. sets the loan's `returnedAt` timestamp; and
4. increments the book's stock.

## Automated tests

The test suite uses Node's built-in `node:test` runner and Supertest. It
targets a dedicated SQLite test database and clears loans, books, categories,
and users before each test.

Prepare the test database once:

```powershell
$env:DATABASE_URL="file:./storage/test.db"
npx prisma db push
Remove-Item Env:DATABASE_URL
```

Then run all tests:

```powershell
npm test
```

The suite contains nine passing test cases:

1. a member can borrow a book and stock decrements;
2. borrowing without authentication returns `401`;
3. a librarian cannot borrow a book and receives `403`;
4. borrowing a missing book returns `404`;
5. borrowing with three active loans returns `409`;
6. maintenance mode exempts only `GET /health` and blocks other requests with
   `503` and `Retry-After: 3600`;
7. the borrowing member can return a book and stock increments;
8. another member cannot return a loan they did not borrow and receives
   `403`; and
9. a librarian can return a member's loan.

The test file `tests/books.test.js` sets `DATABASE_URL` for the dedicated test
database before importing the application and Prisma client.

## Evidence screenshots

The `screenshots` directory currently contains two evidence images:

### Automated tests

![Automated tests](screenshots/02-automated-tests.png)

Evidence of the Node.js test runner executing the Supertest suite.

### API health check

![API health check](screenshots/03-api-health-check.png)

Evidence of the `GET /health` endpoint returning the API status.
