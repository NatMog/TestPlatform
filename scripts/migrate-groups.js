// Одноразовая миграция: переносит специальности из data/groups.js в таблицу specialties.
// Запуск: node scripts/migrate-groups.js
require('dotenv').config();
const { SPECIALTIES } = require('../data/groups');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    uri: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    charset: 'utf8mb4',
  });

  await conn.query(`
    CREATE TABLE IF NOT EXISTS specialties (
      code         VARCHAR(64) PRIMARY KEY,
      name         VARCHAR(255) NOT NULL,
      courses      JSON NOT NULL,
      max_parallel JSON NOT NULL
    );
  `);

  // Идемпотентно: upsert по code, без удаления
  for (const [code, info] of Object.entries(SPECIALTIES)) {
    await conn.query(
      `INSERT INTO specialties (code, name, courses, max_parallel) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name),
         courses = VALUES(courses), max_parallel = VALUES(max_parallel)`,
      [code, info.name, JSON.stringify(info.courses), JSON.stringify(info.maxParallel)]
    );
  }

  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM specialties');
  console.log('MIGRATED specialties:', rows[0].n);
  await conn.end();
})().catch((e) => { console.error('MIGRATION_ERROR', e.message); process.exit(1); });
