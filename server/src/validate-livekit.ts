import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { RoomServiceClient } from 'livekit-server-sdk';

dotenv.config({
	path: fileURLToPath(new URL('../server.env', import.meta.url)),
});

const url = process.env.LIVEKIT_URL;
const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

if (!url || !apiKey || !apiSecret) {
	throw new Error(
		'LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET are required.',
	);
}

if (
	apiKey.includes('YOUR_') ||
	apiSecret.includes('YOUR_') ||
	apiSecret.includes('••')
) {
	throw new Error(
		'Replace the LiveKit placeholder credentials before validation.',
	);
}

const httpUrl = url.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
const client = new RoomServiceClient(httpUrl, apiKey, apiSecret);

try {
	await client.listRooms();
	console.log('LiveKit credentials validated successfully.');
} catch (error) {
	const message = error instanceof Error ? error.message : 'Unknown error';
	throw new Error(
		`LiveKit rejected the credentials: ${message}. Confirm that LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET are from the same LiveKit project.`,
	);
}
