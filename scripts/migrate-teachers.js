// Одноразовая миграция: переносит преподавателей из data/teachers.json в таблицу teachers.
// Запуск: node scripts/migrate-teachers.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const file = path.join(__dirname, '..', 'data', 'teachers.json');
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));

  const conn = await mysql.createConnection({
    uri: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    charset: 'utf8mb4',
  });

  await conn.query(`
    CREATE TABLE IF NOT EXISTS teachers (
      id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      fio      VARCHAR(255) NOT NULL,
      subjects JSON NOT NULL,
      \`groups\` JSON NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Идемпотентно: upsert по id, без удаления существующих данных
  for (const t of list) {
    await conn.query(
      `INSERT INTO teachers (id, fio, subjects, \`groups\`) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE fio = VALUES(fio),
         subjects = VALUES(subjects), \`groups\` = VALUES(\`groups\`)`,
      [t.id, t.fio, JSON.stringify(t.subjects || []), JSON.stringify(t.groups || [])]
    );
  }

  // Счётчик AUTO_INCREMENT в MySQL сам поднимается до MAX(id)+1 после вставки
  // явных id, поэтому аналог setval из Postgres не нужен

  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM teachers');
  console.log('MIGRATED teachers:', rows[0].n);
  await conn.end();
})().catch((e) => { console.error('MIGRATION_ERROR', e.message); process.exit(1); });
