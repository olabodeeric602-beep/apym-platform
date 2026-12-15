import { useState, type FormEvent } from 'react';
import { ArrowRight, Facebook, Instagram, Linkedin, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';

import { supabase } from '../lib/supabase';

export default function Footer() {
	const [email, setEmail] = useState('');
	const [status, setStatus] = useState('');
	const [busy, setBusy] = useState(false);

	async function subscribe(event: FormEvent) {
		event.preventDefault();

		if (!supabase) {
			setStatus('Newsletter signup will be available after backend setup.');
			return;
		}

		setBusy(true);
		setStatus('');

		try {
			const { error } = await supabase.from('newsletter_signups').insert({
				email: email.trim().toLowerCase(),
			});

			if (error) throw error;

			setEmail('');
			setStatus('Thank you. You are now on the APYM update list.');
		} catch (error) {
			setStatus(
				error instanceof Error
					? error.message
					: 'Unable to complete your signup.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<footer className='footer'>
			<div className='footer-newsletter'>
				<div>
					<span className='section-kicker'>STAY CONNECTED</span>
					<h2>Updates for a stronger youth movement.</h2>
				</div>
				<form onSubmit={subscribe}>
					<label>
						<span>Email address</span>
						<input
							type='email'
							name='newsletter-email'
							value={email}
							onChange={(event) => setEmail(event.target.value)}
							placeholder='you@example.com'
							required
						/>
					</label>
					<button
						className='btn-primary'
						disabled={busy}
					>
						{busy ? 'Joining...' : 'Join updates'}
						<ArrowRight size={16} />
					</button>
					<p aria-live='polite'>{status}</p>
				</form>
			</div>

			<div className='footer-main'>
				<div className='brand footer-brand'>
					<img
						src='/images/apym-logo.png'
						alt='APYM'
					/>
					<span>
						APYM<small>TOGETHER, WE ENHANCE THE VOICE OF THE YOUTHS</small>
					</span>
				</div>
				<p>
					A connected platform for youth inclusion, responsible leadership and
					community advancement.
				</p>
				<div className='footer-links'>
					<a href='/#about'>About</a>
					<a href='/#chapters'>Chapters</a>
					<Link to='/register'>Become a member</Link>
					<Link to='/login'>Member portal</Link>
				</div>
				<div className='footer-social'>
					<a
						href='https://www.facebook.com'
						aria-label='Facebook'
					>
						<Facebook />
					</a>
					<a
						href='https://www.instagram.com'
						aria-label='Instagram'
					>
						<Instagram />
					</a>
					<a
						href='https://www.linkedin.com'
						aria-label='LinkedIn'
					>
						<Linkedin />
					</a>
					<a
						href='https://www.youtube.com'
						aria-label='YouTube'
					>
						<Youtube />
					</a>
				</div>
			</div>

			<div className='footer-bottom'>
				<span>
					© {new Date().getFullYear()} Progressive Youths for Good Governance
					Forum in Abia.
				</span>
				<span>Built for connection, participation and progress.</span>
			</div>
		</footer>
	);
}
