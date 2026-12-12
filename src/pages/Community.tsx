import { useCallback, useEffect, useState } from 'react';
import {
	Heart,
	MessageCircle,
	Send,
	Plus,
	Users,
	ArrowUpRight,
	CalendarDays,
	Bell,
	Lightbulb,
	Clock,
	Video,
	Play,
	Square,
	LogIn,
	LogOut,
	Loader2,
	Lock,
	RefreshCw,
} from 'lucide-react';

import { useStore } from '../lib/store';
import { chapters } from '../lib/data';
import { supabase } from '../lib/supabase';

type Profile = {
	id: string;
	full_name: string;
	role: string;
	chapter_label: string | null;
	avatar_url: string | null;
};

type FeedPost = {
	id: string;
	author_id: string;
	content: string;
	visibility: string;
	created_at: string;
	author: Profile | null;
	likes: number;
	comments: number;
	liked: boolean;
};

type FeedComment = {
	id: string;
	post_id: string;
	author_id: string;
	content: string;
	created_at: string;
	author: Profile | null;
};

type Group = {
	id: string;
	name: string;
	description: string | null;
	chapter_id: string | null;
	is_private: boolean;
	created_by: string | null;
	created_at: string;
	chapterName?: string;
	joined?: boolean;
};

type Meeting = {
	id: string;
	title: string;
	description: string | null;
	starts_at: string;
	ends_at: string | null;
	meeting_url: string;
	chapter_id: string | null;
	access_level: 'leadership' | 'chapter' | 'all_members';
	created_by: string | null;
	status: 'scheduled' | 'live' | 'ended' | 'cancelled';
	started_at: string | null;
	ended_at: string | null;
};

const isAdminRole = (role?: string) =>
	role === 'super_admin' || role === 'state_admin' || role === 'chapter_admin';

function ErrorMessage({ message }: { message: string }) {
	if (!message) return null;

	return (
		<div
			className='panel'
			role='alert'
			style={{ padding: 14, marginBottom: 16 }}
		>
			<b>Something went wrong</b>
			<p>{message}</p>
		</div>
	);
}

function LoadingMessage({ text = 'Loading...' }: { text?: string }) {
	return (
		<div
			className='panel'
			style={{ padding: 24, textAlign: 'center' }}
		>
			<Loader2
				size={22}
				className='animate-spin'
			/>
			<p>{text}</p>
		</div>
	);
}

function PageHead({
	eyebrow,
	title,
	text,
}: {
	eyebrow: string;
	title: string;
	text: string;
}) {
	return (
		<div className='page-heading'>
			<span className='section-kicker'>{eyebrow}</span>
			<h1>{title}</h1>
			<p>{text}</p>
		</div>
	);
}

function formatDate(value: string) {
	return new Date(value).toLocaleString([], {
		dateStyle: 'medium',
		timeStyle: 'short',
	});
}

function getError(error: unknown) {
	if (error instanceof Error) return error.message;
	return 'An unexpected error occurred. Please try again.';
}

/* =========================================================
   COMMUNITY FEED
========================================================= */

