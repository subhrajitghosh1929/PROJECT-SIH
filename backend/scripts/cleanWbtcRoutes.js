/**
 * Cleans backend/data/wbtc_routes.json and exports static route CSVs
 * matching the TransitMate data pipeline:
 *   1. backend/data/route_data_static.csv  (route_no,start,end,stop_name,latitude,longitude,is_estimated)
 *   2. backend/data/estimated_stops_to_verify.csv (unique stops with isEstimated=true)
 *
 * Usage: node backend/scripts/cleanWbtcRoutes.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
const INPUT_FILE = path.join(DATA_DIR, 'wbtc_routes.json');
const STATIC_CSV = path.join(DATA_DIR, 'route_data_static.csv');
const ESTIMATED_CSV = path.join(DATA_DIR, 'estimated_stops_to_verify.csv');

const STOP_TYPOS = {
  'subod mallick squre': 'Subodh Mallick Square',
  'subodh mallick squre': 'Subodh Mallick Square',
  'sealdha': 'Sealdah',
  'baguihati': 'Baguiati',
  'jadavpore': 'Jadavpur',
  'parnashri': 'Parnasree',
  'khidirpur': 'Khidderpur',
  'khidirpor': 'Khidderpur',
  'mominpor': 'Mominpur',
  'chingrihata': 'Chingrighata',
  'sapurji': 'Sapoorji',
  'park street': 'Park Street',
  'b.b.d.bag': 'BBD Bag',
  'bbd bag': 'BBD Bag',
};

function cleanStopName(name) {
  if (!name || typeof name !== 'string') return '';
  let cleaned = name
    .replace(/[.,;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const lower = cleaned.toLowerCase();
  if (STOP_TYPOS[lower]) {
    cleaned = STOP_TYPOS[lower];
  }
  return cleaned;
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function run() {
  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`Missing ${INPUT_FILE}`);
    process.exit(1);
  }

  const routes = JSON.parse(fs.readFileSync(INPUT_FILE, 'utf8'));
  let stopsCleaned = 0;
  let duplicatesRemoved = 0;

  const staticRows = ['route_no,start,end,stop_name,latitude,longitude,is_estimated'];
  const estimatedMap = new Map();

  const cleanedRoutes = routes.map((route) => {
    const origin = cleanStopName(route.origin) || route.origin;
    const destination = cleanStopName(route.destination) || route.destination;

    const rawDetails = Array.isArray(route.stopDetails) ? route.stopDetails : [];
    const dedupedDetails = [];

    for (const detail of rawDetails) {
      const cleanedName = cleanStopName(detail.name);
      if (!cleanedName) continue;
      if (cleanedName !== detail.name) stopsCleaned++;

      const prev = dedupedDetails[dedupedDetails.length - 1];
      if (prev && prev.name.toLowerCase() === cleanedName.toLowerCase()) {
        duplicatesRemoved++;
        continue;
      }

      const item = {
        name: cleanedName,
        lat: detail.lat,
        lng: detail.lng,
        isEstimated: !!detail.isEstimated,
      };
      dedupedDetails.push(item);

      staticRows.push(
        [
          csvEscape(route.routeNo),
          csvEscape(origin),
          csvEscape(destination),
          csvEscape(cleanedName),
          item.lat,
          item.lng,
          item.isEstimated,
        ].join(',')
      );

      if (item.isEstimated) {
        const key = cleanedName.toLowerCase();
        const existing = estimatedMap.get(key);
        if (existing) {
          existing.routes.add(route.routeNo);
        } else {
          estimatedMap.set(key, {
            stopName: cleanedName,
            lat: item.lat,
            lng: item.lng,
            routes: new Set([route.routeNo]),
          });
        }
      }
    }

    return {
      ...route,
      origin,
      destination,
      stops: dedupedDetails.map((d) => d.name),
      stopDetails: dedupedDetails,
    };
  });

  fs.writeFileSync(INPUT_FILE, JSON.stringify(cleanedRoutes, null, 2), 'utf8');
  fs.writeFileSync(STATIC_CSV, staticRows.join('\n') + '\n', 'utf8');

  const estimatedRows = ['stop_name,current_lat,current_lng,route_count,sample_routes'];
  const sortedEstimated = [...estimatedMap.values()].sort((a, b) => b.routes.size - a.routes.size);
  for (const entry of sortedEstimated) {
    const sampleRoutes = [...entry.routes].slice(0, 5).join(' | ');
    estimatedRows.push(
      [
        csvEscape(entry.stopName),
        entry.lat,
        entry.lng,
        entry.routes.size,
        csvEscape(sampleRoutes),
      ].join(',')
    );
  }
  fs.writeFileSync(ESTIMATED_CSV, estimatedRows.join('\n') + '\n', 'utf8');

  console.log(
    JSON.stringify(
      {
        routesProcessed: cleanedRoutes.length,
        stopsCleaned,
        duplicatesRemoved,
        totalStaticRows: staticRows.length - 1,
        uniqueEstimatedStopsToVerify: sortedEstimated.length,
      },
      null,
      2
    )
  );
}

run();
