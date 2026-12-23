const mysql = require('mysql2/promise');

const url = process.env.DATABASE_URL;
const hasRealDb = url && !url.includes('xxxx:PASSWORD');

let pool = null;

if (hasRealDb) {
  pool = mysql.createPool({
    uri: url,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    ssl: { rejectUnauthorized: false },
    multipleStatements: true, // нужно, если init-db.js гоняет schema.sql целиком
    charset: 'utf8mb4',
    timezone: 'Z', // писать TIMESTAMP в UTC, как это делал Postgres
  });

  pool.on('error', (err) => {
    console.error('MySQL pool error:', err);
  });
} else {
  console.warn('DATABASE_URL не настроен — БД отключена, API вернёт заглушки.');
}

module.exports = pool;