export function Feed() {
	const { user, notify } = useStore();

	const [posts, setPosts] = useState<FeedPost[]>([]);
	const [content, setContent] = useState('');
	const [comments, setComments] = useState<FeedComment[]>([]);
	const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
		{},
	);
	const [expandedComments, setExpandedComments] = useState<string[]>([]);
	const [loading, setLoading] = useState(true);
	const [publishing, setPublishing] = useState(false);
	const [error, setError] = useState('');

	const approved = user?.membershipStatus === 'approved';

	const loadFeed = useCallback(async () => {
		if (!supabase || !user) return;

		setLoading(true);
		setError('');

		try {
			const { data: postRows, error: postError } = await supabase
				.from('posts')
				.select('id, author_id, content, visibility, created_at')
				.order('is_pinned', { ascending: false })
				.order('created_at', { ascending: false });

			if (postError) throw postError;

			const rows = postRows || [];
			const postIds = rows.map((post) => post.id);
			const authorIds = [...new Set(rows.map((post) => post.author_id))];

			const [profileResult, likeResult, commentResult] = await Promise.all([
				authorIds.length
					? supabase
							.from('profiles')
							.select('id, full_name, role, chapter_label, avatar_url')
							.in('id', authorIds)
					: Promise.resolve({ data: [], error: null }),

				postIds.length
					? supabase
							.from('post_likes')
							.select('post_id, member_id')
							.in('post_id', postIds)
					: Promise.resolve({ data: [], error: null }),

				postIds.length
					? supabase
							.from('comments')
							.select('id, post_id, author_id, content, created_at')
							.in('post_id', postIds)
							.order('created_at', { ascending: true })
					: Promise.resolve({ data: [], error: null }),
			]);

			if (profileResult.error) throw profileResult.error;
			if (likeResult.error) throw likeResult.error;
			if (commentResult.error) throw commentResult.error;

			const profileMap = new Map(
				(profileResult.data || []).map((profile) => [profile.id, profile]),
			);

			const likeRows = likeResult.data || [];
			const commentRows = commentResult.data || [];

			const commentAuthorIds = [
				...new Set(commentRows.map((comment) => comment.author_id)),
			];

			const commentProfilesResult = commentAuthorIds.length
				? await supabase
						.from('profiles')
						.select('id, full_name, role, chapter_label, avatar_url')
						.in('id', commentAuthorIds)
				: { data: [], error: null };

			if (commentProfilesResult.error) {
				throw commentProfilesResult.error;
			}

			const commentProfileMap = new Map(
				(commentProfilesResult.data || []).map((profile) => [
					profile.id,
					profile,
				]),
			);

			setComments(
				commentRows.map((comment) => ({
					...comment,
					author: commentProfileMap.get(comment.author_id) || null,
				})),
			);

			setPosts(
				rows.map((post) => ({
					...post,
					author: profileMap.get(post.author_id) || null,
					likes: likeRows.filter((like) => like.post_id === post.id).length,
					comments: commentRows.filter((comment) => comment.post_id === post.id)
						.length,
					liked: likeRows.some(
						(like) => like.post_id === post.id && like.member_id === user.id,
					),
				})),
			);
		} catch (err) {
			setError(getError(err));
		} finally {
			setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadFeed();
	}, [loadFeed]);

	async function publish() {
		if (!supabase || !user || !content.trim()) return;

		if (!approved) {
			notify('Your membership must be approved before publishing.');
			return;
		}

		setPublishing(true);
		setError('');

		try {
			const { error } = await supabase.from('posts').insert({
				author_id: user.id,
				content: content.trim(),
				visibility: 'members',
			});

			if (error) throw error;

			setContent('');
			notify('Your post has been published.');
			await loadFeed();
		} catch (err) {
			setError(getError(err));
		} finally {
			setPublishing(false);
		}
	}

	async function toggleLike(post: FeedPost) {
		if (!supabase || !user) return;

		if (!approved) {
			notify('Your membership must be approved before liking posts.');
			return;
		}

		try {
			if (post.liked) {
				const { error } = await supabase
					.from('post_likes')
					.delete()
					.eq('post_id', post.id)
					.eq('member_id', user.id);

				if (error) throw error;
			} else {
				const { error } = await supabase.from('post_likes').insert({
					post_id: post.id,
					member_id: user.id,
				});

				if (error) throw error;
			}

			setPosts((current) =>
				current.map((item) =>
					item.id === post.id
						? {
								...item,
								liked: !item.liked,
								likes: item.likes + (item.liked ? -1 : 1),
							}
						: item,
				),
			);
		} catch (err) {
			setError(getError(err));
		}
	}

	async function submitComment(postId: string) {
		if (!supabase || !user) return;

		const value = commentInputs[postId]?.trim();
		if (!value) return;

		if (!approved) {
			notify('Your membership must be approved before commenting.');
			return;
		}

		try {
			const { error } = await supabase.from('comments').insert({
				post_id: postId,
				author_id: user.id,
				content: value,
			});

			if (error) throw error;

			setCommentInputs((current) => ({ ...current, [postId]: '' }));
			await loadFeed();
			notify('Comment published.');
		} catch (err) {
			setError(getError(err));
		}
	}

	async function sharePost(post: FeedPost) {
		const shareText = `${post.content}\n\nShared from the APYM community.`;

		try {
			if (navigator.share) {
				await navigator.share({
					title: 'APYM Community',
					text: shareText,
				});
			} else {
				await navigator.clipboard.writeText(shareText);
				notify('Post copied. You can now share it.');
			}
		} catch {
			// Sharing may be cancelled by the user.
		}
	}

	return (
		<>
			<PageHead
				eyebrow='COMMUNITY'
				title='Community feed'
				text='Updates, conversations and ideas from across the APYM network.'
			/>

			<ErrorMessage message={error} />

			<div className='feed-layout'>
				<section>
					<div className='compose panel'>
						<div className='post-avatar'>{user?.name?.[0] || 'M'}</div>

						<div className='compose-body'>
							<textarea
								value={content}
								onChange={(event) => setContent(event.target.value)}
								placeholder='Share an update, idea or community announcement…'
								disabled={!approved || publishing}
							/>

							<div>
								<small>
									{approved
										? 'Keep conversations respectful and constructive.'
										: 'Your membership must be approved to publish.'}
								</small>

								<button
									className='btn-primary'
									onClick={publish}
									disabled={!approved || publishing || !content.trim()}
								>
									{publishing ? <Loader2 size={15} /> : <Send size={15} />}
									{publishing ? 'Publishing...' : 'Publish'}
								</button>
							</div>
						</div>
					</div>

					{loading ? (
						<LoadingMessage text='Loading community posts...' />
					) : posts.length === 0 ? (
						<div className='panel empty-state'>
							<MessageCircle />
							<h3>No posts yet</h3>
							<p>Be the first to share something with the community.</p>
						</div>
					) : (
						posts.map((post) => {
							const postComments = comments.filter(
								(comment) => comment.post_id === post.id,
							);

							const showComments = expandedComments.includes(post.id);

							return (
								<article
									className='feed-post panel'
									key={post.id}
								>
									<div className='post-author'>
										<div className='post-avatar'>
											{post.author?.full_name?.[0] || 'M'}
										</div>

										<div>
											<b>{post.author?.full_name || 'APYM Member'}</b>
											<small>
												{post.author?.role || 'Member'} ·{' '}
												{post.author?.chapter_label || 'APYM'} ·{' '}
												{formatDate(post.created_at)}
											</small>
										</div>
									</div>

									<p className='feed-copy'>{post.content}</p>

									<div className='feed-actions'>
										<button onClick={() => toggleLike(post)}>
											<Heart
												size={17}
												fill={post.liked ? 'currentColor' : 'none'}
											/>
											{post.likes} Like
										</button>

										<button
											onClick={() =>
												setExpandedComments((current) =>
													current.includes(post.id)
														? current.filter((id) => id !== post.id)
														: [...current, post.id],
												)
											}
										>
											<MessageCircle size={17} />
											{post.comments} Comments
										</button>

										<button onClick={() => sharePost(post)}>
											<ArrowUpRight size={17} />
											Share
										</button>
									</div>

									{showComments && (
										<div className='comment-section'>
											{postComments.map((comment) => (
												<div
													className='comment-item'
													key={comment.id}
												>
													<b>{comment.author?.full_name || 'APYM Member'}</b>
													<p>{comment.content}</p>
													<small>{formatDate(comment.created_at)}</small>
												</div>
											))}

											{postComments.length === 0 && (
												<small>No comments yet. Start the conversation.</small>
											)}

											<div className='comment-box'>
												<input
													value={commentInputs[post.id] || ''}
													onChange={(event) =>
														setCommentInputs((current) => ({
															...current,
															[post.id]: event.target.value,
														}))
													}
													placeholder='Write a comment...'
													disabled={!approved}
												/>

												<button
													onClick={() => submitComment(post.id)}
													disabled={!approved}
												>
													Comment
												</button>
											</div>
										</div>
									)}
								</article>
							);
						})
					)}

					<button
						className='btn-soft'
						onClick={loadFeed}
					>
						<RefreshCw size={15} /> Refresh feed
					</button>
				</section>

				<aside className='panel feed-aside'>
					<span className='section-kicker'>APYM NETWORK</span>
					<h3>Chapters & communities</h3>

					{chapters.map((chapter) => (
						<div
							className='chapter-row'
							key={chapter}
						>
							<span>{chapter[0]}</span>
							{chapter}
							<small>Chapter</small>
						</div>
					))}
				</aside>
			</div>
		</>
	);
}

