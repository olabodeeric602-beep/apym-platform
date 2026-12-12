import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { Link, useNavigate } from 'react-router-dom';

import { ArrowLeft, ArrowRight, ShieldCheck, Mail } from 'lucide-react';

import { useStore } from '../lib/store';
import { chapters } from '../lib/data';

export function Login() {
	const { login } = useStore();

	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	const nav = useNavigate();

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();

		setBusy(true);
		setError('');

		try {
			await login(email, password);
			nav('/app');
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: 'Unable to sign in. Please try again.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<AuthFrame
			title='Welcome back.'
			subtitle='Sign in to continue to your APYM community.'
		>
			<form
				onSubmit={submit}
				className='auth-form'
			>
				<label>
					Email address
					<input
						type='email'
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder='you@example.com'
						autoComplete='email'
						required
					/>
				</label>

				<label>
					Password
					<input
						type='password'
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						placeholder='Enter your password'
						autoComplete='current-password'
						required
					/>
				</label>

				{error && <p className='form-error'>{error}</p>}

				<button
					className='btn-primary full'
					disabled={busy}
				>
					{busy ? 'Signing in…' : 'Sign in'}
					<ArrowRight size={17} />
				</button>
			</form>

			<p className='auth-switch'>
				New to APYM? <Link to='/register'>Create an account</Link>
			</p>
		</AuthFrame>
	);
}

export function Register() {
	const { register } = useStore();

	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [chapter, setChapter] = useState('Abia');
	const [password, setPassword] = useState('');

	const [done, setDone] = useState(false);
	const [needsConfirmation, setNeedsConfirmation] = useState(false);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	const nav = useNavigate();

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();

		setError('');
		setBusy(true);

		try {
			const result = await register(name, email, password, chapter);

			setNeedsConfirmation(result.needsEmailConfirmation);
			setDone(true);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: 'Unable to create your account. Please try again.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<AuthFrame
			title='Your voice belongs here.'
			subtitle='Start your APYM community journey.'
		>
			{done ? (
				<div className='success-panel'>
					{needsConfirmation ? (
						<>
							<Mail size={36} />

							<h3>Check your email, {name}.</h3>

							<p>
								Your registration has been submitted. Supabase has sent you an
								email confirmation link. Open that email and confirm your
								address before signing in.
							</p>

							<p>
								After confirming your email, return here and sign in. Your APYM
								membership will remain pending until it is reviewed by an
								authorized administrator.
							</p>

							<button
								className='btn-primary full'
								onClick={() => nav('/login')}
							>
								Go to sign in <ArrowRight size={17} />
							</button>
						</>
					) : (
						<>
							<ShieldCheck size={36} />

							<h3>Welcome to APYM, {name}.</h3>

							<p>
								Your account has been created successfully. Your membership
								status is pending administrator review.
							</p>

							<button
								className='btn-primary full'
								onClick={() => nav('/app')}
							>
								Enter community <ArrowRight size={17} />
							</button>
						</>
					)}
				</div>
			) : (
				<form
					onSubmit={submit}
					className='auth-form'
				>
					<label>
						Full name
						<input
							value={name}
							onChange={(e) => setName(e.target.value)}
							required
							placeholder='Your full name'
							autoComplete='name'
						/>
					</label>

					<label>
						Email address
						<input
							type='email'
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							required
							placeholder='you@example.com'
							autoComplete='email'
						/>
					</label>

					<label>
						Chapter / location
						<select
							value={chapter}
							onChange={(e) => setChapter(e.target.value)}
							required
						>
							{chapters.map((c) => (
								<option
									key={c}
									value={c}
								>
									{c}
								</option>
							))}
						</select>
					</label>

					<label>
						Create password
						<input
							type='password'
							minLength={6}
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							required
							placeholder='At least 6 characters'
							autoComplete='new-password'
						/>
					</label>

					{error && <p className='form-error'>{error}</p>}

					<button
						className='btn-primary full'
						disabled={busy}
					>
						{busy ? 'Creating account…' : 'Create account'}
						<ArrowRight size={17} />
					</button>

					<p className='auth-hint'>
						Your account will be created through APYM's secure authentication
						system. Membership approval is handled separately by authorized
						administrators.
					</p>
				</form>
			)}

			<p className='auth-switch'>
				Already a member? <Link to='/login'>Sign in</Link>
			</p>
		</AuthFrame>
	);
}

function AuthFrame({
	title,
	subtitle,
	children,
}: {
	title: string;
	subtitle: string;
	children: ReactNode;
}) {
	return (
		<div className='auth-page'>
			<div className='auth-art'>
				<Link
					to='/'
					className='auth-back'
				>
					<ArrowLeft size={16} />
					Back to homepage
				</Link>

				<div>
					<img
						src='/images/apym-logo.png'
						alt='APYM logo'
					/>

					<h2>
						One movement.
						<br />
						<em>Many voices.</em>
					</h2>

					<p>Together, we enhance the voice of the youths.</p>
				</div>

				<span>APYM · COMMUNITY PLATFORM</span>
			</div>

			<div className='auth-side'>
				<div className='auth-box'>
					<div className='section-kicker'>APYM MEMBER PORTAL</div>

					<h1>{title}</h1>

					<p>{subtitle}</p>

					{children}
				</div>
			</div>
		</div>
	);
}
