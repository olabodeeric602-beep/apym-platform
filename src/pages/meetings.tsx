import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
	CalendarDays,
	Clock3,
	Video,
	Users,
	Plus,
	Play,
	Square,
	Radio,
	Loader2,
	RefreshCw,
	ShieldCheck,
	LockKeyhole,
	X,
	Trash2,
	ArrowLeft,
} from 'lucide-react';

import {
	LiveKitRoom,
	RoomAudioRenderer,
	VideoConference,
} from '@livekit/components-react';

import '@livekit/components-styles';
import './meetings.css';

import { useStore } from '../lib/store';
import { supabase } from '../lib/supabase';
import ConfirmModal from '../components/ConfirmModal';

type MeetingStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';
type AccessLevel = 'leadership' | 'chapter' | 'all_members';

type MeetingConfirmation = {
	title: string;
	message: string;
	confirmLabel: string;
	action: () => void | Promise<void>;
};

type Meeting = {
	id: string;
	title: string;
	description: string | null;
	starts_at: string;
	ends_at: string | null;
	chapter_id: string | null;
	access_level: AccessLevel;
	created_by: string | null;
	status: MeetingStatus;
	started_at: string | null;
	ended_at: string | null;
	room_name: string | null;
};

type MeetingAccess = {
	token: string;
	serverUrl: string;
	roomName: string;
	meetingTitle: string;
};

const API_BASE = (
	import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

const adminRoles = ['chapter_admin', 'state_admin', 'super_admin'];

function isAdmin(role?: string) {
	return !!role && adminRoles.includes(role);
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat('en-NG', {
		dateStyle: 'full',
		timeStyle: 'short',
	}).format(new Date(value));
}

function getErrorMessage(error: unknown) {
	if (error instanceof Error) return error.message;
	return 'Something went wrong. Please try again.';
}

async function apiRequest<T>(
	path: string,
	method = 'GET',
	body?: unknown,
): Promise<T> {
	if (!supabase) {
		throw new Error('Supabase is not configured.');
	}

	const { data, error } = await supabase.auth.getSession();

	if (error) throw error;

	const accessToken = data.session?.access_token;

	if (!accessToken) {
		throw new Error('Your session has expired. Please sign in again.');
	}

	const response = await fetch(`${API_BASE}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${accessToken}`,
			'Content-Type': 'application/json',
		},
		...(body === undefined ? {} : { body: JSON.stringify(body) }),
	});

	const result = await response.json().catch(() => ({}));

	if (!response.ok) {
		throw new Error(result.error || 'The meeting request failed.');
	}

	return result as T;
}

function StatusBadge({ status }: { status: MeetingStatus }) {
	const labels: Record<MeetingStatus, string> = {
		scheduled: 'Scheduled',
		live: 'Live now',
		ended: 'Ended',
		cancelled: 'Cancelled',
	};

	return (
		<span className={`meeting-status meeting-status-${status}`}>
			{status === 'live' && <span className='meeting-live-dot' />}
			{labels[status]}
		</span>
	);
}

