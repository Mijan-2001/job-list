const API = '/api/jobs';
const tbody = document.getElementById('tbody');
const emptyMsg = document.getElementById('empty');
const sortMenu = document.getElementById('sortMenu');
let jobs = [];
let editingId = null;
let adding = false;
let sortBy = 'newest';

// ---------- helpers ----------
const todayStr = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const daysBetween = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

async function api(path = '', options = {}) {
  const res = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// red = end date passed or status Completed, yellow = 3 days (or less) left, blue = otherwise
const WARNING_DAYS = 3;
const isExpired = (job) => daysBetween(job.endDate, todayStr()) < 0;

function rowColor(job) {
  // red if the end date has passed OR status is manually set to Completed
  if (isExpired(job) || job.status === 'Completed') return 'red';
  const left = daysBetween(job.endDate, todayStr());
  if (left <= WARNING_DAYS) return 'yellow';
  return 'blue';
}

const sorters = {
  newest: null, // server already returns newest first
  endAsc: (a, b) => a.endDate.localeCompare(b.endDate),
  endDesc: (a, b) => b.endDate.localeCompare(a.endDate),
  title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
  vacancy: (a, b) => b.vacancy - a.vacancy,
};
const sortedJobs = () => (sorters[sortBy] ? [...jobs].sort(sorters[sortBy]) : jobs);

// ---------- rendering ----------
function statusSelect(value, disabled) {
  return `<select name="status" ${disabled ? 'disabled' : ''}>
    <option ${value === 'Pending' ? 'selected' : ''}>Pending</option>
    <option ${value === 'Completed' ? 'selected' : ''}>Completed</option>
  </select>`;
}

function viewRow(job, sl) {
  const color = rowColor(job);
  const expired = isExpired(job);
  const status = expired ? 'Completed' : job.status;
  const url = safeUrl(job.link);
  const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(job.title)}</a>` : esc(job.title);
  return `<tr class="${color}" data-id="${job._id}">
    <td class="sl">${sl}</td>
    <td>${title}</td>
    <td>${esc(job.startDate)}</td>
    <td>${esc(job.endDate)}</td>
    <td>${esc(job.vacancy)}</td>
    <td>${esc(job.grade)}</td>
    <td>${statusSelect(status, expired).replace('name="status"', 'data-act="status"')}</td>
    <td><button data-act="edit">Edit</button> <button class="danger" data-act="delete">Delete</button></td>
  </tr>`;
}

function formRow(job = {}, sl = 'New') {
  return `<tr class="form" data-id="${job._id || ''}">
    <td class="sl">${sl}</td>
    <td>
      <input name="title" placeholder="Job title" value="${esc(job.title)}" required>
      <input name="link" placeholder="Job link (https://...)" value="${esc(job.link)}">
    </td>
    <td><input type="date" name="startDate" value="${esc(job.startDate)}"></td>
    <td><input type="date" name="endDate" value="${esc(job.endDate)}"></td>
    <td><input type="number" min="0" name="vacancy" value="${esc(job.vacancy ?? 1)}"></td>
    <td><input name="grade" placeholder="e.g. Grade 9" value="${esc(job.grade)}"></td>
    <td>${statusSelect(job.status || 'Pending', false)}</td>
    <td><button class="primary" data-act="save">Save</button> <button data-act="cancel">Cancel</button></td>
  </tr>`;
}

function render() {
  let html = adding ? formRow() : '';
  sortedJobs().forEach((job, i) => {
    html += job._id === editingId ? formRow(job, i + 1) : viewRow(job, i + 1);
  });
  tbody.innerHTML = html;
  emptyMsg.hidden = adding || jobs.length > 0;
}

// ---------- actions ----------
async function load() {
  try {
    jobs = await api('?today=' + todayStr());
    render();
  } catch (err) {
    alert('Could not load jobs: ' + err.message);
  }
}

function readForm(tr) {
  const get = (n) => tr.querySelector(`[name="${n}"]`).value;
  return {
    title: get('title'), link: get('link'), startDate: get('startDate'),
    endDate: get('endDate'), vacancy: get('vacancy'), grade: get('grade'), status: get('status'),
  };
}

async function saveRow(tr) {
  const id = tr.dataset.id;
  try {
    await api(id ? '/' + id : '', { method: id ? 'PUT' : 'POST', body: JSON.stringify(readForm(tr)) });
    adding = false;
    editingId = null;
    await load();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteRow(id) {
  if (!confirm('Delete this job?')) return;
  try {
    await api('/' + id, { method: 'DELETE' });
    await load();
  } catch (err) {
    alert(err.message);
  }
}

async function changeStatus(id, status) {
  const job = jobs.find((j) => j._id === id);
  try {
    await api('/' + id, { method: 'PUT', body: JSON.stringify({ ...job, status }) });
    job.status = status;
  } catch (err) {
    alert(err.message);
  }
  render();
}

// ---------- events ----------
document.getElementById('addBtn').addEventListener('click', () => {
  adding = true;
  editingId = null;
  render();
  tbody.querySelector('input[name="title"]')?.focus();
});

// sort menu
sortMenu.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-sort]');
  if (!btn) return;
  sortBy = btn.dataset.sort;
  sortMenu.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
  sortMenu.open = false;
  render();
});
document.addEventListener('click', (e) => { if (!sortMenu.contains(e.target)) sortMenu.open = false; });

tbody.addEventListener('click', (e) => {
  // open the date picker as soon as a date field is clicked
  if (e.target.matches('input[type="date"]')) { try { e.target.showPicker(); } catch {} return; }

  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const tr = btn.closest('tr');
  const id = tr.dataset.id;
  switch (btn.dataset.act) {
    case 'edit': editingId = id; adding = false; render(); break;
    case 'cancel': editingId = null; adding = false; render(); break;
    case 'save': saveRow(tr); break;
    case 'delete': deleteRow(id); break;
  }
});

tbody.addEventListener('change', (e) => {
  if (e.target.dataset.act === 'status') changeStatus(e.target.closest('tr').dataset.id, e.target.value);
});

load();
// refresh colors/status every minute so rows change color without a reload
setInterval(() => { if (!adding && !editingId) load(); }, 60000);