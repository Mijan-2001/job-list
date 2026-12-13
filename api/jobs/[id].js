const getSql = require('../../lib/db');
const clean = require('../../lib/clean');

module.exports = async (req, res) => {
  try {
    const id = String(req.query.id || '');
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
    const sql = await getSql();

    if (req.method === 'PUT') {
      const { job, error } = clean(req.body);
      if (error) return res.status(400).json({ error });
      const rows = await sql`
        UPDATE jobs SET title = ${job.title}, link = ${job.link},
               start_date = ${job.startDate}::date, end_date = ${job.endDate}::date,
               vacancy = ${job.vacancy}, grade = ${job.grade}, status = ${job.status}
        WHERE id = ${id}::int
        RETURNING id::text AS "_id", title, link,
                  to_char(start_date, 'YYYY-MM-DD') AS "startDate",
                  to_char(end_date, 'YYYY-MM-DD') AS "endDate",
                  vacancy, grade, status`;
      if (!rows.length) return res.status(404).json({ error: 'Job not found' });
      return res.status(200).json(rows[0]);
    }

    if (req.method === 'DELETE') {
      const rows = await sql`DELETE FROM jobs WHERE id = ${id}::int RETURNING id`;
      if (!rows.length) return res.status(404).json({ error: 'Job not found' });
      return res.status(200).json({ deleted: true });
    }

    res.setHeader('Allow', 'PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
};