function MeetingCard({
	meeting,
	admin,
	busy,
	onStart,
	onEnd,
	onJoin,
	onDelete,
}: {
	meeting: Meeting;
	admin: boolean;
	busy: string | null;
	onStart: (meeting: Meeting) => void;
	onEnd: (meeting: Meeting) => void;
	onJoin: (meeting: Meeting) => void;
	onDelete: (meeting: Meeting) => void;
}) {
	const isBusy = busy === meeting.id;

	return (
		<article className='meeting-card'>
			<div className='meeting-card-top'>
				<div className='meeting-card-icon'>
					<Video size={21} />
				</div>
				<StatusBadge status={meeting.status} />
			</div>

			<h3>{meeting.title}</h3>

			<p className='meeting-description'>
				{meeting.description || 'No meeting description was provided.'}
			</p>

			<div className='meeting-detail'>
				<CalendarDays size={15} />
				<span>{formatDate(meeting.starts_at)}</span>
			</div>

			{meeting.ends_at && (
				<div className='meeting-detail'>
					<Clock3 size={15} />
					<span>Scheduled end: {formatDate(meeting.ends_at)}</span>
				</div>
			)}

			<div className='meeting-card-footer'>
				<span className='meeting-access'>
					{meeting.access_level === 'all_members'
						? 'All approved members'
						: meeting.access_level === 'chapter'
							? 'Chapter members'
							: 'Leadership'}
				</span>

				<div className='meeting-card-actions'>
					{meeting.status === 'live' && (
						<button
							className='meeting-button meeting-button-primary'
							onClick={() => onJoin(meeting)}
							disabled={isBusy || !!busy}
						>
							{isBusy ? (
								<Loader2
									className='spin'
									size={16}
								/>
							) : (
								<Video size={16} />
							)}
							Join meeting
						</button>
					)}

					{admin && meeting.status === 'scheduled' && (
						<button
							className='meeting-button meeting-button-primary'
							onClick={() => onStart(meeting)}
							disabled={isBusy || !!busy}
						>
							{isBusy ? (
								<Loader2
									className='spin'
									size={16}
								/>
							) : (
								<Play size={16} />
							)}
							Start meeting
						</button>
					)}

					{admin && meeting.status === 'live' && (
						<button
							className='meeting-button meeting-button-danger'
							onClick={() => onEnd(meeting)}
							disabled={isBusy || !!busy}
						>
							{isBusy ? (
								<Loader2
									className='spin'
									size={16}
								/>
							) : (
								<Square size={15} />
							)}
							End meeting
						</button>
					)}

					{admin &&
						(meeting.status === 'ended' ||
							meeting.status === 'cancelled') && (
							<button
								className='meeting-button meeting-button-danger'
								onClick={() => onDelete(meeting)}
								disabled={isBusy || !!busy}
							>
								{isBusy ? (
									<Loader2
										className='spin'
										size={16}
									/>
								) : (
									<Trash2 size={15} />
								)}
								Delete record
							</button>
						)}

					{meeting.status === 'scheduled' && !admin && (
						<span className='meeting-wait-label'>
							Waiting for an admin to start
						</span>
					)}
				</div>
			</div>
		</article>
	);
}

