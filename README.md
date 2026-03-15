# Casa Bella Private Resort - Villa Reservation System

A full-stack villa reservation management system built with Node.js, Express, MongoDB, and EJS.

## Features

- User registration and login with JWT authentication
- Browse available villas with image carousels
- Make reservations with date availability checking
- User dashboard to view and manage reservations
- Admin dashboard to manage villas, upload images, and approve/reject reservations
- Responsive design for desktop and mobile

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MongoDB](https://www.mongodb.com/try/download/community) v6 or higher (running locally or a remote URI)

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd villa-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

Create a `.env` file in the project root:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017
JWT_SECRET=your-secret-key-here
ADMIN_EMAIL=admin@villasystem.com
ADMIN_PASSWORD="Admin123!@#"
```

> **Important:** If your password contains a `#` character, you **must** wrap it in double quotes. The `dotenv` library treats `#` as an inline comment delimiter, so unquoted values will be truncated.

#### Generating a JWT Secret Key

The `JWT_SECRET` is used to sign and verify authentication tokens. You should use a strong, random string. Generate one using any of these methods:

**Using Node.js (recommended):**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Using OpenSSL:**
```bash
openssl rand -hex 64
```

Copy the output and paste it as your `JWT_SECRET` value in `.env`:

```env
JWT_SECRET=paste-your-generated-key-here
```

> **Do not** use a weak or short secret in production. The key should be at least 32 characters of random data.

### 4. Start MongoDB

Make sure MongoDB is running on your machine:

```bash
# On Windows (if installed as a service, it may already be running)
mongod

# On macOS (Homebrew)
brew services start mongodb-community

# On Linux
sudo systemctl start mongod
```

### 5. Seed the admin account

```bash
npm run seed
```

This creates an admin user with the email and password defined in your `.env` file.

### 6. Start the application

```bash
# Development (auto-restarts on file changes)
npm run dev

# Production
npm start
```

The app will be available at `http://localhost:3000`.

## Default Accounts

| Role  | Email                    | Password      |
|-------|--------------------------|---------------|
| Admin | admin@villasystem.com    | Admin123!@#   |

Regular users can register through the `/register` page.

## Available Scripts

| Script         | Command              | Description                                  |
|----------------|----------------------|----------------------------------------------|
| `npm start`    | `node server.js`     | Start the production server                  |
| `npm run dev`  | `nodemon server.js`  | Start with auto-reload for development       |
| `npm test`     | `jest`               | Run the test suite (34 tests)                |
| `npm run seed` | `node scripts/seed.js` | Create the admin user from `.env` credentials |
| `npm run migrate` | `node scripts/migrate-from-mysql.js` | Migrate data from an existing MySQL/MariaDB database |

## Project Structure

```
villa-system/
├── server.js                  # Entry point - connects DB and starts server
├── src/
│   ├── app.js                 # Express app configuration
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js  # Register and login logic
│   │   ├── villaController.js # Villa CRUD operations
│   │   └── reservationController.js # Reservation management
│   ├── middleware/
│   │   ├── auth.js            # JWT verification and admin check
│   │   ├── upload.js          # Multer file upload config
│   │   └── errorHandler.js    # Global error handler
│   ├── models/
│   │   ├── User.js            # User schema (name, email, password, role)
│   │   ├── Villa.js           # Villa schema (name, price, images[])
│   │   └── Reservation.js     # Reservation schema (user, villa, dates, status)
│   ├── routes/
│   │   ├── auth.js            # POST /api/auth/register, /api/auth/login
│   │   ├── villas.js          # GET/POST/DELETE /api/villas
│   │   ├── reservations.js    # GET/POST/PATCH /api/reservations
│   │   └── views.js           # Page routes (/, /login, /register, /dashboard, /admin)
│   └── validators/
│       ├── authValidator.js
│       ├── villaValidator.js
│       └── reservationValidator.js
├── views/
│   ├── index.ejs              # Homepage with villa listings
│   ├── login.ejs              # Login page
│   ├── register.ejs           # Registration page
│   ├── user-dashboard.ejs     # User reservation dashboard
│   ├── admin-dashboard.ejs    # Admin management panel
│   ├── about.ejs              # About page
│   ├── contact.ejs            # Contact page
│   └── partials/
│       ├── header.ejs         # Shared navbar and head
│       └── footer.ejs         # Closing tags
├── public/
│   ├── css/style.css          # Stylesheet
│   └── js/gallery.js          # Image carousel logic
├── uploads/                   # Uploaded villa images (created automatically)
├── scripts/
│   ├── seed.js                # Admin seeder
│   └── migrate-from-mysql.js  # MySQL to MongoDB migration
├── tests/
│   ├── auth.test.js           # Authentication tests (10)
│   ├── villas.test.js         # Villa API tests (8)
│   └── reservations.test.js   # Reservation API tests (16)
└── docs/                      # Migration phase documentation
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and receive a JWT token

### Villas
- `GET /api/villas` - Get all villas
- `POST /api/villas` - Add a villa with images (admin, max 5 images)
- `DELETE /api/villas/:id` - Delete a villa (admin)

### Reservations
- `GET /api/reservations` - Get all reservations (admin)
- `GET /api/reservations/mine` - Get current user's reservations
- `POST /api/reservations` - Create a reservation
- `PATCH /api/reservations/:id/status` - Approve or reject (admin)

All protected routes require an `Authorization: Bearer <token>` header.

## Running Tests

Tests use an in-memory MongoDB instance, so no running database is needed:

```bash
npm test
```

## Migrating from MySQL/MariaDB

If you have an existing PHP/MariaDB villa system, you can migrate the data:

1. Ensure your MySQL database is accessible
2. Update the MySQL connection settings in `scripts/migrate-from-mysql.js`
3. Run the migration:

```bash
npm run migrate
```

The script will transfer users, villas, images, and reservations to MongoDB.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **View Engine:** EJS
- **Authentication:** JWT (jsonwebtoken + bcryptjs)
- **File Uploads:** Multer (50MB limit, JPEG/PNG/WebP/GIF)
- **Validation:** express-validator
- **Security:** Helmet, CORS
- **Testing:** Jest + Supertest + mongodb-memory-server
