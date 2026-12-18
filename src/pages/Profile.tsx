import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
	Camera,
	CheckCircle2,
	Loader2,
	LockKeyhole,
	ShieldCheck,
	UserRound,
} from 'lucide-react';

import Avatar from '../components/Avatar';
import { useStore } from '../lib/store';
import { isPlatformAdmin } from '../lib/data';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

type PublicProfile = {
	id: string;
	full_name: string;
	role: string;
	chapter_label: string | null;
	avatar_url: string | null;
	membership_status: string;
	birthday: string | null;
	bio: string | null;
	positionTitles?: string[];
};

export default function Profile() {
	const { user, updateProfile, updateAccount, uploadAvatar, notify } =
		useStore();
	const nav = useNavigate();
	const { id: routeMemberId } = useParams();
	const isPublicView =
		Boolean(routeMemberId) && routeMemberId !== user?.id;
	const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
	const [publicLoading, setPublicLoading] = useState(isPublicView);

	const [name, setName] = useState(user?.name || '');
	const [birthday, setBirthday] = useState(user?.birthday || '');
	const [bio, setBio] = useState(user?.bio || '');
	const [email, setEmail] = useState(user?.email || '');
	const [password, setPassword] = useState('');
	const [savingProfile, setSavingProfile] = useState(false);
	const [savingAccount, setSavingAccount] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!isPublicView || !routeMemberId || !supabase) {
			setPublicLoading(false);
			return;
		}

		const client = supabase;
		let active = true;

		async function loadPublicProfile() {
			setPublicLoading(true);
			setError('');

			const { data, error: profileError } = await client
				.from('profiles')
				.select(
					'id, full_name, role, chapter_label, avatar_url, membership_status, birthday, bio',
				)
				.eq('id', routeMemberId)
				.maybeSingle();

			if (!active) return;

			if (profileError) {
				setError(profileError.message);
			} else {
				const profile = (data as PublicProfile | null) || null;
				if (profile) {
					const { data: positionRows } = await client
						.from('member_positions')
						.select('ends_on, positions(title, scope)')
						.eq('member_id', profile.id);

					const positionTitles =
						(positionRows || [])
							.filter(
								(row) =>
									!row.ends_on ||
									new Date(`${row.ends_on}T23:59:59`).getTime() >= Date.now(),
							)
							.flatMap((row) => {
								const position = row.positions as
									| { title: string; scope: string }
									| { title: string; scope: string }[]
									| null;
								const items = Array.isArray(position) ? position : [position];
								return items
									.filter(
										(item): item is { title: string; scope: string } =>
											Boolean(item),
									)
									.map((item) => `${item.title} (${item.scope})`);
							});

					setPublicProfile({
						...profile,
						positionTitles: [...new Set(positionTitles)],
					});
				} else {
					setPublicProfile(null);
				}
			}
			setPublicLoading(false);
		}

		void loadPublicProfile();

		return () => {
			active = false;
		};
	}, [isPublicView, routeMemberId]);

	useEffect(() => {
		setName(user?.name || '');
		setBirthday(user?.birthday || '');
		setBio(user?.bio || '');
		setEmail(user?.email || '');
	}, [user]);

	async function saveProfile(event: FormEvent) {
		event.preventDefault();
		setSavingProfile(true);
		setError('');

		try {
			await updateProfile({ name, birthday, bio });
			notify('Your profile has been updated.');
		} catch (updateError) {
			setError(
				updateError instanceof Error
					? updateError.message
					: 'Unable to update your profile.',
			);
		} finally {
			setSavingProfile(false);
		}
	}

	async function saveAccount(event: FormEvent) {
		event.preventDefault();
		setSavingAccount(true);
		setError('');

		try {
			const result = await updateAccount({ email, password });

			setPassword('');
			notify(
				result.needsEmailConfirmation
					? 'Confirm the new email address from the message sent to you.'
					: 'Your account details have been updated.',
			);
		} catch (updateError) {
			setError(
				updateError instanceof Error
					? updateError.message
					: 'Unable to update account details.',
			);
		} finally {
			setSavingAccount(false);
		}
	}

	async function changeAvatar(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (!file) return;

		setUploading(true);
		setError('');

		try {
			await uploadAvatar(file);
			notify('Your profile image has been updated.');
		} catch (uploadError) {
			setError(
				uploadError instanceof Error
					? uploadError.message
					: 'Unable to upload your profile image.',
			);
		} finally {
			setUploading(false);
			event.target.value = '';
		}
	}

	if (isPublicView) {
		return (
			<>
				<div className='page-heading'>
					<span className='section-kicker'>MEMBER PROFILE</span>
					<h1>{publicProfile?.full_name || 'APYM member'}</h1>
					<p>Community profile</p>
				</div>

				{error && (
					<div className='panel form-error-panel' role='alert'>
						{error}
					</div>
				)}

				{publicLoading ? (
					<div className='panel empty-state'>
						<Loader2 className='spin' />
						<h3>Loading profile</h3>
					</div>
				) : publicProfile ? (
					<div className='profile-layout public-profile-layout'>
						<section className='panel profile-summary'>
							<div className='profile-photo'>
								<Avatar
									className='profile-photo-avatar'
									imagePath={publicProfile.avatar_url}
									name={publicProfile.full_name}
								/>
							</div>
							<h2>{publicProfile.full_name}</h2>
							<p>{publicProfile.chapter_label || 'APYM member'}</p>
							<span className='profile-role'>
								{publicProfile.role.replace('_', ' ')}
							</span>
							{(publicProfile.positionTitles?.length || 0) > 0 && (
								<div className='profile-positions'>
									{publicProfile.positionTitles?.map((position) => (
										<span key={position}>{position}</span>
									))}
								</div>
							)}
							<div className='profile-summary-details'>
								<span>
									<small>MEMBERSHIP</small>
									<b>{publicProfile.membership_status}</b>
								</span>
								<span>
									<small>CHAPTER</small>
									<b>{publicProfile.chapter_label || 'APYM'}</b>
								</span>
							</div>
						</section>

						<section className='panel profile-form public-profile-details'>
							<div className='profile-form-heading'>
								<UserRound />
								<div>
									<h2>About</h2>
									<p>Public APYM profile information.</p>
								</div>
							</div>
							<div className='public-profile-bio'>
								<small>BIO</small>
								<p>
									{publicProfile.bio ||
										'This member has not added a bio yet.'}
								</p>
							</div>
						</section>
					</div>
				) : (
					<div className='panel empty-state'>
						<UserRound />
						<h3>Profile unavailable</h3>
						<p>This member profile could not be found.</p>
					</div>
				)}
			</>
		);
	}

	return (
		<>
			<div className='page-heading'>
				<span className='section-kicker'>YOUR ACCOUNT</span>
				<h1>Profile & account</h1>
				<p>Keep your APYM identity, image and account details current.</p>
			</div>

			{error && (
				<div
					className='panel form-error-panel'
					role='alert'
				>
					{error}
				</div>
			)}

			<div className='profile-layout'>
				<section className='panel profile-summary'>
					<div className='profile-photo'>
						<Avatar
							className='profile-photo-avatar'
							imagePath={user?.avatar}
							name={user?.name || 'APYM member'}
						/>

						<label>
							<input
								type='file'
								accept='image/jpeg,image/png,image/webp'
								onChange={changeAvatar}
								disabled={uploading}
							/>
							<span>
								{uploading ? <Loader2 className='spin' /> : <Camera />}
								{uploading ? 'Uploading...' : 'Change image'}
							</span>
						</label>
					</div>

					<h2>{user?.name}</h2>
					<p>{user?.chapter}</p>
					<span className='profile-role'>{user?.role.replace('_', ' ')}</span>
					{(user?.positionTitles?.length || 0) > 0 && (
						<div className='profile-positions'>
							{user?.positionTitles?.map((position) => (
								<span key={position}>{position}</span>
							))}
						</div>
					)}
					{isPlatformAdmin(user?.role, user?.positionTitles) && (
						<button
							type='button'
							className='profile-admin-button'
							onClick={() => nav('/app/members')}
						>
							<ShieldCheck size={16} />
							Manage members
						</button>
					)}

					<div className='profile-summary-details'>
						<span>
							<small>MEMBERSHIP</small>
							<b>{user?.membershipStatus}</b>
						</span>
						<span>
							<small>EMAIL</small>
							<b>{user?.email}</b>
						</span>
					</div>
				</section>

				<div className='profile-forms'>
					<form
						className='panel profile-form'
						onSubmit={saveProfile}
					>
						<div className='profile-form-heading'>
							<UserRound />
							<div>
								<h2>Public profile</h2>
								<p>Information shown to approved APYM members.</p>
							</div>
						</div>

						<label>
							Full name
							<input
								value={name}
								onChange={(event) => setName(event.target.value)}
								required
							/>
						</label>

						<label>
							Birthday
							<input
								type='date'
								value={birthday}
								onChange={(event) => setBirthday(event.target.value)}
							/>
						</label>

						<label>
							Bio
							<textarea
								value={bio}
								onChange={(event) => setBio(event.target.value)}
								maxLength={500}
								placeholder='Tell the community about your interests and contribution.'
							/>
						</label>

						<button
							className='btn-primary'
							disabled={savingProfile}
						>
							{savingProfile ? (
								<Loader2 className='spin' />
							) : (
								<CheckCircle2 />
							)}
							{savingProfile ? 'Saving...' : 'Save profile'}
						</button>
					</form>

					<form
						className='panel profile-form'
						onSubmit={saveAccount}
					>
						<div className='profile-form-heading'>
							<LockKeyhole />
							<div>
								<h2>Login details</h2>
								<p>Update your email or replace your password.</p>
							</div>
						</div>

						<label>
							Email address
							<input
								type='email'
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								required
							/>
						</label>

						<label>
							New password
							<input
								type='password'
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								minLength={6}
								placeholder='Leave blank to keep the current password'
							/>
						</label>

						<button
							className='btn-primary'
							disabled={savingAccount}
						>
							{savingAccount ? (
								<Loader2 className='spin' />
							) : (
								<LockKeyhole />
							)}
							{savingAccount ? 'Updating...' : 'Update login details'}
						</button>
					</form>
				</div>
			</div>
		</>
	);
}
