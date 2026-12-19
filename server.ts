import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'luxora-smart-living-os' });
  });

  // Secure bridge status (never exposes secrets or tokens to client)
  app.get('/api/hardware/status', (_req, res) => {
    const homeAssistantConfigured = Boolean(
      process.env.HOME_ASSISTANT_URL && process.env.HOME_ASSISTANT_TOKEN
    );
    const mqttConfigured = Boolean(process.env.MQTT_BROKER_URL);
    const weatherApiConfigured = Boolean(process.env.WEATHER_API_KEY);

    res.json({
      homeAssistantConfigured,
      mqttConfigured,
      weatherApiConfigured,
      mode: homeAssistantConfigured || mqttConfigured ? 'hybrid_ready' : 'demo_virtual_only',
    });
  });

  // Server-side proxy for real hardware device commands
  app.post('/api/hardware/command', async (req, res) => {
    const { deviceId, patch } = req.body ?? {};
    if (!deviceId || typeof deviceId !== 'string' || !patch || typeof patch !== 'object') {
      res.status(400).json({ confirmed: false, message: 'Invalid command payload.' });
      return;
    }

    const haUrl = process.env.HOME_ASSISTANT_URL;
    const haToken = process.env.HOME_ASSISTANT_TOKEN;

    if (!haUrl || !haToken) {
      res.status(501).json({
        confirmed: false,
        mode: 'unconfigured',
        message:
          'No real Home Assistant or MQTT credentials configured on server. Add HOME_ASSISTANT_URL and HOME_ASSISTANT_TOKEN in environment secrets to enable live hardware sync.',
      });
      return;
    }

    try {
      const domain = deviceId.includes('ac')
        ? 'climate'
        : deviceId.includes('curtain')
          ? 'cover'
          : deviceId.includes('lock')
            ? 'lock'
            : deviceId.includes('fan')
              ? 'fan'
              : 'light';
      const service = patch.isOn ? 'turn_on' : 'turn_off';

      const upstream = await fetch(`${haUrl.replace(/\/$/, '')}/api/services/${domain}/${service}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${haToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ entity_id: `luxora.${deviceId}` }),
      });

      if (!upstream.ok) {
        res.status(502).json({
          confirmed: false,
          message: `Hardware bridge responded with HTTP ${upstream.status}.`,
        });
        return;
      }

      res.json({ confirmed: true, deviceId, timestamp: new Date().toISOString() });
    } catch {
      res.status(502).json({
        confirmed: false,
        message: 'Failed to contact configured Home Assistant bridge.',
      });
    }
  });

  // Weather endpoint (returns honest simulation indicator if API key missing)
  app.get('/api/weather', async (_req, res) => {
    const key = process.env.WEATHER_API_KEY;
    const city = process.env.WEATHER_CITY || 'San Francisco';
    if (!key) {
      res.json({ live: false, source: 'simulated', message: 'WEATHER_API_KEY not configured.' });
      return;
    }
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${key}`
      );
      if (!response.ok) {
        res.json({ live: false, source: 'simulated', message: 'Weather API unavailable.' });
        return;
      }
      const data = await response.json();
      res.json({
        live: true,
        source: 'api',
        tempC: data.main?.temp,
        humidity: data.main?.humidity,
        condition: data.weather?.[0]?.main?.toLowerCase() ?? 'clear',
      });
    } catch {
      res.json({ live: false, source: 'simulated' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUXORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LUXORA server:', err);
  process.exit(1);
});
