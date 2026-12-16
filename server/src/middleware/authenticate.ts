import type { NextFunction, Request, Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type APYMUser = {
	id: string;
	name: string;
	email: string;
	role: string;
	chapter_id: string | null;
	membership_status: string;
};

declare global {
	namespace Express {
		interface Request {
			apym?: {
				user: APYMUser;
				supabase: SupabaseClient;
			};
		}
	}
}

export async function authenticate(
	req: Request,
	res: Response,
	next: NextFunction,
) {
	try {
		const authorization = req.headers.authorization;

		if (!authorization?.startsWith('Bearer ')) {
			res.status(401).json({ error: 'Authentication required.' });
			return;
		}

		const token = authorization.slice(7);

		const url = process.env.SUPABASE_URL;
		const key =
			process.env.SUPABASE_SECRET_KEY ||
			process.env.SUPABASE_ANON_KEY;

		if (!url || !key) {
			res
				.status(500)
				.json({ error: 'Supabase server configuration is missing.' });
			return;
		}

		const client = createClient(url, key, {
			auth: {
				persistSession: false,
				autoRefreshToken: false,
			},
			global: {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			},
		});

		const { data: authData, error: authError } =
			await client.auth.getUser(token);

		if (authError || !authData.user) {
			res.status(401).json({ error: 'Your session is invalid or expired.' });
			return;
		}

		const { data: profile, error: profileError } = await client
			.from('profiles')
			.select('id, full_name, email, role, chapter_id, membership_status')
			.eq('id', authData.user.id)
			.maybeSingle();

		if (profileError || !profile) {
			res.status(403).json({ error: 'APYM member profile not found.' });
			return;
		}

		if (profile.membership_status !== 'approved') {
			res.status(403).json({ error: 'Your APYM membership is not approved.' });
			return;
		}

		req.apym = {
			user: {
				id: profile.id,
				name: profile.full_name || 'APYM Member',
				email: profile.email || authData.user.email || '',
				role: profile.role,
				chapter_id: profile.chapter_id,
				membership_status: profile.membership_status,
			},
			supabase: client,
		};

		next();
	} catch (error) {
		console.error('Authentication error:', error);
		res.status(500).json({ error: 'Unable to verify your account.' });
	}
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
	const role = req.apym?.user.role;

	if (!['chapter_admin', 'state_admin', 'super_admin'].includes(role || '')) {
		res.status(403).json({
			error: 'Only authorised APYM administrators can perform this action.',
		});
		return;
	}

	next();
}
