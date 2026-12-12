import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import meetingsRouter from './routes/meetings.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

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

app.use((_req, res) => {
	res.status(404).json({ error: 'API endpoint not found.' });
});

app.listen(PORT, () => {
	console.log(`APYM backend running at http://localhost:${PORT}`);
	console.log(`Frontend allowed at ${frontendUrl}`);
});
