import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const IS_VERCEL = !!process.env.VERCEL;
const DATA_FILE = IS_VERCEL
  ? '/tmp/data/trip_logs.json'
  : path.join(__dirname, '..', 'data', 'trip_logs.json');
const SEED_FILE = path.join(__dirname, '..', 'data', 'trip_logs.json');

function ensureFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    if (IS_VERCEL && fs.existsSync(SEED_FILE)) {
      fs.copyFileSync(SEED_FILE, DATA_FILE);
    } else {
      fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
    }
  }
}

export function readTripLogs() {
  try {
    ensureFile();
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTripLogs(logs) {
  ensureFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(logs, null, 2), 'utf8');
}

function normalizeSegment(input) {
  const now = new Date();
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const date = (input.date || now.toISOString().slice(0, 10)).toString().trim();
  const day = (input.day || days[now.getDay()]).toString().trim();
  const time_slot = (
    input.time_slot ||
    `${String(now.getHours()).padStart(2, '0')}:00`
  )
    .toString()
    .trim();
  const route_no = (input.route_no || '').toString().trim();
  const from_stop = (input.from_stop || '').toString().trim();
  const to_stop = (input.to_stop || '').toString().trim();
  const travel_time = Number(input.travel_time);
  const validCrowd = ['Low', 'Medium', 'High'];
  const crowd = validCrowd.includes(input.crowd) ? input.crowd : 'Medium';

  if (!route_no || !from_stop || !to_stop || !Number.isFinite(travel_time) || travel_time <= 0) {
    return null;
  }

  return {
    id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date,
    day,
    time_slot,
    route_no,
    from_stop,
    to_stop,
    travel_time: Math.round(travel_time * 10) / 10,
    crowd,
    lat: typeof input.lat === 'number' ? input.lat : null,
    lng: typeof input.lng === 'number' ? input.lng : null,
    createdAt: now.toISOString(),
  };
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// GET /api/trip-logs
router.get('/', (req, res) => {
  try {
    const { route_no } = req.query;
    let logs = readTripLogs();
    if (route_no) {
      const target = route_no.trim().toLowerCase();
      logs = logs.filter((l) => l.route_no.toLowerCase() === target);
    }

    const routeStats = {};
    for (const log of logs) {
      if (!routeStats[log.route_no]) {
        routeStats[log.route_no] = { count: 0, totalMinutes: 0 };
      }
      routeStats[log.route_no].count += 1;
      routeStats[log.route_no].totalMinutes += Number(log.travel_time) || 0;
    }

    res.json({
      success: true,
      count: logs.length,
      logs: [...logs].reverse(),
      routeStats,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to read trip logs', error: err.message });
  }
});

// POST /api/trip-logs (single segment or { segments: [...] })
router.post('/', (req, res) => {
  try {
    const rawItems = Array.isArray(req.body?.segments) ? req.body.segments : [req.body];
    const normalized = rawItems.map(normalizeSegment).filter(Boolean);

    if (normalized.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide valid route_no, from_stop, to_stop, and positive travel_time (minutes).',
      });
    }

    const existing = readTripLogs();
    const updated = [...existing, ...normalized];
    writeTripLogs(updated);

    res.status(201).json({
      success: true,
      added: normalized.length,
      logs: normalized,
      totalCount: updated.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to save trip log', error: err.message });
  }
});

// DELETE /api/trip-logs/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = readTripLogs();
    const filtered = existing.filter((l) => l.id !== req.params.id);
    if (filtered.length === existing.length) {
      return res.status(404).json({ success: false, message: 'Trip log not found' });
    }
    writeTripLogs(filtered);
    res.json({ success: true, totalCount: filtered.length });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete trip log', error: err.message });
  }
});

// GET /api/trip-logs/export.csv
router.get('/export.csv', (req, res) => {
  try {
    const logs = readTripLogs();
    const header = 'date,day,time_slot,route_no,from_stop,to_stop,travel_time,crowd';
    const rows = logs.map((l) =>
      [
        csvEscape(l.date),
        csvEscape(l.day),
        csvEscape(l.time_slot),
        csvEscape(l.route_no),
        csvEscape(l.from_stop),
        csvEscape(l.to_stop),
        l.travel_time,
        csvEscape(l.crowd),
      ].join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="trip_logs.csv"');
    res.send([header, ...rows].join('\n') + '\n');
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to export CSV', error: err.message });
  }
});

export default router;
