const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Validates and normalizes a job from the request body. Returns { error } or { job }.
module.exports = function clean(b = {}) {
  const job = {
    title: String(b.title || '').trim(),
    link: String(b.link || '').trim(),
    startDate: String(b.startDate || ''),
    endDate: String(b.endDate || ''),
    vacancy: Math.max(0, parseInt(b.vacancy, 10) || 0),
    grade: String(b.grade || '').trim(),
    status: b.status === 'Completed' ? 'Completed' : 'Pending',
  };
  if (!job.title) return { error: 'Job title is required' };
  if (!DATE.test(job.startDate) || !DATE.test(job.endDate)) return { error: 'Start date and end date are required' };
  if (job.endDate < job.startDate) return { error: 'End date cannot be before start date' };
  if (job.link && !/^https?:\/\//i.test(job.link)) return { error: 'Link must start with http:// or https://' };
  return { job };
};
