// Start from the backend folder: node --env-file=.env ../simulator/simulator.mjs
// Units: soil moisture %, air temperature °C, air humidity %, water flow L/min, reservoir %.
// Timestamps are UTC ISO-8601. Values are synthetic.
const API = process.env.API_URL ?? 'http://localhost:3000/api/v1';
const INTERVAL = Number(process.env.SIM_INTERVAL_MS ?? 5000);
const { SEED_PASSWORD, INGEST_KEY } = process.env;
if (!SEED_PASSWORD || !INGEST_KEY) throw new Error('SEED_PASSWORD and INGEST_KEY are required');

async function call(path, { token, body, key } = {}) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
      ...(key ? { 'x-api-key': key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 409) return null; // already exists
  if (!res.ok) throw new Error(path + ' -> ' + res.status);
  return res.json();
}

// metric: [normal min, normal max, abnormal value]
const PROFILES = {
  SOIL_MOISTURE: [35, 55, 12],
  AIR_TEMPERATURE: [18, 30, 44],
  AIR_HUMIDITY: [40, 70, 15],
  WATER_FLOW: [8, 15, 60],
  RESERVOIR_LEVEL: [50, 90, 8],
};

const { accessToken: token } = await call('/auth/login', { body: { email: 'manager@green.test', password: SEED_PASSWORD } });
const [farm] = await call('/farms', { token });
for (const name of ['Zone A', 'Zone B', 'Zone C', 'Zone D']) await call('/zones', { token, body: { name, farmId: farm.id } });
const zones = (await call('/zones?limit=100', { token })).filter((z) => z.farmId === farm.id);

const metrics = Object.keys(PROFILES);
const sensors = Array.from({ length: 20 }, (_, i) => ({
  serial: 'SIM-green-' + String(i + 1).padStart(2, '0'),
  metric: metrics[i % metrics.length],
  zoneId: zones[Math.floor(i / metrics.length) % zones.length].id,
  silentUntil: 0,
  abnormalUntil: 0,
  last: null,
}));
for (const { serial, metric, zoneId } of sensors) await call('/devices', { token, body: { serial, metric, zoneId } });
console.log(sensors.length + ' sensors, every ' + INTERVAL + ' ms. Ctrl+C to stop.');

async function tick() {
  const now = Date.now();
  const readings = [];
  for (const s of sensors) {
    if (Math.random() < 0.005) s.silentUntil = now + 60_000; // disconnection
    if (Math.random() < 0.01) s.abnormalUntil = now + 30_000; // abnormal episode
    if (now < s.silentUntil) continue;
    const [min, max, bad] = PROFILES[s.metric];
    const value = now < s.abnormalUntil ? bad : Number((min + Math.random() * (max - min)).toFixed(1));
    if (s.last && Math.random() < 0.02) readings.push(s.last); // duplicate
    const late = Math.random() < 0.02 ? 45_000 : 0; // out of order
    s.last = { serial: s.serial, value, recordedAt: new Date(now - late).toISOString() };
    readings.push(s.last);
  }
  if (!readings.length) return;
  const r = await call('/telemetry', { key: INGEST_KEY, body: { readings } });
  console.log(new Date().toISOString(), 'accepted', r.accepted, 'duplicates', r.duplicates, 'rejected', r.rejected.length);
}

// The next tick is scheduled after the current one, so slow requests never pile up.
async function loop() {
  try {
    await tick();
  } catch (error) {
    console.error('API unavailable, retrying:', error.message);
  }
  setTimeout(loop, INTERVAL);
}
loop();