export default function Meetings() {
	const { user, notify } = useStore();
	const admin = isAdmin(user?.role);

	const [meetings, setMeetings] = useState<Meeting[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState<string | null>(null);
	const [error, setError] = useState('');

	const [showScheduler, setShowScheduler] = useState(false);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [startsAt, setStartsAt] = useState('');
	const [endsAt, setEndsAt] = useState('');
	const [accessLevel, setAccessLevel] = useState<AccessLevel>('all_members');
	const [submitting, setSubmitting] = useState(false);

	const [activeRoom, setActiveRoom] = useState<MeetingAccess | null>(null);
	const [endingRoom, setEndingRoom] = useState(false);
	const [confirmation, setConfirmation] =
		useState<MeetingConfirmation | null>(null);

	const loadMeetings = useCallback(async () => {
		setLoading(true);
		setError('');

		try {
			const result = await apiRequest<{ meetings: Meeting[] }>('/meetings');

			const sorted = [...(result.meetings || [])].sort((a, b) => {
				const order: Record<MeetingStatus, number> = {
					live: 0,
					scheduled: 1,
					ended: 2,
					cancelled: 3,
				};

				const statusDifference = order[a.status] - order[b.status];

				if (statusDifference !== 0) return statusDifference;

				return (
					new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
				);
			});

			setMeetings(sorted);
		} catch (loadError) {
			setError(getErrorMessage(loadError));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadMeetings();
	}, [loadMeetings]);

	const handleSchedule = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (!title.trim() || !startsAt) {
			notify('Please enter a meeting title and start time.');
			return;
		}

		const startDate = new Date(startsAt);

		if (Number.isNaN(startDate.getTime()) || startDate <= new Date()) {
			notify('Choose a future meeting start time.');
			return;
		}

		if (endsAt && new Date(endsAt) <= startDate) {
			notify('The meeting end time must be after its start time.');
			return;
		}

		setSubmitting(true);

		try {
			const result = await apiRequest<{ meeting: Meeting }>('/meetings', 'POST', {
				title: title.trim(),
				description: description.trim(),
				starts_at: startDate.toISOString(),
				ends_at: endsAt ? new Date(endsAt).toISOString() : null,
				access_level: accessLevel,
			});

			setTitle('');
			setDescription('');
			setStartsAt('');
			setEndsAt('');
			setAccessLevel('all_members');
			setShowScheduler(false);

			notify('Meeting scheduled successfully.');
			setMeetings((current) => [result.meeting, ...current]);
		} catch (scheduleError) {
			notify(getErrorMessage(scheduleError));
		} finally {
			setSubmitting(false);
		}
	};

	const handleStart = async (meeting: Meeting) => {
		setBusy(meeting.id);

		try {
			await apiRequest(`/meetings/${meeting.id}/start`, 'POST');
			notify('Meeting is now live.');
			setMeetings((current) =>
				current.map((item) =>
					item.id === meeting.id
						? {
								...item,
								status: 'live',
								started_at: new Date().toISOString(),
								ended_at: null,
							}
						: item,
				),
			);
		} catch (startError) {
			notify(getErrorMessage(startError));
		} finally {
			setBusy(null);
		}
	};

	const handleEnd = async (meeting: Meeting) => {
		setBusy(meeting.id);

		try {
			await apiRequest(`/meetings/${meeting.id}/end`, 'POST');

			if (activeRoom?.meetingTitle === meeting.title) {
				setActiveRoom(null);
			}

			notify('The meeting has ended.');
			setMeetings((current) =>
				current.map((item) =>
					item.id === meeting.id
						? {
								...item,
								status: 'ended',
								ended_at: new Date().toISOString(),
							}
						: item,
				),
			);
		} catch (endError) {
			notify(getErrorMessage(endError));
		} finally {
			setBusy(null);
		}
	};

	const handleDelete = async (meeting: Meeting) => {
		if (!admin) return;
		setBusy(meeting.id);

		try {
			await apiRequest(`/meetings/${meeting.id}`, 'DELETE');
			notify('Past meeting deleted.');
			setMeetings((current) =>
				current.filter((item) => item.id !== meeting.id),
			);
		} catch (deleteError) {
			notify(getErrorMessage(deleteError));
		} finally {
			setBusy(null);
		}
	};

	const confirmStart = (meeting: Meeting) => {
		setConfirmation({
			title: 'Start this meeting?',
			message: `Start "${meeting.title}" now? Eligible members will be able to join.`,
			confirmLabel: 'Start meeting',
			action: () => handleStart(meeting),
		});
	};

	const confirmEnd = (meeting: Meeting) => {
		setConfirmation({
			title: 'End this meeting?',
			message: `End "${meeting.title}" for everyone?`,
			confirmLabel: 'End meeting',
			action: () => handleEnd(meeting),
		});
	};

	const confirmDelete = (meeting: Meeting) => {
		setConfirmation({
			title: 'Delete meeting record?',
			message: `Permanently delete "${meeting.title}"? This cannot be undone.`,
			confirmLabel: 'Delete record',
			action: () => handleDelete(meeting),
		});
	};

	const handleJoin = async (meeting: Meeting) => {
		setBusy(meeting.id);

		try {
			const access = await apiRequest<MeetingAccess>(
				`/meetings/${meeting.id}/token`,
				'POST',
			);

			setActiveRoom(access);
		} catch (joinError) {
			notify(getErrorMessage(joinError));
		} finally {
			setBusy(null);
		}
	};

	const handleDisconnect = () => {
		setActiveRoom(null);
		notify('You have left the meeting.');
	};

	const handleBackToMeeting = () => {
		const chatPane = document.querySelector<HTMLElement>('.lk-chat');
		const closeButton = chatPane
			? Array.from(chatPane.querySelectorAll<HTMLButtonElement>('button')).find(
					(button) => {
						const label =
							button.getAttribute('aria-label') ||
							button.getAttribute('title') ||
							button.textContent ||
							'';
						return /close|back|return/i.test(label);
					},
				)
			: null;

		if (closeButton) {
			closeButton.click();
		} else {
			const chatToggle =
				document.querySelector<HTMLButtonElement>('.lk-chat-toggle');
			if (chatPane && chatToggle) chatToggle.click();
		}

		document
			.querySelector<HTMLElement>('.lk-video-conference')
			?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	const handleRoomEnd = async () => {
		if (!activeRoom || !admin) return;
		setEndingRoom(true);

		try {
			const meeting = meetings.find(
				(item) =>
					item.title === activeRoom.meetingTitle && item.status === 'live',
			);

			if (!meeting) {
				throw new Error('The live meeting record could not be found.');
			}

			await apiRequest(`/meetings/${meeting.id}/end`, 'POST');
			setActiveRoom(null);
			notify('The meeting has ended for everyone.');
			setMeetings((current) =>
				current.map((item) =>
					item.title === meeting.title
						? {
								...item,
								status: 'ended',
								ended_at: new Date().toISOString(),
							}
						: item,
				),
			);
		} catch (roomError) {
			notify(getErrorMessage(roomError));
		} finally {
			setEndingRoom(false);
		}
	};

	const liveMeetings = meetings.filter((item) => item.status === 'live');
	const upcomingMeetings = meetings.filter(
		(item) => item.status === 'scheduled',
	);
	const pastMeetings = meetings.filter(
		(item) => item.status === 'ended' || item.status === 'cancelled',
	);

	if (activeRoom) {
		return (
			<>
			<section className='meeting-room-page'>
				<div className='meeting-room-header'>
					<div>
						<span className='meeting-room-eyebrow'>
							<span className='meeting-live-dot' /> PYFG LIVE MEETING
						</span>
						<h1>{activeRoom.meetingTitle}</h1>
						<p>You're connected to the PYFG meeting room.</p>
					</div>

					<div className='meeting-room-header-actions'>
						{admin && (
							<button
								className='meeting-button meeting-button-danger'
								onClick={() =>
									setConfirmation({
										title: 'End this meeting?',
										message: 'End the meeting for every participant?',
										confirmLabel: 'End for everyone',
										action: handleRoomEnd,
									})
								}
								disabled={endingRoom}
							>
								{endingRoom ? (
									<Loader2
										size={16}
										className='spin'
									/>
								) : (
									<Square size={15} />
								)}
								End for everyone
							</button>
						)}

						<button
							className='meeting-button meeting-button-secondary'
							onClick={handleDisconnect}
						>
							<X size={16} />
							Leave room
						</button>
					</div>
				</div>

				<div className='meeting-video-shell'>
					<button
						type='button'
						className='meeting-back-to-video'
						onClick={handleBackToMeeting}
					>
						<ArrowLeft size={16} />
						Back to meeting
					</button>
					<LiveKitRoom
						video
						audio
						token={activeRoom.token}
						serverUrl={activeRoom.serverUrl}
						connect
						onDisconnected={handleDisconnect}
						data-lk-theme='default'
					>
						<VideoConference />
						<RoomAudioRenderer />
					</LiveKitRoom>
				</div>

				<p className='meeting-room-security'>
					<ShieldCheck size={15} />
					Your meeting connection is secured by LiveKit.
				</p>
			</section>
			<ConfirmModal
				open={Boolean(confirmation)}
				title={confirmation?.title || 'Confirm action'}
				message={confirmation?.message || 'Please confirm this action.'}
				confirmLabel={confirmation?.confirmLabel || 'Confirm'}
				danger
				onConfirm={() => {
					const action = confirmation?.action;
					setConfirmation(null);
					void action?.();
				}}
				onCancel={() => setConfirmation(null)}
			/>
			</>
		);
	}

	return (
		<>
		<section className='meetings-page'>
			<div className='meetings-heading'>
				<div>
					<span className='meetings-kicker'>
						<Radio size={14} /> PYFG COMMUNICATIONS
					</span>
					<h1>Online Meetings</h1>
					<p>
						Meet, discuss ideas and connect with PYFG members across chapters.
					</p>
				</div>

				<div className='meetings-heading-actions'>
					<button
						className='meeting-button meeting-button-secondary'
						onClick={() => void loadMeetings()}
						disabled={loading}
					>
						<RefreshCw
							size={16}
							className={loading ? 'spin' : ''}
						/>
						Refresh
					</button>

					{admin && (
						<button
							className='meeting-button meeting-button-primary'
							onClick={() => setShowScheduler((value) => !value)}
						>
							{showScheduler ? <X size={16} /> : <Plus size={17} />}
							{showScheduler ? 'Close form' : 'Schedule meeting'}
						</button>
					)}
				</div>
			</div>

			<div className='meeting-stats'>
				<div className='meeting-stat-card'>
					<span className='meeting-stat-icon'>
						<Radio size={18} />
					</span>
					<div>
						<strong>{liveMeetings.length}</strong>
						<small>Live meetings</small>
					</div>
				</div>

				<div className='meeting-stat-card'>
					<span className='meeting-stat-icon'>
						<CalendarDays size={18} />
					</span>
					<div>
						<strong>{upcomingMeetings.length}</strong>
						<small>Upcoming meetings</small>
					</div>
				</div>

				<div className='meeting-stat-card'>
					<span className='meeting-stat-icon'>
						<Users size={18} />
					</span>
					<div>
						<strong>{pastMeetings.length}</strong>
						<small>Past meetings</small>
					</div>
				</div>
			</div>

			{admin && showScheduler && (
				<form
					className='meeting-scheduler panel'
					onSubmit={handleSchedule}
				>
					<div className='meeting-form-heading'>
						<div className='meeting-card-icon'>
							<CalendarDays size={20} />
						</div>
						<div>
							<h2>Schedule a meeting</h2>
							<p>Create a meeting room for PYFG members.</p>
						</div>
					</div>

					<div className='meeting-form-grid'>
						<label className='meeting-field meeting-field-full'>
							Meeting title
							<input
								value={title}
								onChange={(event) => setTitle(event.target.value)}
								placeholder='e.g. National Executive Meeting'
								maxLength={120}
								required
							/>
						</label>

						<label className='meeting-field meeting-field-full'>
							Description
							<textarea
								value={description}
								onChange={(event) => setDescription(event.target.value)}
								placeholder='What will this meeting discuss?'
								rows={3}
								maxLength={1000}
							/>
						</label>

						<label className='meeting-field'>
							Start date and time
							<input
								type='datetime-local'
								value={startsAt}
								onChange={(event) => setStartsAt(event.target.value)}
								min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
								required
							/>
						</label>

						<label className='meeting-field'>
							End date and time (optional)
							<input
								type='datetime-local'
								value={endsAt}
								onChange={(event) => setEndsAt(event.target.value)}
								min={startsAt || undefined}
							/>
						</label>

						<label className='meeting-field meeting-field-full'>
							Who can access this meeting?
							<select
								value={accessLevel}
								onChange={(event) =>
									setAccessLevel(event.target.value as AccessLevel)
								}
							>
								<option value='all_members'>All approved members</option>
								<option value='chapter'>Members of a chapter</option>
								<option value='leadership'>Leadership only</option>
							</select>
							<small>
								Chapter access uses the chapter assigned to the meeting.
								Leadership access is currently restricted to administrators.
							</small>
						</label>
					</div>

					<div className='meeting-form-footer'>
						<span>
							<LockKeyhole size={14} /> Meeting rooms are generated
							automatically.
						</span>
						<button
							type='submit'
							className='meeting-button meeting-button-primary'
							disabled={submitting}
						>
							{submitting ? (
								<Loader2
									size={16}
									className='spin'
								/>
							) : (
								<CalendarDays size={16} />
							)}
							{submitting ? 'Scheduling...' : 'Create meeting'}
						</button>
					</div>
				</form>
			)}

			{error && (
				<div className='meeting-error'>
					<p>{error}</p>
					<button onClick={() => void loadMeetings()}>Try again</button>
				</div>
			)}

			{loading ? (
				<div className='meeting-loading'>
					<Loader2
						size={25}
						className='spin'
					/>
					<p>Loading PYFG meetings...</p>
				</div>
			) : (
				<>
					<section className='meeting-section'>
						<div className='meeting-section-heading'>
							<div>
								<span className='meeting-section-label'>HAPPENING NOW</span>
								<h2>Live meetings</h2>
							</div>
							<span className='meeting-count'>{liveMeetings.length}</span>
						</div>

						{liveMeetings.length ? (
							<div className='meeting-grid'>
								{liveMeetings.map((meeting) => (
									<MeetingCard
										key={meeting.id}
										meeting={meeting}
										admin={admin}
										busy={busy}
										onStart={confirmStart}
										onEnd={confirmEnd}
										onJoin={handleJoin}
										onDelete={confirmDelete}
									/>
								))}
							</div>
						) : (
							<div className='meeting-empty panel'>
								<span>
									<Video size={24} />
								</span>
								<h3>No live meetings right now</h3>
								<p>
									When an administrator starts a meeting, it will appear here.
								</p>
							</div>
						)}
					</section>

					<section className='meeting-section'>
						<div className='meeting-section-heading'>
							<div>
								<span className='meeting-section-label'>PLAN AHEAD</span>
								<h2>Upcoming meetings</h2>
							</div>
							<span className='meeting-count'>{upcomingMeetings.length}</span>
						</div>

						{upcomingMeetings.length ? (
							<div className='meeting-grid'>
								{upcomingMeetings.map((meeting) => (
									<MeetingCard
										key={meeting.id}
										meeting={meeting}
										admin={admin}
										busy={busy}
										onStart={confirmStart}
										onEnd={confirmEnd}
										onJoin={handleJoin}
										onDelete={confirmDelete}
									/>
								))}
							</div>
						) : (
							<div className='meeting-empty panel'>
								<span>
									<CalendarDays size={24} />
								</span>
								<h3>No upcoming meetings</h3>
								<p>There are no scheduled meetings at the moment.</p>
							</div>
						)}
					</section>

					<section className='meeting-section'>
						<div className='meeting-section-heading'>
							<div>
								<span className='meeting-section-label'>MEETING RECORD</span>
								<h2>Past meetings</h2>
							</div>
							<span className='meeting-count'>{pastMeetings.length}</span>
						</div>

						{pastMeetings.length ? (
							<div className='meeting-grid'>
								{pastMeetings.map((meeting) => (
									<MeetingCard
										key={meeting.id}
										meeting={meeting}
										admin={admin}
										busy={busy}
										onStart={confirmStart}
										onEnd={confirmEnd}
										onJoin={handleJoin}
										onDelete={confirmDelete}
									/>
								))}
							</div>
						) : (
							<div className='meeting-empty panel'>
								<span>
									<Clock3 size={24} />
								</span>
								<h3>No meeting history yet</h3>
								<p>Completed meetings will appear here.</p>
							</div>
						)}
					</section>
				</>
			)}
		</section>
		<ConfirmModal
			open={Boolean(confirmation)}
			title={confirmation?.title || 'Confirm action'}
			message={confirmation?.message || 'Please confirm this action.'}
			confirmLabel={confirmation?.confirmLabel || 'Confirm'}
			danger
			onConfirm={() => {
				const action = confirmation?.action;
				setConfirmation(null);
				void action?.();
			}}
			onCancel={() => setConfirmation(null)}
		/>
		</>
	);
}
