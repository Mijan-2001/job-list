const { neon } = require('@neondatabase/serverless');

let ready;

// Returns a tagged-template SQL function; creates the table on first use
module.exports = async function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const sql = neon(process.env.DATABASE_URL);
  if (!ready) {
    ready = sql`
      CREATE TABLE IF NOT EXISTS jobs (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        link TEXT NOT NULL DEFAULT '',
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        vacancy INTEGER NOT NULL DEFAULT 0,
        grade TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`.catch((err) => { ready = null; throw err; });
  }
  await ready;
  return sql;
};
