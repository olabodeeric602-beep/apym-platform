import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
	Camera,
	CheckCircle2,
	Loader2,
	LockKeyhole,
	UserRound,
} from 'lucide-react';

import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';

export default function Profile() {
	const { user, updateProfile, updateAccount, uploadAvatar, notify } =
		useStore();

	const [name, setName] = useState(user?.name || '');
	const [birthday, setBirthday] = useState(user?.birthday || '');
	const [bio, setBio] = useState(user?.bio || '');
	const [email, setEmail] = useState(user?.email || '');
	const [password, setPassword] = useState('');
	const [avatarUrl, setAvatarUrl] = useState('');
	const [savingProfile, setSavingProfile] = useState(false);
	const [savingAccount, setSavingAccount] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		setName(user?.name || '');
		setBirthday(user?.birthday || '');
		setBio(user?.bio || '');
		setEmail(user?.email || '');
	}, [user]);

	useEffect(() => {
		let active = true;

		async function resolveAvatar() {
			if (!supabase || !user?.avatar) {
				setAvatarUrl('');
				return;
			}

			const { data, error: signedUrlError } = await supabase.storage
				.from('apym-avatars')
				.createSignedUrl(user.avatar, 3600);

			if (!active) return;

			if (signedUrlError) {
				console.warn('Unable to resolve the profile image:', signedUrlError);
				setAvatarUrl('');
			} else {
				setAvatarUrl(data.signedUrl);
			}
		}

		void resolveAvatar();

		return () => {
			active = false;
		};
	}, [user?.avatar]);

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
						{avatarUrl ? (
							<img
								src={avatarUrl}
								alt={user?.name || 'APYM member'}
							/>
						) : (
							<UserRound />
						)}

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
