import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import meetingsRouter from './routes/meetings.js';

dotenv.config({
	path: fileURLToPath(new URL('../../.env', import.meta.url)),
});
dotenv.config({
	path: fileURLToPath(new URL('../server.env', import.meta.url)),
});

process.env.SUPABASE_URL ||= process.env.VITE_SUPABASE_URL;

if (
	!process.env.SUPABASE_SECRET_KEY ||
	process.env.SUPABASE_SECRET_KEY.includes('YOUR_')
) {
	process.env.SUPABASE_SECRET_KEY =
		process.env.SUPABASE_ANON_KEY ||
		process.env.VITE_SUPABASE_ANON_KEY ||
		process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const frontendUrl = (
	process.env.FRONTEND_URL || 'http://localhost:5173'
).replace(/\/$/, '');
const distDir = fileURLToPath(new URL('../../dist/', import.meta.url));

app.use(
	cors({
		origin: frontendUrl,
		methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization'],
	}),
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
	res.json({
		status: 'ok',
		service: 'APYM Backend',
		timestamp: new Date().toISOString(),
	});
});

app.use('/api/meetings', meetingsRouter);

app.use('/api', (_req, res) => {
	res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(express.static(distDir, { index: false }));

app.get('*', (_req, res) => {
	res.sendFile(`${distDir}/index.html`);
});

app.listen(PORT, '0.0.0.0', () => {
	console.log(`APYM backend running at http://localhost:${PORT}`);
	console.log(`Frontend allowed at ${frontendUrl}`);
});