/* =========================================================
   GROUPS
========================================================= */

export function Groups() {
	const { user, notify } = useStore();

	const [groups, setGroups] = useState<Group[]>([]);
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');
	const [privateGroup, setPrivateGroup] = useState(false);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');

	const isAdmin = isAdminRole(user?.role);
	const approved = user?.membershipStatus === 'approved';

	const loadGroups = useCallback(async () => {
		if (!supabase || !user) return;

		setLoading(true);
		setError('');

		try {
			const [groupResult, membershipResult, chapterResult] = await Promise.all([
				supabase
					.from('groups')
					.select(
						'id, name, description, chapter_id, is_private, created_by, created_at',
					)
					.order('created_at', { ascending: false }),

				supabase
					.from('group_members')
					.select('group_id')
					.eq('member_id', user.id),

				supabase.from('chapters').select('id, name'),
			]);

			if (groupResult.error) throw groupResult.error;
			if (membershipResult.error) throw membershipResult.error;
			if (chapterResult.error) throw chapterResult.error;

			const joinedIds = new Set(
				(membershipResult.data || []).map((item) => item.group_id),
			);

			const chapterMap = new Map(
				(chapterResult.data || []).map((item) => [item.id, item.name]),
			);

			setGroups(
				(groupResult.data || []).map((group) => ({
					...group,
					joined: joinedIds.has(group.id),
					chapterName: group.chapter_id
						? chapterMap.get(group.chapter_id) || 'APYM'
						: 'All chapters',
				})),
			);
		} catch (err) {
			setError(getError(err));
		} finally {
			setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadGroups();
	}, [loadGroups]);

	async function createGroup() {
		if (!supabase || !user || !name.trim()) return;

		if (!isAdmin) {
			notify('Only authorised administrators can create groups.');
			return;
		}

		setSaving(true);
		setError('');

		try {
			const { data: chapter, error: chapterError } = await supabase
				.from('chapters')
				.select('id')
				.eq('name', user.chapter)
				.maybeSingle();

			if (chapterError) throw chapterError;

			const { error } = await supabase.from('groups').insert({
				name: name.trim(),
				description: description.trim() || null,
				chapter_id: chapter?.id || null,
				is_private: privateGroup,
				created_by: user.id,
			});

			if (error) throw error;

			setName('');
			setDescription('');
			setPrivateGroup(false);

			notify('Group created successfully.');
			await loadGroups();
		} catch (err) {
			setError(getError(err));
		} finally {
			setSaving(false);
		}
	}

	async function toggleMembership(group: Group) {
		if (!supabase || !user) return;

		if (!approved) {
			notify('Your membership must be approved to join groups.');
			return;
		}

		try {
			if (group.joined) {
				const { error } = await supabase
					.from('group_members')
					.delete()
					.eq('group_id', group.id)
					.eq('member_id', user.id);

				if (error) throw error;

				notify('You left the group.');
			} else {
				const { error } = await supabase.from('group_members').insert({
					group_id: group.id,
					member_id: user.id,
					group_role: 'member',
				});

				if (error) throw error;

				notify('You joined the group.');
			}

			await loadGroups();
		} catch (err) {
			setError(getError(err));
		}
	}

	return (
		<>
			<PageHead
				eyebrow='CONNECT'
				title='Groups'
				text='Find your community spaces and collaborate around shared interests.'
			/>

			<ErrorMessage message={error} />

			{isAdmin && (
				<section
					className='panel proposal-form'
					style={{ marginBottom: 24 }}
				>
					<div className='group-symbol'>
						<Plus />
					</div>

					<h2>Create a group</h2>
					<p>
						Create an official APYM community space. Group creation is
						restricted to authorised administrators.
					</p>

					<input
						value={name}
						onChange={(event) => setName(event.target.value)}
						placeholder='Group name'
						maxLength={100}
					/>

					<textarea
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						placeholder='Describe the purpose of this group...'
						maxLength={1000}
					/>

					<label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
						<input
							type='checkbox'
							checked={privateGroup}
							onChange={(event) => setPrivateGroup(event.target.checked)}
						/>
						Private group
					</label>

					<button
						className='btn-primary'
						onClick={createGroup}
						disabled={saving || !name.trim()}
					>
						{saving ? <Loader2 size={15} /> : <Plus size={15} />}
						{saving ? 'Creating...' : 'Create group'}
					</button>
				</section>
			)}

			{!isAdmin && (
				<div
					className='panel'
					style={{ padding: 16, marginBottom: 20 }}
				>
					<Lock size={18} />
					<p>
						Group creation is available to authorised administrators. Approved
						members can join open groups below.
					</p>
				</div>
			)}

			{loading ? (
				<LoadingMessage text='Loading APYM groups...' />
			) : groups.length === 0 ? (
				<div className='panel empty-state'>
					<Users />
					<h3>No groups have been created yet</h3>
					<p>Official community groups will appear here.</p>
				</div>
			) : (
				<div className='group-grid'>
					{groups.map((group) => (
						<div
							className='group-card panel'
							key={group.id}
						>
							<div className='group-symbol'>
								{group.is_private ? <Lock /> : <Users />}
							</div>

							<span>APYM COMMUNITY · {group.chapterName}</span>
							<h3>{group.name}</h3>

							<p>
								{group.description ||
									'Connect with members and coordinate activities in this space.'}
							</p>

							<button
								className='btn-soft'
								onClick={() => toggleMembership(group)}
								disabled={!approved}
							>
								{group.joined ? (
									<>
										<LogOut size={15} /> Leave group
									</>
								) : (
									<>
										<LogIn size={15} /> Join group
									</>
								)}
							</button>
						</div>
					))}
				</div>
			)}

			<button
				className='btn-soft'
				onClick={loadGroups}
			>
				<RefreshCw size={15} /> Refresh groups
			</button>
		</>
	);
}

/* =========================================================
   MEETINGS
========================================================= */

export function Meetings() {
	const { user, notify } = useStore();

	const [meetings, setMeetings] = useState<Meeting[]>([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');

	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [startsAt, setStartsAt] = useState('');
	const [endsAt, setEndsAt] = useState('');
	const [meetingUrl, setMeetingUrl] = useState('');
	const [accessLevel, setAccessLevel] =
		useState<Meeting['access_level']>('all_members');

	const isAdmin = isAdminRole(user?.role);

	const loadMeetings = useCallback(async () => {
		if (!supabase || !user) return;

		setLoading(true);
		setError('');

		try {
			const { data, error } = await supabase
				.from('meetings')
				.select(
					'id, title, description, starts_at, ends_at, meeting_url, chapter_id, access_level, created_by, status, started_at, ended_at',
				)
				.order('starts_at', { ascending: true });

			if (error) throw error;

			setMeetings((data || []) as Meeting[]);
		} catch (err) {
			setError(getError(err));
		} finally {
			setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadMeetings();
	}, [loadMeetings]);

	async function scheduleMeeting() {
		if (!supabase || !user) return;

		if (!isAdmin) {
			notify('Only authorised administrators can schedule meetings.');
			return;
		}

		if (!title.trim() || !startsAt || !meetingUrl.trim()) {
			setError('Please enter a meeting title, start date and meeting link.');
			return;
		}

		try {
			new URL(meetingUrl.trim());
		} catch {
			setError('Please enter a valid meeting URL, including https://.');
			return;
		}

		setSaving(true);
		setError('');

		try {
			let chapterId: string | null = null;

			if (accessLevel === 'chapter') {
				const { data: chapter, error: chapterError } = await supabase
					.from('chapters')
					.select('id')
					.eq('name', user.chapter)
					.maybeSingle();

				if (chapterError) throw chapterError;
				if (!chapter) {
					throw new Error(
						'Your chapter could not be matched to a database chapter.',
					);
				}

				chapterId = chapter.id;
			}

			const { error } = await supabase.from('meetings').insert({
				title: title.trim(),
				description: description.trim() || null,
				starts_at: new Date(startsAt).toISOString(),
				ends_at: endsAt ? new Date(endsAt).toISOString() : null,
				meeting_url: meetingUrl.trim(),
				chapter_id: chapterId,
				access_level: accessLevel,
				created_by: user.id,
				status: 'scheduled',
			});

			if (error) throw error;

			setTitle('');
			setDescription('');
			setStartsAt('');
			setEndsAt('');
			setMeetingUrl('');
			setAccessLevel('all_members');

			notify('Meeting scheduled successfully.');
			await loadMeetings();
		} catch (err) {
			setError(getError(err));
		} finally {
			setSaving(false);
		}
	}

	async function updateMeetingStatus(
		meeting: Meeting,
		status: Meeting['status'],
	) {
		if (!supabase || !isAdmin) return;

		const update: Record<string, string | null> = { status };

		if (status === 'live') {
			update.started_at = new Date().toISOString();
			update.ended_at = null;
		}

		if (status === 'ended') {
			update.ended_at = new Date().toISOString();
		}

		try {
			const { error } = await supabase
				.from('meetings')
				.update(update)
				.eq('id', meeting.id);

			if (error) throw error;

			notify(
				status === 'live'
					? 'Meeting marked as live.'
					: 'Meeting marked as ended.',
			);

			await loadMeetings();
		} catch (err) {
			setError(getError(err));
		}
	}

	function joinMeeting(meeting: Meeting) {
		if (meeting.status === 'ended' || meeting.status === 'cancelled') {
			notify('This meeting is no longer available.');
			return;
		}

		window.open(meeting.meeting_url, '_blank', 'noopener,noreferrer');
	}

	return (
		<>
			<PageHead
				eyebrow='GATHER'
				title='Meetings'
				text='Official meeting information and online sessions across the APYM network.'
			/>

			<ErrorMessage message={error} />

			{isAdmin && (
				<section
					className='panel proposal-form'
					style={{ marginBottom: 24 }}
				>
					<Video size={24} />
					<h2>Schedule a meeting</h2>
					<p>
						Administrators can publish meetings and control their live status.
						Members can join meetings they are authorised to view.
					</p>

					<input
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						placeholder='Meeting title'
					/>

					<textarea
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						placeholder='Meeting description'
					/>

					<label>Start date and time</label>
					<input
						type='datetime-local'
						value={startsAt}
						onChange={(event) => setStartsAt(event.target.value)}
					/>

					<label>End date and time (optional)</label>
					<input
						type='datetime-local'
						value={endsAt}
						onChange={(event) => setEndsAt(event.target.value)}
					/>

					<label>Online meeting link</label>
					<input
						value={meetingUrl}
						onChange={(event) => setMeetingUrl(event.target.value)}
						placeholder='https://...'
					/>

					<label>Who can access this meeting?</label>
					<select
						value={accessLevel}
						onChange={(event) =>
							setAccessLevel(event.target.value as Meeting['access_level'])
						}
					>
						<option value='all_members'>All approved members</option>
						<option value='chapter'>My chapter</option>
						<option value='leadership'>Leadership only</option>
					</select>

					<button
						className='btn-primary'
						onClick={scheduleMeeting}
						disabled={saving}
					>
						{saving ? <Loader2 size={15} /> : <CalendarDays size={15} />}
						{saving ? 'Scheduling...' : 'Schedule meeting'}
					</button>
				</section>
			)}

			{!isAdmin && (
				<div
					className='panel'
					style={{ padding: 16, marginBottom: 20 }}
				>
					<Lock size={18} />
					<p>
						Meeting scheduling and live controls are reserved for authorised
						administrators.
					</p>
				</div>
			)}

			{loading ? (
				<LoadingMessage text='Loading meetings...' />
			) : meetings.length === 0 ? (
				<div className='empty-feature panel'>
					<div className='feature-orb'>
						<CalendarDays />
					</div>
					<span className='section-kicker'>MEETING CENTRE</span>
					<h2>No meetings published yet.</h2>
					<p>
						When an administrator schedules an official session, it will appear
						here for eligible members.
					</p>
				</div>
			) : (
				<div className='meeting-list'>
					{meetings.map((meeting) => (
						<article
							className='panel meeting-card'
							key={meeting.id}
						>
							<div className='group-symbol'>
								<Video />
							</div>

							<span className='section-kicker'>
								{meeting.access_level.replace('_', ' ')}
							</span>

							<h3>{meeting.title}</h3>

							{meeting.description && <p>{meeting.description}</p>}

							<p>
								<Clock size={15} /> Starts: {formatDate(meeting.starts_at)}
							</p>

							{meeting.ends_at && <p>Ends: {formatDate(meeting.ends_at)}</p>}

							<p>
								Status: <b>{meeting.status.toUpperCase()}</b>
							</p>

							{meeting.status === 'live' && (
								<button
									className='btn-primary'
									onClick={() => joinMeeting(meeting)}
								>
									<LogIn size={15} /> Join online meeting
								</button>
							)}

							{meeting.status === 'scheduled' && (
								<button
									className='btn-soft'
									onClick={() => joinMeeting(meeting)}
								>
									<ArrowUpRight size={15} /> Open meeting link
								</button>
							)}

							{isAdmin && meeting.status === 'scheduled' && (
								<button
									className='btn-primary'
									onClick={() => updateMeetingStatus(meeting, 'live')}
								>
									<Play size={15} /> Start meeting
								</button>
							)}

							{isAdmin && meeting.status === 'live' && (
								<button
									className='btn-soft'
									onClick={() => updateMeetingStatus(meeting, 'ended')}
								>
									<Square size={15} /> End meeting
								</button>
							)}
						</article>
					))}
				</div>
			)}

			<button
				className='btn-soft'
				onClick={loadMeetings}
			>
				<RefreshCw size={15} /> Refresh meetings
			</button>
		</>
	);
}

/* =========================================================
   REMAINING PAGES
   These are deliberately not presented as completed features.
========================================================= */

function ComingSoon({
	eyebrow,
	title,
	text,
	icon,
}: {
	eyebrow: string;
	title: string;
	text: string;
	icon: React.ReactNode;
}) {
	return (
		<>
			<PageHead
				eyebrow={eyebrow}
				title={title}
				text={text}
			/>
			<div className='empty-feature panel'>
				<div className='feature-orb'>{icon}</div>
				<span className='section-kicker'>FEATURE IN DEVELOPMENT</span>
				<h2>This section is not connected yet.</h2>
				<p>
					This feature will be connected to Supabase before it is presented as
					operational. No demo submissions are being saved.
				</p>
			</div>
		</>
	);
}

export function Proposals() {
	return (
		<ComingSoon
			eyebrow='PARTICIPATE'
			title='Proposals & ideas'
			text='A structured space for community suggestions, discussion and voting.'
			icon={<Lightbulb />}
		/>
	);
}

export function Events() {
	return (
		<ComingSoon
			eyebrow="WHAT'S HAPPENING"
			title='Events'
			text='Stay informed about activities, programmes and gatherings.'
			icon={<CalendarDays />}
		/>
	);
}

export function Members() {
	return (
		<ComingSoon
			eyebrow='THE PEOPLE'
			title='Member directory'
			text='A directory for verified members across the APYM network.'
			icon={<Users />}
		/>
	);
}

export function Notifications() {
	return (
		<ComingSoon
			eyebrow='STAY INFORMED'
			title='Notifications'
			text='Updates and important activity from your APYM community.'
			icon={<Bell />}
		/>
	);
}

export function Settings() {
	const { theme, setTheme, user } = useStore();

	return (
		<>
			<PageHead
				eyebrow='PERSONALISE'
				title='Settings'
				text='Manage your account preferences and workspace appearance.'
			/>

			<div className='settings-grid'>
				<section className='panel settings-card'>
					<h3>Appearance</h3>
					<p>
						Choose an interface accent. Your preference is saved on this device.
					</p>

					<div className='theme-options'>
						{[
							['green', 'Emerald'],
							['blue', 'Ocean blue'],
							['violet', 'Violet'],
							['amber', 'Amber'],
						].map(([value, label]) => (
							<button
								className={
									theme === value ? 'theme-choice selected' : 'theme-choice'
								}
								key={value}
								onClick={() => setTheme(value)}
							>
								<i className={`swatch ${value}`} />
								{label}
							</button>
						))}
					</div>
				</section>

				<section className='panel settings-card'>
					<h3>Account information</h3>
					<div className='profile-detail'>
						<small>NAME</small>
						<b>{user?.name}</b>
					</div>
					<div className='profile-detail'>
						<small>EMAIL</small>
						<b>{user?.email}</b>
					</div>
					<div className='profile-detail'>
						<small>ROLE</small>
						<b>{user?.role}</b>
					</div>
					<div className='profile-detail'>
						<small>CHAPTER</small>
						<b>{user?.chapter}</b>
					</div>
					<div className='profile-detail'>
						<small>MEMBERSHIP</small>
						<b>{user?.membershipStatus}</b>
					</div>
				</section>
			</div>
		</>
	);
}
