const getSql = require('../../lib/db');
const clean = require('../../lib/clean');

module.exports = async (req, res) => {
  try {
    const sql = await getSql();

    if (req.method === 'GET') {
      // The browser sends its own local date so "today" matches the user's timezone
      const q = String(req.query.today || '');
      const today = /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : new Date().toISOString().slice(0, 10);
      // Expired jobs become Completed automatically
      await sql`UPDATE jobs SET status = 'Completed' WHERE end_date < ${today}::date AND status <> 'Completed'`;
      const rows = await sql`
        SELECT id::text AS "_id", title, link,
               to_char(start_date, 'YYYY-MM-DD') AS "startDate",
               to_char(end_date, 'YYYY-MM-DD') AS "endDate",
               vacancy, grade, status
        FROM jobs ORDER BY created_at DESC, id DESC`;
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      const { job, error } = clean(req.body);
      if (error) return res.status(400).json({ error });
      const rows = await sql`
        INSERT INTO jobs (title, link, start_date, end_date, vacancy, grade, status)
        VALUES (${job.title}, ${job.link}, ${job.startDate}::date, ${job.endDate}::date, ${job.vacancy}, ${job.grade}, ${job.status})
        RETURNING id::text AS "_id", title, link,
                  to_char(start_date, 'YYYY-MM-DD') AS "startDate",
                  to_char(end_date, 'YYYY-MM-DD') AS "endDate",
                  vacancy, grade, status`;
      return res.status(201).json(rows[0]);
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
};
