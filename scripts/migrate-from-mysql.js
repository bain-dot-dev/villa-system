/**
 * Data Migration Script: MariaDB/MySQL → MongoDB
 *
 * Prerequisites:
 *   npm install mysql2
 *   Ensure MariaDB/MySQL is running with the villa_system database
 *   Ensure MongoDB is running
 *   Configure .env with MONGO_URI
 *
 * Usage:
 *   npm run migrate
 *
 * This script:
 *   1. Connects to both MariaDB and MongoDB
 *   2. Migrates users (preserving bcrypt password hashes)
 *   3. Migrates villas (converting image1-5 columns to images array)
 *   4. Migrates reservations (mapping old INT IDs to new ObjectIds)
 *   5. Copies uploaded images to public/uploads/
 *   6. Validates data integrity
 */

require('dotenv').config();

let mysql;
try {
  mysql = require('mysql2/promise');
} catch (e) {
  console.error('mysql2 package not installed. Run: npm install mysql2');
  process.exit(1);
}

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const User = require('../src/models/User');
const Villa = require('../src/models/Villa');
const Reservation = require('../src/models/Reservation');

const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'villa_system'
};

const OLD_UPLOADS_DIR = path.join(__dirname, '../villa system/uploads');
const NEW_UPLOADS_DIR = path.join(__dirname, '../public/uploads');

const migrate = async () => {
  console.log('=== Villa System Data Migration ===\n');

  // Connect to both databases
  console.log('Connecting to MariaDB...');
  const mysqlConn = await mysql.createConnection(MYSQL_CONFIG);
  console.log('MariaDB connected.');

  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'villa_system' });
  console.log('MongoDB connected.\n');

  // Maps to track old ID → new ObjectId
  const userIdMap = new Map();
  const villaIdMap = new Map();

  // 1. Migrate users
  console.log('--- Migrating Users ---');
  const [users] = await mysqlConn.execute('SELECT * FROM users');
  for (const user of users) {
    // PHP $2y$ hashes are compatible with bcryptjs — just replace prefix
    let password = user.password;
    if (password.startsWith('$2y$')) {
      password = '$2b$' + password.slice(4);
    }

    const newUser = await User.create({
      name: user.name,
      email: user.email,
      password: password,
      role: user.role
    });
    userIdMap.set(user.id, newUser._id);
    console.log(`  User: ${user.name} (${user.email}) → ${newUser._id}`);
  }
  console.log(`Migrated ${users.length} users.\n`);

  // 2. Migrate villas
  console.log('--- Migrating Villas ---');
  const [villas] = await mysqlConn.execute('SELECT * FROM villas');
  for (const villa of villas) {
    const images = [villa.image1, villa.image2, villa.image3, villa.image4, villa.image5]
      .filter(function(img) { return img !== null && img !== '' && img !== undefined; });

    const newVilla = await Villa.create({
      name: villa.name,
      price: parseFloat(villa.price),
      images: images
    });
    villaIdMap.set(villa.id, newVilla._id);
    console.log(`  Villa: ${villa.name} (${images.length} images) → ${newVilla._id}`);
  }
  console.log(`Migrated ${villas.length} villas.\n`);

  // 3. Migrate reservations
  console.log('--- Migrating Reservations ---');
  const [reservations] = await mysqlConn.execute('SELECT * FROM reservations');
  let skipped = 0;
  for (const res of reservations) {
    const userId = userIdMap.get(res.user_id);
    const villaId = villaIdMap.get(res.villa_id);

    if (!userId || !villaId) {
      console.warn(`  SKIPPED reservation ${res.id}: missing user (${res.user_id}) or villa (${res.villa_id}) reference`);
      skipped++;
      continue;
    }

    await Reservation.create({
      userId: userId,
      villaId: villaId,
      checkin: res.checkin,
      checkout: res.checkout,
      guests: res.guests,
      status: res.status
    });
    console.log(`  Reservation: user=${res.user_id}→${userId}, villa=${res.villa_id}→${villaId}, status=${res.status}`);
  }
  console.log(`Migrated ${reservations.length - skipped} reservations (${skipped} skipped).\n`);

  // 4. Copy uploaded images
  console.log('--- Copying Image Files ---');
  if (fs.existsSync(OLD_UPLOADS_DIR)) {
    if (!fs.existsSync(NEW_UPLOADS_DIR)) {
      fs.mkdirSync(NEW_UPLOADS_DIR, { recursive: true });
    }

    const files = fs.readdirSync(OLD_UPLOADS_DIR);
    let copied = 0;
    for (const file of files) {
      const srcPath = path.join(OLD_UPLOADS_DIR, file);
      const destPath = path.join(NEW_UPLOADS_DIR, file);
      if (fs.statSync(srcPath).isFile()) {
        fs.copyFileSync(srcPath, destPath);
        copied++;
      }
    }
    console.log(`Copied ${copied} image files.\n`);
  } else {
    console.log(`Source uploads directory not found at: ${OLD_UPLOADS_DIR}`);
    console.log('Skipping image copy. Copy files manually if needed.\n');
  }

  // 5. Validation
  console.log('--- Validation ---');
  const mongoUserCount = await User.countDocuments();
  const mongoVillaCount = await Villa.countDocuments();
  const mongoReservationCount = await Reservation.countDocuments();

  console.log(`  Users:        MySQL=${users.length}  MongoDB=${mongoUserCount}  ${users.length === mongoUserCount ? 'OK' : 'MISMATCH'}`);
  console.log(`  Villas:       MySQL=${villas.length}  MongoDB=${mongoVillaCount}  ${villas.length === mongoVillaCount ? 'OK' : 'MISMATCH'}`);
  console.log(`  Reservations: MySQL=${reservations.length}  MongoDB=${mongoReservationCount + skipped}  ${reservations.length === mongoReservationCount + skipped ? 'OK' : 'MISMATCH'}`);

  // Verify all villa images exist on disk
  const allVillas = await Villa.find();
  let missingImages = 0;
  for (const villa of allVillas) {
    for (const img of villa.images) {
      const imgPath = path.join(NEW_UPLOADS_DIR, img);
      if (!fs.existsSync(imgPath)) {
        console.warn(`  MISSING IMAGE: ${img} (villa: ${villa.name})`);
        missingImages++;
      }
    }
  }
  console.log(`  Image files: ${missingImages === 0 ? 'All present' : missingImages + ' missing'}`);

  console.log('\n=== Migration Complete ===');

  await mysqlConn.end();
  await mongoose.disconnect();
  process.exit(0);
};

migrate().catch(function(err) {
  console.error('Migration failed:', err);
  process.exit(1);
});
