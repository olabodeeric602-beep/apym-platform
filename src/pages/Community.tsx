import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
	Moon,
	RefreshCw,
	Sun,
	Trash2,
	ImagePlus,
} from 'lucide-react';

import { useStore } from '../lib/store';
import { chapters } from '../lib/data';
import { supabase } from '../lib/supabase';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';

type Profile = {
	id: string;
	full_name: string;
	role: string;
	chapter_label: string | null;
	chapter_id?: string | null;
	avatar_url: string | null;
	membership_status?: 'pending' | 'approved' | 'rejected' | 'suspended';
	positionTitles?: string[];
};

type Position = {
	id: string;
	title: string;
	scope: string;
};

type Chapter = {
	id: string;
	name: string;
	region: string | null;
	is_active: boolean;
};

type CommunityGroup = {
	id: string;
	name: string;
	description: string | null;
};

type FeedPost = {
	id: string;
	author_id: string;
	content: string;
	image_path: string | null;
	media_path: string | null;
	media_type: string | null;
	media_url: string | null;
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
	parent_comment_id: string | null;
	likes: number;
	liked: boolean;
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

type Proposal = {
	id: string;
	author_id: string;
	title: string;
	description: string;
	status:
		| 'submitted'
		| 'under_review'
		| 'debate'
		| 'voting'
		| 'accepted'
		| 'rejected'
		| 'implemented'
		| 'archived';
	created_at: string;
	votes: {
		support: number;
		oppose: number;
		abstain: number;
	};
};

type EventItem = {
	id: string;
	title: string;
	description: string | null;
	starts_at: string;
	ends_at: string | null;
	location: string | null;
	meeting_url: string | null;
	created_by: string | null;
	rsvp: 'going' | 'maybe' | 'not_going' | null;
};

type NotificationItem = {
	id: string;
	title: string;
	body: string;
	link: string | null;
	read_at: string | null;
	created_at: string;
};

type ConfirmationState = {
	title: string;
	message: string;
	confirmLabel: string;
	action: () => void | Promise<void>;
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
	const nav = useNavigate();

	const [posts, setPosts] = useState<FeedPost[]>([]);
	const [content, setContent] = useState('');
	const [mediaFile, setMediaFile] = useState<File | null>(null);
	const [mediaPreview, setMediaPreview] = useState('');
	const [comments, setComments] = useState<FeedComment[]>([]);
	const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
		{},
	);
	const [expandedComments, setExpandedComments] = useState<string[]>([]);
	const [editingPostId, setEditingPostId] = useState<string | null>(null);
	const [editingPostContent, setEditingPostContent] = useState('');
	const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
	const [editingCommentContent, setEditingCommentContent] = useState('');
	const [replyTarget, setReplyTarget] = useState<string | null>(null);
	const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
	const [loading, setLoading] = useState(true);
	const [publishing, setPublishing] = useState(false);
	const [error, setError] = useState('');
	const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);

	const approved = user?.membershipStatus === 'approved';

	const loadFeed = useCallback(async (showLoading = true) => {
		if (!supabase || !user) return;
		const client = supabase;

		if (showLoading) setLoading(true);
		setError('');

		try {
			const { data: postRows, error: postError } = await supabase
				.from('posts')
				.select(
					'id, author_id, content, image_path, media_path, media_type, visibility, created_at',
				)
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
							.select(
								'id, post_id, author_id, content, created_at, parent_comment_id',
							)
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
			const commentIds = commentRows.map((comment) => comment.id);

			const commentLikeResult = commentIds.length
				? await supabase
						.from('comment_likes')
						.select('comment_id, member_id')
						.in('comment_id', commentIds)
				: { data: [], error: null };

			if (commentLikeResult.error) throw commentLikeResult.error;

			const commentLikeRows = commentLikeResult.data || [];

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

			const mediaPaths = [
				...new Set(
					rows
						.map((post) => post.media_path || post.image_path)
						.filter((path): path is string => Boolean(path)),
				),
			];
			const mediaUrlMap = new Map<string, string>();

			await Promise.all(
				mediaPaths.map(async (path) => {
					const { data, error } = await client.storage
						.from('apym-post-media')
						.createSignedUrl(path, 3600);
					if (!error && data?.signedUrl) {
						mediaUrlMap.set(path, data.signedUrl);
					}
				}),
			);

			setComments(
				commentRows.map((comment) => ({
					...comment,
					author: commentProfileMap.get(comment.author_id) || null,
					parent_comment_id: comment.parent_comment_id || null,
					likes: commentLikeRows.filter(
						(like) => like.comment_id === comment.id,
					).length,
					liked: commentLikeRows.some(
						(like) =>
							like.comment_id === comment.id && like.member_id === user.id,
					),
				})),
			);

			setPosts(
				rows.map((post) => ({
					...post,
					image_path: post.image_path || null,
					media_path: post.media_path || post.image_path || null,
					media_type:
						post.media_type ||
						(post.image_path ? 'image/unknown' : null),
					media_url:
						mediaUrlMap.get(post.media_path || post.image_path || '') ||
						null,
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
			if (showLoading) setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadFeed();
	}, [loadFeed]);

	function selectMedia(file: File | undefined) {
		if (!file) return;
		if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
			notify('Please choose an image or video.');
			return;
		}
		if (file.size > 100 * 1024 * 1024) {
			notify('Media files must be 100 MB or smaller.');
			return;
		}
		if (mediaPreview) URL.revokeObjectURL(mediaPreview);
		setMediaFile(file);
		setMediaPreview(URL.createObjectURL(file));
	}

	function clearMedia() {
		if (mediaPreview) URL.revokeObjectURL(mediaPreview);
		setMediaPreview('');
		setMediaFile(null);
	}

	async function publish() {
		if (!supabase || !user || (!content.trim() && !mediaFile)) return;

		if (!approved) {
			notify('Your membership must be approved before publishing.');
			return;
		}

		setPublishing(true);
		setError('');

		try {
			let uploadedPath: string | null = null;

			if (mediaFile) {
				const mime = mediaFile.type;
				const isImage = mime.startsWith('image/');
				const isVideo = mime.startsWith('video/');
				if (!isImage && !isVideo) {
					throw new Error('Choose an image or video file.');
				}
				if (mediaFile.size > 100 * 1024 * 1024) {
					throw new Error('Media files must be 100 MB or smaller.');
				}

				const extension = mediaFile.name.split('.').pop()?.toLowerCase() || 'bin';
				uploadedPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
				const { error: uploadError } = await supabase.storage
					.from('apym-post-media')
					.upload(uploadedPath, mediaFile, {
						contentType: mime,
						upsert: false,
					});
				if (uploadError) throw uploadError;
			}

			const { data: createdPost, error } = await supabase
				.from('posts')
				.insert({
					author_id: user.id,
					content: content.trim(),
					visibility: 'members',
					media_path: uploadedPath,
					media_type: mediaFile?.type || null,
				})
				.select(
					'id, author_id, content, image_path, media_path, media_type, visibility, created_at',
				)
				.single();

			if (error) {
				if (uploadedPath) {
					await supabase.storage
						.from('apym-post-media')
						.remove([uploadedPath]);
				}
				throw error;
			}

			setContent('');
			setMediaFile(null);
			if (mediaPreview) URL.revokeObjectURL(mediaPreview);
			setMediaPreview('');
			notify('Your post has been published.');
			if (createdPost) {
				let mediaUrl: string | null = null;
				if (createdPost.media_path || createdPost.image_path) {
					const mediaPath =
						createdPost.media_path || createdPost.image_path || '';
					const { data: signed } = await supabase.storage
						.from('apym-post-media')
						.createSignedUrl(mediaPath, 3600);
					mediaUrl = signed?.signedUrl || null;
				}

				setPosts((current) => [
					{
						...createdPost,
						media_url: mediaUrl,
						author: {
							id: user.id,
							full_name: user.name,
							role: user.role,
							chapter_label: user.chapter,
							avatar_url: user.avatar || null,
						},
						likes: 0,
						comments: 0,
						liked: false,
					},
					...current,
				]);
			}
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
			const { data: createdComment, error } = await supabase
				.from('comments')
				.insert({
					post_id: postId,
					author_id: user.id,
					content: value,
				})
				.select(
					'id, post_id, author_id, content, created_at, parent_comment_id',
				)
				.single();

			if (error) throw error;

			setCommentInputs((current) => ({ ...current, [postId]: '' }));
			if (createdComment) {
				setComments((current) => [
					...current,
					{
						...createdComment,
						author: {
							id: user.id,
							full_name: user.name,
							role: user.role,
							chapter_label: user.chapter,
							avatar_url: user.avatar || null,
						},
						parent_comment_id: null,
						likes: 0,
						liked: false,
					},
				]);
				setPosts((current) =>
					current.map((post) =>
						post.id === postId
							? { ...post, comments: post.comments + 1 }
							: post,
					),
				);
				setExpandedComments((current) =>
					current.includes(postId) ? current : [...current, postId],
				);
			}
			notify('Comment published.');
		} catch (err) {
			setError(getError(err));
		}
	}

	async function submitReply(postId: string, parentCommentId: string) {
		if (!supabase || !user) return;

		const value = replyInputs[parentCommentId]?.trim();
		if (!value) return;

		if (!approved) {
			notify('Your membership must be approved before replying.');
			return;
		}

		try {
			const { data: createdReply, error: replyError } = await supabase
				.from('comments')
				.insert({
					post_id: postId,
					author_id: user.id,
					parent_comment_id: parentCommentId,
					content: value,
				})
				.select(
					'id, post_id, author_id, content, created_at, parent_comment_id',
				)
				.single();

			if (replyError) throw replyError;

			setReplyInputs((current) => ({
				...current,
				[parentCommentId]: '',
			}));
			setReplyTarget(null);
			if (createdReply) {
				setComments((current) => [
					...current,
					{
						...createdReply,
						author: {
							id: user.id,
							full_name: user.name,
							role: user.role,
							chapter_label: user.chapter,
							avatar_url: user.avatar || null,
						},
						likes: 0,
						liked: false,
					},
				]);
				setPosts((current) =>
					current.map((post) =>
						post.id === postId
							? { ...post, comments: post.comments + 1 }
							: post,
					),
				);
			}
			notify('Reply published.');
		} catch (replyError) {
			setError(getError(replyError));
		}
	}

	async function toggleCommentLike(comment: FeedComment) {
		if (!supabase || !user) return;

		if (!approved) {
			notify('Your membership must be approved before liking comments.');
			return;
		}

		try {
			if (comment.liked) {
				const { error: unlikeError } = await supabase
					.from('comment_likes')
					.delete()
					.eq('comment_id', comment.id)
					.eq('member_id', user.id);
				if (unlikeError) throw unlikeError;
			} else {
				const { error: likeError } = await supabase
					.from('comment_likes')
					.insert({
						comment_id: comment.id,
						member_id: user.id,
					});
				if (likeError) throw likeError;
			}

			setComments((current) =>
				current.map((item) =>
					item.id === comment.id
						? {
								...item,
								liked: !item.liked,
								likes: item.likes + (item.liked ? -1 : 1),
							}
						: item,
				),
			);
		} catch (likeError) {
			setError(getError(likeError));
		}
	}

	async function savePostEdit(post: FeedPost) {
		if (!supabase || !user || post.author_id !== user.id) return;
		const value = editingPostContent.trim();
		if (!value) return;

		try {
			const { error: editError } = await supabase
				.from('posts')
				.update({ content: value })
				.eq('id', post.id)
				.eq('author_id', user.id);

			if (editError) throw editError;

			setEditingPostId(null);
			setEditingPostContent('');
			setPosts((current) =>
				current.map((item) =>
					item.id === post.id ? { ...item, content: value } : item,
				),
			);
			notify('Post updated.');
		} catch (editError) {
			setError(getError(editError));
		}
	}

	async function saveCommentEdit(comment: FeedComment) {
		if (!supabase || !user || comment.author_id !== user.id) return;
		const value = editingCommentContent.trim();
		if (!value) return;

		try {
			const { error: editError } = await supabase
				.from('comments')
				.update({ content: value })
				.eq('id', comment.id)
				.eq('author_id', user.id);

			if (editError) throw editError;

			setEditingCommentId(null);
			setEditingCommentContent('');
			setComments((current) =>
				current.map((item) =>
					item.id === comment.id ? { ...item, content: value } : item,
				),
			);
			notify('Comment updated.');
		} catch (editError) {
			setError(getError(editError));
		}
	}

	async function deletePost(post: FeedPost) {
		if (!supabase || !user || post.author_id !== user.id) return;

		try {
			const mediaPath = post.media_path || post.image_path;
			const { error: deleteError } = await supabase
				.from('posts')
				.delete()
				.eq('id', post.id)
				.eq('author_id', user.id);
			if (deleteError) throw deleteError;

			if (mediaPath) {
				await supabase.storage
					.from('apym-post-media')
					.remove([mediaPath]);
			}

			setPosts((current) =>
				current.filter((item) => item.id !== post.id),
			);
			setComments((current) =>
				current.filter((item) => item.post_id !== post.id),
			);
			notify('Post deleted.');
		} catch (deleteError) {
			setError(getError(deleteError));
		}
	}

	async function deleteComment(comment: FeedComment) {
		if (!supabase || !user || comment.author_id !== user.id) return;

		try {
			const { error: deleteError } = await supabase
				.from('comments')
				.delete()
				.eq('id', comment.id)
				.eq('author_id', user.id);
			if (deleteError) throw deleteError;

			setComments((current) =>
				current.filter(
					(item) =>
						item.id !== comment.id &&
						item.parent_comment_id !== comment.id,
				),
			);
			setPosts((current) =>
				current.map((post) =>
					post.id === comment.post_id
						? {
								...post,
								comments: Math.max(
									0,
									post.comments -
										(comments.filter(
											(item) =>
												item.post_id === comment.post_id &&
												(item.id === comment.id ||
													item.parent_comment_id === comment.id),
										).length),
								),
							}
						: post,
				),
			);
			notify('Comment deleted.');
		} catch (deleteError) {
			setError(getError(deleteError));
		}
	}

	async function sharePost(post: FeedPost) {
		const shareText = `${post.content}\n\nShared from the PYFG community.`;

		try {
			if (navigator.share) {
				await navigator.share({
					title: 'PYFG Community',
					text: shareText,
				});
				notify('Post shared.');
			} else {
				if (!navigator.clipboard) {
					throw new Error('Sharing is not supported by this browser.');
				}

				await navigator.clipboard.writeText(shareText);
				notify('Post copied. You can now share it.');
			}
		} catch (shareError) {
			if (shareError instanceof DOMException && shareError.name === 'AbortError') {
				return;
			}

			notify(
				shareError instanceof Error
					? shareError.message
					: 'Unable to share this post.',
			);
		}
	}

	return (
		<>
			<PageHead
				eyebrow='COMMUNITY'
				title='Community feed'
				text='Updates, conversations and ideas from across the PYFG network.'
			/>

			<ErrorMessage message={error} />

			<div className='feed-layout'>
				<section>
					<div className='compose panel'>
						<Avatar
							className='post-avatar'
							imagePath={user?.avatar}
							name={user?.name || 'PYFG member'}
							onClick={() => nav('/app/profile')}
						/>

						<div className='compose-body'>
							<textarea
								value={content}
								onChange={(event) => setContent(event.target.value)}
								placeholder='Share an update, idea or community announcement…'
								disabled={!approved || publishing}
							/>

							{mediaPreview && (
								<div className='compose-media-preview'>
									{mediaFile?.type.startsWith('video/') ? (
										<video src={mediaPreview} controls />
									) : (
										<img src={mediaPreview} alt='Selected post media' />
									)}
									<button
										type='button'
										onClick={clearMedia}
										aria-label='Remove selected media'
									>
										<Trash2 size={14} />
									</button>
								</div>
							)}

							<div>
								<small>
									{approved
										? 'Keep conversations respectful and constructive.'
										: 'Your membership must be approved to publish.'}
								</small>
								<div className='compose-actions'>
									<label className='media-upload-button'>
										<ImagePlus size={15} />
										Photo or video
										<input
											type='file'
											accept='image/*,video/*'
											disabled={!approved || publishing}
											onChange={(event) => {
												selectMedia(event.target.files?.[0]);
												event.currentTarget.value = '';
											}}
										/>
									</label>
									<button
										className='btn-primary'
										onClick={publish}
										disabled={!approved || publishing || (!content.trim() && !mediaFile)}
									>
										{publishing ? <Loader2 size={15} /> : <Send size={15} />}
										{publishing ? 'Publishing...' : 'Publish'}
									</button>
								</div>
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
										<Avatar
											className='post-avatar'
											imagePath={post.author?.avatar_url}
											name={post.author?.full_name || 'PYFG member'}
											onClick={() =>
												nav(
													post.author_id === user?.id
														? '/app/profile'
														: `/app/profile/${post.author_id}`,
												)
											}
										/>

										<div>
											<b>{post.author?.full_name || 'PYFG Member'}</b>
											<small>
												{post.author?.role || 'Member'} ·{' '}
												{post.author?.chapter_label || 'PYFG'} ·{' '}
												{formatDate(post.created_at)}
											</small>
										</div>
										{post.author_id === user?.id && (
											<div className='post-owner-actions'>
												<button
													className='post-edit-button'
													onClick={() => {
														setEditingPostId(post.id);
														setEditingPostContent(post.content);
													}}
												>
													Edit
												</button>
												<button
													className='post-delete-button'
													onClick={() =>
														setConfirmation({
															title: 'Delete this post?',
															message:
																'This permanently removes the post and its media. This action cannot be undone.',
															confirmLabel: 'Delete post',
															action: () => deletePost(post),
														})
													}
													aria-label='Delete post'
												>
													<Trash2 size={14} />
												</button>
											</div>
										)}
									</div>

									{editingPostId === post.id ? (
										<div className='post-edit-box'>
											<textarea
												value={editingPostContent}
												onChange={(event) =>
													setEditingPostContent(event.target.value)
												}
											/>
											<div>
												<button
													className='btn-soft'
													onClick={() => {
														setEditingPostId(null);
														setEditingPostContent('');
													}}
												>
													Cancel
												</button>
												<button
													className='btn-primary'
													onClick={() => void savePostEdit(post)}
													disabled={!editingPostContent.trim()}
												>
													Save
												</button>
											</div>
										</div>
									) : (
										<p className='feed-copy'>{post.content}</p>
									)}

									{post.media_url &&
										(post.media_type?.startsWith('video/') ? (
											<video
												className='feed-post-media'
												src={post.media_url}
												controls
												preload='metadata'
											/>
										) : (
											<img
												className='feed-post-media'
												src={post.media_url}
												alt='Post media'
												loading='lazy'
											/>
										))}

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
											{postComments
												.filter((comment) => !comment.parent_comment_id)
												.map((comment) => (
													<div
														className='comment-thread'
														key={comment.id}
													>
														<div className='comment-item'>
															<Avatar
																className='comment-avatar'
																imagePath={comment.author?.avatar_url}
																name={comment.author?.full_name || 'PYFG member'}
																onClick={() =>
																	nav(
																		comment.author_id === user?.id
																			? '/app/profile'
																			: `/app/profile/${comment.author_id}`,
																	)
																}
															/>
															<div className='comment-main'>
																<b>
																	{comment.author?.full_name || 'PYFG Member'}
																</b>
																{editingCommentId === comment.id ? (
																	<div className='comment-edit-box'>
																		<textarea
																			value={editingCommentContent}
																			onChange={(event) =>
																				setEditingCommentContent(
																					event.target.value,
																				)
																			}
																		/>
																		<div>
																			<button
																				onClick={() => setEditingCommentId(null)}
																			>
																				Cancel
																			</button>
																			<button
																				onClick={() =>
																					void saveCommentEdit(comment)
																				}
																				disabled={!editingCommentContent.trim()}
																			>
																				Save
																			</button>
																		</div>
																	</div>
																) : (
																	<p>{comment.content}</p>
																)}
																<small>{formatDate(comment.created_at)}</small>
																<div className='comment-actions'>
																	<button
																		onClick={() => void toggleCommentLike(comment)}
																	>
																		<Heart
																			size={13}
																			fill={comment.liked ? 'currentColor' : 'none'}
																		/>
																		{comment.likes}
																	</button>
																	<button
																		onClick={() =>
																			setReplyTarget(
																				replyTarget === comment.id
																					? null
																					: comment.id,
																			)
																		}
																	>
																		Reply
																	</button>
																	{comment.author_id === user?.id && (
																		<>
																			<button
																				onClick={() => {
																					setEditingCommentId(comment.id);
																					setEditingCommentContent(comment.content);
																				}}
																			>
																				Edit
																			</button>
																			<button
																				onClick={() =>
																					setConfirmation({
																						title: 'Delete this comment?',
																						message:
																							'This permanently removes the comment and its replies. This action cannot be undone.',
																						confirmLabel: 'Delete comment',
																						action: () => deleteComment(comment),
																					})
																				}
																			>
																				Delete
																			</button>
																		</>
																	)}
																</div>
															</div>
														</div>

														{postComments
															.filter(
																(reply) => {
																	let parentId = reply.parent_comment_id;
																	while (parentId) {
																		if (parentId === comment.id) return true;
																		parentId =
																			postComments.find(
																				(candidate) => candidate.id === parentId,
																			)?.parent_comment_id || null;
																	}
																	return false;
																},
															)
															.map((reply) => (
																<>
																	<div
																		className='comment-item comment-reply'
																		key={reply.id}
																	>
																	<Avatar
																		className='comment-avatar'
																		imagePath={reply.author?.avatar_url}
																		name={
																			reply.author?.full_name || 'PYFG member'
																		}
																		onClick={() =>
																			nav(
																				reply.author_id === user?.id
																					? '/app/profile'
																					: `/app/profile/${reply.author_id}`,
																			)
																		}
																	/>
																	<div className='comment-main'>
																		<b>
																			{reply.author?.full_name || 'PYFG Member'}
																		</b>
																		{editingCommentId === reply.id ? (
																			<div className='comment-edit-box'>
																				<textarea
																					value={editingCommentContent}
																					onChange={(event) =>
																						setEditingCommentContent(
																							event.target.value,
																						)
																					}
																				/>
																				<div>
																					<button
																						onClick={() =>
																							setEditingCommentId(null)
																						}
																					>
																						Cancel
																					</button>
																					<button
																						onClick={() =>
																							void saveCommentEdit(reply)
																						}
																						disabled={!editingCommentContent.trim()}
																					>
																						Save
																					</button>
																				</div>
																			</div>
																		) : (
																			<p>{reply.content}</p>
																		)}
																		<small>{formatDate(reply.created_at)}</small>
																		<div className='comment-actions'>
																			<button
																				onClick={() => void toggleCommentLike(reply)}
																			>
																				<Heart
																					size={13}
																					fill={reply.liked ? 'currentColor' : 'none'}
																				/>
																				{reply.likes}
																			</button>
																			<button
																				onClick={() =>
																					setReplyTarget(
																						replyTarget === reply.id
																							? null
																							: reply.id,
																					)
																				}
																			>
																				Reply
																			</button>
																			{reply.author_id === user?.id && (
																				<>
																					<button
																						onClick={() => {
																							setEditingCommentId(reply.id);
																							setEditingCommentContent(reply.content);
																						}}
																					>
																						Edit
																					</button>
																					<button
																						onClick={() =>
																							setConfirmation({
																								title: 'Delete this reply?',
																								message:
																									'This reply and any nested replies will be permanently removed.',
																								confirmLabel: 'Delete reply',
																								action: () => deleteComment(reply),
																							})
																						}
																					>
																						Delete
																					</button>
																				</>
																			)}
																		</div>
																	</div>
																</div>
																{replyTarget === reply.id && (
																	<div className='comment-reply-box'>
																		<input
																			value={replyInputs[reply.id] || ''}
																			onChange={(event) =>
																				setReplyInputs((current) => ({
																					...current,
																					[reply.id]: event.target.value,
																				}))
																			}
																			placeholder={`Reply to ${
																				reply.author?.full_name || 'member'
																			}...`}
																		/>
																		<button
																			onClick={() =>
																				void submitReply(post.id, reply.id)
																			}
																			disabled={!replyInputs[reply.id]?.trim()}
																		>
																			Reply
																		</button>
																	</div>
																)}

																</>
															))}

														{replyTarget === comment.id && (
															<div className='comment-reply-box'>
																<input
																	value={replyInputs[comment.id] || ''}
																	onChange={(event) =>
																		setReplyInputs((current) => ({
																			...current,
																			[comment.id]: event.target.value,
																		}))
																	}
																	placeholder={`Reply to ${
																		comment.author?.full_name || 'member'
																	}...`}
																/>
																<button
																	onClick={() =>
																		void submitReply(post.id, comment.id)
																	}
																	disabled={!replyInputs[comment.id]?.trim()}
																>
																	Reply
																</button>
															</div>
														)}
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
						onClick={() => void loadFeed(true)}
					>
						<RefreshCw size={15} /> Refresh feed
					</button>
				</section>

				<aside className='panel feed-aside'>
					<span className='section-kicker'>PYFG NETWORK</span>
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
						? chapterMap.get(group.chapter_id) || 'PYFG'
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

			const { data: createdGroup, error } = await supabase
				.from('groups')
				.insert({
					name: name.trim(),
					description: description.trim() || null,
					chapter_id: chapter?.id || null,
					is_private: privateGroup,
					created_by: user.id,
				})
				.select(
					'id, name, description, chapter_id, is_private, created_by, created_at',
				)
				.single();

			if (error) throw error;

			setName('');
			setDescription('');
			setPrivateGroup(false);

			notify('Group created successfully.');
			if (createdGroup) {
				setGroups((current) => [
					{
						...createdGroup,
						joined: true,
						chapterName: chapter?.id ? user.chapter : 'All chapters',
					},
					...current,
				]);
			}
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
			setGroups((current) =>
				current.map((item) =>
					item.id === group.id ? { ...item, joined: !item.joined } : item,
				),
			);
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
						Create an official PYFG community space. Group creation is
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
				<LoadingMessage text='Loading PYFG groups...' />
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

							<span>PYFG COMMUNITY · {group.chapterName}</span>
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

			const { data: createdMeeting, error } = await supabase
				.from('meetings')
				.insert({
					title: title.trim(),
					description: description.trim() || null,
					starts_at: new Date(startsAt).toISOString(),
					ends_at: endsAt ? new Date(endsAt).toISOString() : null,
					meeting_url: meetingUrl.trim(),
					chapter_id: chapterId,
					access_level: accessLevel,
					created_by: user.id,
					status: 'scheduled',
				})
				.select(
					'id, title, description, starts_at, ends_at, meeting_url, chapter_id, access_level, created_by, status, started_at, ended_at',
				)
				.single();

			if (error) throw error;

			setTitle('');
			setDescription('');
			setStartsAt('');
			setEndsAt('');
			setMeetingUrl('');
			setAccessLevel('all_members');

			notify('Meeting scheduled successfully.');
			if (createdMeeting) {
				setMeetings((current) => [
					...current,
					createdMeeting as Meeting,
				]);
			}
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

			setMeetings((current) =>
				current.map((item) =>
					item.id === meeting.id
						? {
								...item,
								status,
								started_at:
									status === 'live'
										? update.started_at || new Date().toISOString()
										: item.started_at,
								ended_at:
									status === 'ended'
										? update.ended_at || new Date().toISOString()
										: item.ended_at,
							}
						: item,
				),
			);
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
				text='Official meeting information and online sessions across the PYFG network.'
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
   PROPOSALS
========================================================= */

export function Proposals() {
	const { user, notify } = useStore();
	const [proposals, setProposals] = useState<Proposal[]>([]);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const approved = user?.membershipStatus === 'approved';
	const admin = isAdminRole(user?.role);

	const loadProposals = useCallback(async () => {
		if (!supabase || !user) return;
		setLoading(true);
		setError('');

		try {
			const [proposalResult, voteResult] = await Promise.all([
				supabase
					.from('proposals')
					.select('id, author_id, title, description, status, created_at')
					.order('created_at', { ascending: false }),
				supabase
					.from('proposal_votes')
					.select('proposal_id, vote, voter_id'),
			]);

			if (proposalResult.error) throw proposalResult.error;
			if (voteResult.error) throw voteResult.error;

			const votes = voteResult.data || [];
			setProposals(
				(proposalResult.data || []).map((proposal) => ({
					...proposal,
					votes: {
						support: votes.filter(
							(vote) =>
								vote.proposal_id === proposal.id && vote.vote === 'support',
						).length,
						oppose: votes.filter(
							(vote) =>
								vote.proposal_id === proposal.id && vote.vote === 'oppose',
						).length,
						abstain: votes.filter(
							(vote) =>
								vote.proposal_id === proposal.id && vote.vote === 'abstain',
						).length,
					},
				})),
			);
		} catch (loadError) {
			setError(getError(loadError));
		} finally {
			setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadProposals();
	}, [loadProposals]);

	async function submitProposal() {
		if (!supabase || !user) return;
		if (!approved) {
			notify('Your membership must be approved before submitting an idea.');
			return;
		}
		if (title.trim().length < 5 || description.trim().length < 20) {
			setError('Use a descriptive title and at least 20 characters of detail.');
			return;
		}

		setSaving(true);
		setError('');

		try {
			const { data: createdProposal, error: insertError } = await supabase
				.from('proposals')
				.insert({
					author_id: user.id,
					title: title.trim(),
					description: description.trim(),
					status: 'submitted',
				})
				.select(
					'id, author_id, title, description, status, created_at',
				)
				.single();

			if (insertError) throw insertError;
			setTitle('');
			setDescription('');
			notify('Your proposal was submitted for review.');
			if (createdProposal) {
				setProposals((current) => [
					{
						...createdProposal,
						votes: { support: 0, oppose: 0, abstain: 0 },
					},
					...current,
				]);
			}
		} catch (submitError) {
			setError(getError(submitError));
		} finally {
			setSaving(false);
		}
	}

	async function vote(proposal: Proposal, value: 'support' | 'oppose' | 'abstain') {
		if (!supabase || !user) return;
		if (!approved) {
			notify('Your membership must be approved before voting.');
			return;
		}
		if (proposal.status !== 'voting') {
			notify('Voting is not open for this proposal.');
			return;
		}

		try {
			const { data: previousVote, error: previousVoteError } = await supabase
				.from('proposal_votes')
				.select('vote')
				.eq('proposal_id', proposal.id)
				.eq('voter_id', user.id)
				.maybeSingle();

			if (previousVoteError) throw previousVoteError;

			const { error: voteError } = await supabase
				.from('proposal_votes')
				.upsert(
					{ proposal_id: proposal.id, voter_id: user.id, vote: value },
					{ onConflict: 'proposal_id,voter_id' },
				);

			if (voteError) throw voteError;
			setProposals((current) =>
				current.map((item) => {
					if (item.id !== proposal.id) return item;

					const oldVote = previousVote?.vote as
						| 'support'
						| 'oppose'
						| 'abstain'
						| undefined;
					const votes = { ...item.votes };

					if (oldVote && oldVote !== value) {
						votes[oldVote] = Math.max(0, votes[oldVote] - 1);
					}
					if (oldVote !== value) {
						votes[value] += 1;
					}

					return { ...item, votes };
				}),
			);
			notify('Your vote has been recorded.');
		} catch (voteError) {
			setError(getError(voteError));
		}
	}

	async function updateStatus(proposal: Proposal, status: Proposal['status']) {
		if (!supabase || !admin) return;
		try {
			const { error: statusError } = await supabase
				.from('proposals')
				.update({ status })
				.eq('id', proposal.id);

			if (statusError) throw statusError;
			setProposals((current) =>
				current.map((item) =>
					item.id === proposal.id ? { ...item, status } : item,
				),
			);
			notify(`Proposal status updated to ${status.replace('_', ' ')}.`);
		} catch (statusError) {
			setError(getError(statusError));
		}
	}

	return (
		<>
			<PageHead
				eyebrow='PARTICIPATE'
				title='Proposals & ideas'
				text='Submit community proposals, discuss the details and vote when a proposal reaches the voting stage.'
			/>
			<ErrorMessage message={error} />

			<div className='proposal-layout'>
				<section className='panel proposal-form'>
					<Lightbulb />
					<h2>Submit an idea</h2>
					<p>
						Describe a practical proposal that can support youth inclusion,
						governance or community development.
					</p>
					<input
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						placeholder='Proposal title'
						maxLength={180}
					/>
					<textarea
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						placeholder='Explain the issue, proposed action and expected benefit.'
						maxLength={12000}
					/>
					<button
						className='btn-primary'
						onClick={submitProposal}
						disabled={saving || !approved}
					>
						{saving ? <Loader2 className='spin' /> : <Plus />}
						{saving ? 'Submitting...' : 'Submit proposal'}
					</button>
				</section>

				<section>
					{loading ? (
						<LoadingMessage text='Loading proposals...' />
					) : proposals.length === 0 ? (
						<div className='panel empty-state'>
							<Lightbulb />
							<h3>No proposals yet</h3>
							<p>Be the first member to submit a community proposal.</p>
						</div>
					) : (
						proposals.map((proposal) => (
							<article
								className='panel idea-card'
								key={proposal.id}
							>
								<span>{proposal.status.replace('_', ' ').toUpperCase()}</span>
								<h3>{proposal.title}</h3>
								<p>{proposal.description}</p>
								<small>
									Submitted {formatDate(proposal.created_at)}
								</small>
								<div className='proposal-votes'>
									<button onClick={() => vote(proposal, 'support')}>
										Support · {proposal.votes.support}
									</button>
									<button onClick={() => vote(proposal, 'oppose')}>
										Oppose · {proposal.votes.oppose}
									</button>
									<button onClick={() => vote(proposal, 'abstain')}>
										Abstain · {proposal.votes.abstain}
									</button>
								</div>

								{admin && (
									<div className='proposal-admin'>
										<label>
											Admin status
											<select
												value={proposal.status}
												onChange={(event) =>
													updateStatus(
														proposal,
														event.target.value as Proposal['status'],
													)
												}
											>
												<option value='submitted'>Submitted</option>
												<option value='under_review'>Under review</option>
												<option value='debate'>Debate</option>
												<option value='voting'>Voting</option>
												<option value='accepted'>Accepted</option>
												<option value='rejected'>Rejected</option>
												<option value='implemented'>Implemented</option>
												<option value='archived'>Archived</option>
											</select>
										</label>
									</div>
								)}
							</article>
						))
					)}
				</section>
			</div>
		</>
	);
}

/* =========================================================
   EVENTS
========================================================= */

export function Events() {
	const { user, notify } = useStore();
	const [events, setEvents] = useState<EventItem[]>([]);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [startsAt, setStartsAt] = useState('');
	const [endsAt, setEndsAt] = useState('');
	const [location, setLocation] = useState('');
	const [meetingUrl, setMeetingUrl] = useState('');
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const admin = isAdminRole(user?.role);

	const loadEvents = useCallback(async () => {
		if (!supabase || !user) return;
		setLoading(true);
		setError('');

		try {
			const [eventResult, rsvpResult] = await Promise.all([
				supabase
					.from('events')
					.select(
						'id, title, description, starts_at, ends_at, location, meeting_url, created_by',
					)
					.order('starts_at', { ascending: true }),
				supabase
					.from('event_rsvps')
					.select('event_id, response, member_id')
					.eq('member_id', user.id),
			]);

			if (eventResult.error) throw eventResult.error;
			if (rsvpResult.error) throw rsvpResult.error;

			const rsvpMap = new Map(
				(rsvpResult.data || []).map((rsvp) => [rsvp.event_id, rsvp.response]),
			);

			setEvents(
				(eventResult.data || []).map((event) => ({
					...event,
					rsvp: rsvpMap.get(event.id) || null,
				})),
			);
		} catch (loadError) {
			setError(getError(loadError));
		} finally {
			setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadEvents();
	}, [loadEvents]);

	async function createEvent() {
		if (!supabase || !user || !admin) return;
		if (!title.trim() || !startsAt) {
			setError('Enter an event title and start date.');
			return;
		}

		setSaving(true);
		setError('');

		try {
			const { data: createdEvent, error: insertError } = await supabase
				.from('events')
				.insert({
					title: title.trim(),
					description: description.trim() || null,
					starts_at: new Date(startsAt).toISOString(),
					ends_at: endsAt ? new Date(endsAt).toISOString() : null,
					location: location.trim() || null,
					meeting_url: meetingUrl.trim() || null,
					created_by: user.id,
				})
				.select(
					'id, title, description, starts_at, ends_at, location, meeting_url, created_by',
				)
				.single();

			if (insertError) throw insertError;
			setTitle('');
			setDescription('');
			setStartsAt('');
			setEndsAt('');
			setLocation('');
			setMeetingUrl('');
			notify('Event published successfully.');
			if (createdEvent) {
				setEvents((current) => [
					{ ...createdEvent, rsvp: null },
					...current,
				]);
			}
		} catch (createError) {
			setError(getError(createError));
		} finally {
			setSaving(false);
		}
	}

	async function rsvp(event: EventItem, response: 'going' | 'maybe' | 'not_going') {
		if (!supabase || !user) return;
		try {
			const { error: rsvpError } = await supabase
				.from('event_rsvps')
				.upsert(
					{ event_id: event.id, member_id: user.id, response },
					{ onConflict: 'event_id,member_id' },
				);

			if (rsvpError) throw rsvpError;
			setEvents((current) =>
				current.map((item) =>
					item.id === event.id ? { ...item, rsvp: response } : item,
				),
			);
			notify('Your event response has been saved.');
		} catch (rsvpError) {
			setError(getError(rsvpError));
		}
	}

	return (
		<>
			<PageHead
				eyebrow="WHAT'S HAPPENING"
				title='Events'
				text='Official PYFG activities, programmes and gatherings.'
			/>
			<ErrorMessage message={error} />

			{admin && (
				<section className='panel event-form'>
					<CalendarDays />
					<h2>Create an event</h2>
					<input
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						placeholder='Event title'
					/>
					<textarea
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						placeholder='Event description'
					/>
					<div className='event-form-grid'>
						<label>
							Starts
							<input
								type='datetime-local'
								value={startsAt}
								onChange={(event) => setStartsAt(event.target.value)}
							/>
						</label>
						<label>
							Ends
							<input
								type='datetime-local'
								value={endsAt}
								onChange={(event) => setEndsAt(event.target.value)}
							/>
						</label>
						<label>
							Location
							<input
								value={location}
								onChange={(event) => setLocation(event.target.value)}
								placeholder='Venue or community'
							/>
						</label>
						<label>
							Online link
							<input
								value={meetingUrl}
								onChange={(event) => setMeetingUrl(event.target.value)}
								placeholder='https://...'
							/>
						</label>
					</div>
					<button
						className='btn-primary'
						onClick={createEvent}
						disabled={saving}
					>
						{saving ? <Loader2 className='spin' /> : <Plus />}
						{saving ? 'Publishing...' : 'Publish event'}
					</button>
				</section>
			)}

			{loading ? (
				<LoadingMessage text='Loading events...' />
			) : events.length === 0 ? (
				<div className='panel empty-state'>
					<CalendarDays />
					<h3>No events published</h3>
					<p>Official activities will appear here.</p>
				</div>
			) : (
				<div className='event-grid'>
					{events.map((event) => (
						<article
							className='panel event-card'
							key={event.id}
						>
							<span className='section-kicker'>
								{formatDate(event.starts_at)}
							</span>
							<h3>{event.title}</h3>
							<p>{event.description || 'PYFG community event.'}</p>
							{event.location && <p>Location: {event.location}</p>}
							{event.meeting_url && (
								<a
									className='text-link'
									href={event.meeting_url}
									target='_blank'
									rel='noreferrer'
								>
									Open event link <ArrowUpRight size={14} />
								</a>
							)}
							<div className='rsvp-actions'>
								{(['going', 'maybe', 'not_going'] as const).map((response) => (
									<button
										key={response}
										className={event.rsvp === response ? 'active' : ''}
										onClick={() => rsvp(event, response)}
									>
										{response.replace('_', ' ')}
									</button>
							 ))}
							</div>
						</article>
					))}
				</div>
			)}
		</>
	);
}

/* =========================================================
   MEMBER DIRECTORY
========================================================= */

export function Members() {
	const { user, notify } = useStore();
	const nav = useNavigate();
	const [members, setMembers] = useState<Profile[]>([]);
	const [adminMembers, setAdminMembers] = useState<Profile[]>([]);
	const [positions, setPositions] = useState<Position[]>([]);
	const [chapters, setChapters] = useState<Chapter[]>([]);
	const [groups, setGroups] = useState<CommunityGroup[]>([]);
	const [action, setAction] = useState<
		| 'approve'
		| 'reject'
		| 'suspend'
		| 'restore'
		| 'promote'
		| 'demote'
		| 'chapter'
		| 'assign_position'
		| 'remove_position'
		| 'group_admin'
		| 'remove_group'
		| 'notify_member'
		| 'notify_all'
		| 'mark_read'
		| 'delete_notifications'
		| null
	>(null);
	const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
	const [selectedPositions, setSelectedPositions] = useState<Record<string, string>>({});
	const [selectedChapters, setSelectedChapters] = useState<Record<string, string>>({});
	const [selectedGroups, setSelectedGroups] = useState<Record<string, string>>({});
	const [notificationTitle, setNotificationTitle] = useState('Important PYFG update');
	const [notificationBody, setNotificationBody] = useState('This is an official PYFG notification.');
	const [savingMember, setSavingMember] = useState('');
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const isAdmin = isAdminRole(user?.role);

	const loadMembers = useCallback(async () => {
		if (!supabase || !user) return;
		setLoading(true);
		setError('');

		try {
			const { data, error: membersError } = await supabase
				.from('profiles')
				.select(
					'id, full_name, role, chapter_label, avatar_url, membership_status',
				)
				.eq('membership_status', 'approved')
				.order('full_name', { ascending: true });

			if (membersError) throw membersError;
			const approvedMembers = (data || []) as Profile[];
			const memberIds = approvedMembers.map((member) => member.id);
			const { data: approvedPositionRows } = memberIds.length
				? await supabase
						.from('member_positions')
						.select('member_id, ends_on, positions(title, scope)')
						.in('member_id', memberIds)
				: { data: [] };

			const positionMap = new Map<string, string[]>();
			for (const row of approvedPositionRows || []) {
				if (
					row.ends_on &&
					new Date(`${row.ends_on}T23:59:59`).getTime() < Date.now()
				) {
					continue;
				}
				const position = row.positions as
					| { title: string; scope: string }
					| { title: string; scope: string }[]
					| null;
				const positionList = Array.isArray(position) ? position : [position];
				for (const item of positionList) {
					if (!item) continue;
					const values = positionMap.get(row.member_id) || [];
					values.push(`${item.title} (${item.scope})`);
					positionMap.set(row.member_id, [...new Set(values)]);
				}
			}

			setMembers(
				approvedMembers.map((member) => ({
					...member,
					positionTitles: positionMap.get(member.id) || [],
				})),
			);
			if (isAdmin) {
				const [allMembers, positionRows, chapterRows, groupRows] = await Promise.all([
					supabase
						.from('profiles')
						.select(
							'id, full_name, role, chapter_label, avatar_url, membership_status',
						)
						.order('full_name', { ascending: true }),
					supabase
						.from('positions')
						.select('id, title, scope')
						.order('title', { ascending: true }),
					supabase
						.from('chapters')
						.select('id, name, region, is_active')
						.eq('is_active', true)
						.order('name', { ascending: true }),
					supabase
						.from('groups')
						.select('id, name, description')
						.order('name', { ascending: true }),
				]);

				if (allMembers.error) throw allMembers.error;
				if (positionRows.error) throw positionRows.error;
				if (chapterRows.error) throw chapterRows.error;
				if (groupRows.error) throw groupRows.error;
				setAdminMembers((allMembers.data || []) as Profile[]);
				setPositions((positionRows.data || []) as Position[]);
				setChapters((chapterRows.data || []) as Chapter[]);
				setGroups((groupRows.data || []) as CommunityGroup[]);
			}
		} catch (loadError) {
			setError(getError(loadError));
		} finally {
			setLoading(false);
		}
	}, [isAdmin, user]);

	useEffect(() => {
		void loadMembers();
	}, [loadMembers]);

	function closeAction() {
		setAction(null);
		setSelectedRoles({});
		setSelectedPositions({});
		setSelectedChapters({});
		setSelectedGroups({});
	}

	function canAssignRole(role: string) {
		if (user?.role === 'super_admin') return true;
		if (user?.role === 'state_admin') {
			return role !== 'super_admin';
		}
		if (user?.role === 'chapter_admin') {
			return ['member', 'moderator', 'chapter_admin'].includes(role);
		}
		return false;
	}

	async function updateMember(
		member: Profile,
		status?: 'approved' | 'suspended' | 'rejected',
		role?: string,
	) {
		if (!supabase || !user || !isAdmin) return;

		setSavingMember(member.id);
		setError('');

		try {
			const update: { membership_status?: string; role?: string } = {};
			if (status) update.membership_status = status;
			if (role) update.role = role;

			if (Object.keys(update).length > 0) {
				const { data: updatedProfile, error: updateError } = await supabase
					.from('profiles')
					.update(update)
					.eq('id', member.id)
					.select('id, role, membership_status')
					.maybeSingle();

				if (updateError) throw updateError;
				if (!updatedProfile) {
					throw new Error(
						'This change was blocked. Confirm that the database administrator policies are applied.',
					);
				}
			}

			if (action === 'approve' || action === 'reject') {
				await supabase
					.from('membership_applications')
					.update({
						status: action === 'approve' ? 'approved' : 'rejected',
						reviewed_by: user.id,
						reviewed_at: new Date().toISOString(),
						review_note:
							action === 'approve'
								? 'Approved by PYFG administrator'
								: 'Application not approved',
					})
					.eq('user_id', member.id);
			}

			if (action === 'chapter') {
				const chapterId = selectedChapters[member.id];
				const chapter = chapters.find((item) => item.id === chapterId);
				if (!chapterId || !chapter) throw new Error('Choose a chapter first.');

				const { error: chapterError } = await supabase
					.from('profiles')
					.update({
						chapter_id: chapterId,
						chapter_label: chapter.name,
					})
					.eq('id', member.id);
				if (chapterError) throw chapterError;
			}

			const positionId = selectedPositions[member.id];
			if (
				(action === 'assign_position' || action === 'promote') &&
				positionId
			) {
				await supabase
					.from('member_positions')
					.delete()
					.eq('member_id', member.id)
					.eq('position_id', positionId);

				const { error: positionError } = await supabase
					.from('member_positions')
					.insert({
						member_id: member.id,
						position_id: positionId,
						appointed_by: user.id,
						chapter_id: null,
					});

				if (positionError) throw positionError;
			}

			if (action === 'remove_position' && positionId) {
				const { error: positionError } = await supabase
					.from('member_positions')
					.delete()
					.eq('member_id', member.id)
					.eq('position_id', positionId);
				if (positionError) throw positionError;
			}

			if (action === 'group_admin' || action === 'remove_group') {
				const groupId = selectedGroups[member.id];
				if (!groupId) throw new Error('Choose a group first.');

				if (action === 'group_admin') {
					const { error: groupError } = await supabase
						.from('group_members')
						.upsert(
							{ member_id: member.id, group_id: groupId, group_role: 'admin' },
							{ onConflict: 'group_id,member_id' },
						);
					if (groupError) throw groupError;
				} else {
					const { error: groupError } = await supabase
						.from('group_members')
						.delete()
						.eq('member_id', member.id)
						.eq('group_id', groupId);
					if (groupError) throw groupError;
				}
			}

			if (
				action === 'notify_member' ||
				action === 'mark_read' ||
				action === 'delete_notifications'
			) {
				if (action === 'notify_member') {
					const { error: notificationError } = await supabase
						.from('notifications')
						.insert({
							member_id: member.id,
							title: notificationTitle.trim() || 'Important PYFG update',
							body:
								notificationBody.trim() ||
								'This is an official PYFG notification.',
							link: '/app/notifications',
						});
					if (notificationError) throw notificationError;
				} else if (action === 'mark_read') {
					const { error: notificationError } = await supabase
						.from('notifications')
						.update({ read_at: new Date().toISOString() })
						.eq('member_id', member.id)
						.is('read_at', null);
					if (notificationError) throw notificationError;
				} else {
					const { error: notificationError } = await supabase
						.from('notifications')
						.delete()
						.eq('member_id', member.id);
					if (notificationError) throw notificationError;
				}
			}

			const title =
				action === 'approve'
					? 'Membership approved'
					: action === 'reject'
						? 'Membership not approved'
						: action === 'suspend'
							? 'Membership suspended'
							: action === 'restore'
								? 'Membership restored'
								: action === 'chapter'
									? 'Chapter updated'
									: action === 'assign_position'
										? 'Position assigned'
										: action === 'remove_position'
											? 'Position removed'
											: 'Account updated';
			const body =
				action === 'approve'
					? 'Your PYFG membership has been approved. Welcome to the member community.'
					: action === 'reject'
						? 'Your membership application was not approved.'
						: action === 'suspend'
							? 'Your PYFG membership has been suspended.'
							: action === 'restore'
								? 'Your PYFG membership has been restored.'
								: action === 'chapter'
									? 'Your PYFG chapter assignment has been updated.'
									: role
										? `Your PYFG role has been updated to ${role.replace('_', ' ')}.`
										: 'Your PYFG account has been updated.';

			if (
				['approve', 'reject', 'suspend', 'restore', 'promote', 'demote', 'chapter', 'assign_position', 'remove_position'].includes(
					action || '',
				)
			) {
				const { error: notificationError } = await supabase.from('notifications').insert({
					member_id: member.id,
					title,
					body,
					link: '/app/notifications',
				});
				if (notificationError) throw notificationError;
			}

			setMembers((current) =>
				current.map((item) => {
					if (item.id !== member.id) return item;
					if (action === 'approve')
						return { ...item, membership_status: 'approved' };
					if (action === 'reject')
						return { ...item, membership_status: 'rejected' };
					if (action === 'suspend')
						return { ...item, membership_status: 'suspended' };
					if (action === 'restore')
						return { ...item, membership_status: 'approved' };
					if (action === 'chapter')
						return {
							...item,
							chapter_id: selectedChapters[member.id] || item.chapter_id,
							chapter_label:
								chapters.find(
									(chapter) =>
										chapter.id === selectedChapters[member.id],
								)?.name || item.chapter_label,
						};
					if (role) return { ...item, role };
					return item;
				}),
			);
			notify(
				action === 'promote'
					? `${member.full_name} was promoted successfully.`
					: action === 'demote'
						? `${member.full_name} was demoted successfully.`
						: action === 'approve'
							? `${member.full_name} was approved.`
							: action === 'reject'
								? `${member.full_name}'s application was rejected.`
								: action === 'suspend'
									? `${member.full_name} was suspended.`
									: action === 'restore'
										? `${member.full_name}'s membership was restored.`
										: 'Member updated successfully.',
			);
		} catch (updateError) {
			setError(getError(updateError));
		} finally {
			setSavingMember('');
		}
	}

	const actionMembers =
		action === 'approve'
			? adminMembers.filter((member) => member.membership_status === 'pending')
			: action === 'reject'
				? adminMembers.filter((member) => member.membership_status === 'pending')
				: action === 'suspend'
				? adminMembers.filter((member) =>
						member.membership_status === 'approved',
					)
					: action === 'restore'
						? adminMembers.filter((member) =>
								member.membership_status === 'suspended',
							)
						: action === 'demote'
							? adminMembers.filter(
									(member) =>
										member.membership_status === 'approved' &&
										member.role !== 'member',
								)
							: action === 'notify_all'
								? []
								: adminMembers.filter((member) =>
										member.membership_status === 'approved',
									);

	async function notifyAllMembers() {
		if (!supabase || !isAdmin) return;

		setSavingMember('all');
		setError('');

		try {
			const approved = adminMembers.filter(
				(member) => member.membership_status === 'approved',
			);
			const rows = approved.map((member) => ({
				member_id: member.id,
				title: notificationTitle.trim() || 'Important PYFG update',
				body:
					notificationBody.trim() ||
					'This is an official PYFG announcement for approved members.',
				link: '/app/notifications',
			}));

			if (rows.length === 0) throw new Error('No approved members found.');

			const { error: notificationError } = await supabase
				.from('notifications')
				.insert(rows);
			if (notificationError) throw notificationError;

			window.dispatchEvent(new Event('apym-notifications-updated'));
		} catch (notificationError) {
			setError(getError(notificationError));
		} finally {
			setSavingMember('');
		}
	}

	return (
		<>
			<PageHead
				eyebrow='THE PEOPLE'
				title='Member directory'
				text='Approved members across the PYFG network.'
			/>
			{isAdmin && (
				<div className='member-admin-actions'>
					<div className='member-admin-toolbar-head'>
						<div>
							<span>ADMIN CONSOLE</span>
							<strong>Manage users</strong>
						</div>
						<small>
							{adminMembers.length} account{adminMembers.length === 1 ? '' : 's'}
						</small>
					</div>

					<div className='member-admin-group'>
						<span className='member-admin-group-label'>Membership</span>
						<div>
							<button className='btn-soft' onClick={() => setAction('approve')}>
								Approve
								<span className='admin-action-count'>
									{adminMembers.filter(
										(member) => member.membership_status === 'pending',
									).length}
								</span>
							</button>
							<button className='btn-soft' onClick={() => setAction('reject')}>
								Reject
							</button>
							<button className='btn-soft admin-suspend' onClick={() => setAction('suspend')}>
								Suspend
							</button>
							<button className='btn-soft' onClick={() => setAction('restore')}>
								Restore
							</button>
						</div>
					</div>

					<div className='member-admin-group'>
						<span className='member-admin-group-label'>Roles & community</span>
						<div>
							<button className='btn-soft' onClick={() => setAction('promote')}>
								Promote
							</button>
							<button className='btn-soft' onClick={() => setAction('demote')}>
								Demote
							</button>
							<button className='btn-soft' onClick={() => setAction('chapter')}>
								Change chapter
							</button>
						</div>
					</div>

					<div className='member-admin-group'>
						<span className='member-admin-group-label'>Positions & groups</span>
						<div>
							<button className='btn-soft' onClick={() => setAction('assign_position')}>
								Assign position
							</button>
							<button className='btn-soft' onClick={() => setAction('remove_position')}>
								Remove position
							</button>
							<button className='btn-soft' onClick={() => setAction('group_admin')}>
								Make group admin
							</button>
							<button className='btn-soft' onClick={() => setAction('remove_group')}>
								Remove from group
							</button>
						</div>
					</div>

					<div className='member-admin-group'>
						<span className='member-admin-group-label'>Notifications</span>
						<div>
							<button className='btn-soft' onClick={() => setAction('notify_member')}>
								Send to member
							</button>
							<button className='btn-soft' onClick={() => setAction('notify_all')}>
								Notify all
							</button>
							<button className='btn-soft' onClick={() => setAction('mark_read')}>
								Mark read
							</button>
							<button className='btn-soft admin-suspend' onClick={() => setAction('delete_notifications')}>
								Delete
							</button>
						</div>
					</div>
				</div>
			)}
			<ErrorMessage message={error} />
			{loading ? (
				<LoadingMessage text='Loading members...' />
			) : (
				<div className='member-grid'>
					{members.map((member) => (
						<article
							className='panel member-card'
							key={member.id}
						>
							<Avatar
								className='member-avatar'
								imagePath={member.avatar_url}
								name={member.full_name}
								onClick={() =>
									nav(
										member.id === user?.id
											? '/app/profile'
											: `/app/profile/${member.id}`,
									)
								}
							/>
							<h3>{member.full_name}</h3>
							<p>{member.chapter_label || 'PYFG member'}</p>
							<span>{member.role.replace('_', ' ')}</span>
							{(member.positionTitles?.length || 0) > 0 && (
								<div className='member-position-list'>
									{member.positionTitles?.map((position) => (
										<small key={position}>{position}</small>
									))}
								</div>
							)}
						</article>
					))}
				</div>
			)}

			{action && (
				<div
					className='admin-modal-backdrop'
					role='presentation'
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) closeAction();
					}}
				>
					<div
						className='admin-action-modal'
						role='dialog'
						aria-modal='true'
						aria-labelledby='member-action-title'
					>
						<div className='admin-modal-header'>
							<div>
								<span className='section-kicker'>MEMBER MANAGEMENT</span>
								<h2 id='member-action-title'>
									{action === 'approve' && 'Approve pending members'}
									{action === 'reject' && 'Reject pending applications'}
									{action === 'suspend' && 'Suspend members'}
									{action === 'restore' && 'Restore suspended members'}
									{action === 'promote' && 'Promote members'}
									{action === 'demote' && 'Demote administrators'}
									{action === 'chapter' && 'Change member chapters'}
									{action === 'assign_position' && 'Assign positions'}
									{action === 'remove_position' && 'Remove positions'}
									{action === 'group_admin' && 'Make members group administrators'}
									{action === 'remove_group' && 'Remove members from groups'}
									{action === 'notify_member' && 'Send a member notification'}
									{action === 'notify_all' && 'Notify all approved members'}
									{action === 'mark_read' && 'Mark member notifications read'}
									{action === 'delete_notifications' && 'Delete member notifications'}
								</h2>
							</div>
							<button
								type='button'
								className='admin-modal-close'
								onClick={closeAction}
								aria-label='Close member management'
							>
								×
							</button>
						</div>

						<div className='admin-member-list'>
							{action === 'notify_all' ? (
								<div className='admin-notification-fields admin-notify-all'>
									<label>
										<span>Notification title</span>
										<input
											value={notificationTitle}
											onChange={(event) => setNotificationTitle(event.target.value)}
										/>
									</label>
									<label>
										<span>Notification message</span>
										<textarea
											value={notificationBody}
											onChange={(event) => setNotificationBody(event.target.value)}
										/>
									</label>
									<button
										className='admin-member-button'
										disabled={savingMember === 'all'}
										onClick={() => void notifyAllMembers()}
									>
										{savingMember === 'all' ? 'Sending...' : 'Send to all approved members'}
									</button>
								</div>
							) : actionMembers.length === 0 ? (
								<div className='admin-member-empty'>
									No users are available for this action.
								</div>
							) : (
								actionMembers.map((member) => (
									<div
										className='admin-member-row'
										key={member.id}
									>
										<Avatar
											className='admin-member-avatar'
											imagePath={member.avatar_url}
											name={member.full_name}
											onClick={() =>
												nav(
													member.id === user?.id
														? '/app/profile'
														: `/app/profile/${member.id}`,
												)
											}
										/>
										<div className='admin-member-name'>
											<b>{member.full_name}</b>
											<small>
												{member.chapter_label || 'PYFG'} ·{' '}
												{member.role.replace('_', ' ')}
											</small>
										</div>

										{(action === 'promote' || action === 'demote') && (
											<>
												<select
													aria-label={`Role for ${member.full_name}`}
													value={
														selectedRoles[member.id] ||
														(action === 'promote'
															? (member.role === 'member'
																? 'moderator'
																: member.role)
															: 'member')
													}
													onChange={(event) =>
														setSelectedRoles((current) => ({
															...current,
															[member.id]: event.target.value,
														}))
													}
												>
													{(action === 'demote'
														? ['member']
														: [
																'member',
																'moderator',
																'chapter_admin',
																'state_admin',
																'super_admin',
															]
													)
														.filter(canAssignRole)
														.map((role) => (
															<option
																value={role}
																key={role}
															>
																{role.replace('_', ' ')}
															</option>
														))}
												</select>
											</>
										)}

										{action === 'chapter' && (
											<select
												aria-label={`Chapter for ${member.full_name}`}
												value={selectedChapters[member.id] || ''}
												onChange={(event) =>
													setSelectedChapters((current) => ({
														...current,
														[member.id]: event.target.value,
													}))
												}
											>
												<option value=''>Choose chapter</option>
												{chapters.map((chapter) => (
													<option value={chapter.id} key={chapter.id}>
														{chapter.name}
													</option>
												))}
											</select>
										)}

										{(action === 'assign_position' ||
											action === 'remove_position') && (
											<select
												aria-label={`Position for ${member.full_name}`}
												value={selectedPositions[member.id] || ''}
												onChange={(event) =>
													setSelectedPositions((current) => ({
														...current,
														[member.id]: event.target.value,
													}))
												}
											>
												<option value=''>Choose position</option>
												{positions.map((position) => (
													<option value={position.id} key={position.id}>
														{position.title} ({position.scope})
													</option>
												))}
											</select>
										)}

										{(action === 'group_admin' ||
											action === 'remove_group') && (
											<select
												aria-label={`Group for ${member.full_name}`}
												value={selectedGroups[member.id] || ''}
												onChange={(event) =>
													setSelectedGroups((current) => ({
														...current,
														[member.id]: event.target.value,
													}))
												}
											>
												<option value=''>Choose group</option>
												{groups.map((group) => (
													<option value={group.id} key={group.id}>
														{group.name}
													</option>
												))}
											</select>
										)}

										{action === 'notify_member' && (
											<div className='admin-notification-fields'>
												<input
													value={notificationTitle}
													onChange={(event) => setNotificationTitle(event.target.value)}
													placeholder='Notification title'
												/>
												<textarea
													value={notificationBody}
													onChange={(event) => setNotificationBody(event.target.value)}
													placeholder='Notification message'
												/>
											</div>
										)}

										<button
											className={
												action === 'suspend'
													? 'admin-member-button danger'
													: 'admin-member-button'
											}
											disabled={savingMember === member.id}
											onClick={() =>
												void updateMember(
													member,
													action === 'approve'
														? 'approved'
														: action === 'suspend'
															? 'suspended'
															: action === 'restore'
																? 'approved'
																: action === 'reject'
																	? 'rejected'
															: undefined,
													action === 'promote' || action === 'demote'
														? selectedRoles[member.id] ||
															(action === 'demote' ? 'member' : 'moderator')
														: undefined,
												)
											}
										>
											{savingMember === member.id
												? 'Saving...'
												: action === 'approve'
													? 'Approve'
													: action === 'reject'
														? 'Reject'
														: action === 'suspend'
															? 'Suspend'
															: action === 'restore'
																? 'Restore'
																: action === 'promote'
																	? 'Apply role'
																	: action === 'demote'
																		? 'Demote'
																		: action === 'chapter'
																			? 'Change chapter'
																			: action === 'assign_position'
																				? 'Assign'
																				: action === 'remove_position'
																					? 'Remove'
																					: action === 'group_admin'
																						? 'Make admin'
																						: action === 'remove_group'
																							? 'Remove'
																							: action === 'notify_member'
																								? 'Send'
																								: action === 'mark_read'
																									? 'Mark read'
																									: 'Delete'}
										</button>
									</div>
								))
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
}

/* =========================================================
   NOTIFICATIONS
========================================================= */

export function Notifications() {
	const { user, notify } = useStore();
	const [notifications, setNotifications] = useState<NotificationItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [clearing, setClearing] = useState(false);
	const [deletingId, setDeletingId] = useState<string | null>(null);
	const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);

	const loadNotifications = useCallback(async (showLoading = true) => {
		if (!supabase || !user) return;
		if (showLoading) setLoading(true);
		setError('');

		try {
			const { data, error: notificationError } = await supabase
				.from('notifications')
				.select('id, title, body, link, read_at, created_at')
				.eq('member_id', user.id)
				.order('created_at', { ascending: false });

			if (notificationError) throw notificationError;
			setNotifications((data || []) as NotificationItem[]);
		} catch (loadError) {
			setError(getError(loadError));
		} finally {
			if (showLoading) setLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadNotifications();
	}, [loadNotifications]);

	useEffect(() => {
		const refreshOnFocus = () => {
			if (document.visibilityState === 'visible') {
				void loadNotifications(false);
			}
		};

		window.addEventListener('focus', refreshOnFocus);
		document.addEventListener('visibilitychange', refreshOnFocus);

		return () => {
			window.removeEventListener('focus', refreshOnFocus);
			document.removeEventListener('visibilitychange', refreshOnFocus);
		};
	}, [loadNotifications]);

	useEffect(() => {
		if (!supabase || !user) return;

		const client = supabase;
		const channel = client
			.channel(`notifications-${user.id}`)
			.on(
				'postgres_changes',
				{
					event: '*',
					schema: 'public',
					table: 'notifications',
					filter: `member_id=eq.${user.id}`,
				},
				() => {
					void loadNotifications(false);
					window.dispatchEvent(new Event('apym-notifications-updated'));
				},
			)
			.subscribe();

		return () => {
			void client.removeChannel(channel);
		};
	}, [loadNotifications, user]);

	async function markRead(notification: NotificationItem) {
		if (!supabase || !user || notification.read_at) return;
		try {
			const { error: updateError } = await supabase
				.from('notifications')
				.update({ read_at: new Date().toISOString() })
				.eq('id', notification.id)
				.eq('member_id', user.id);

			if (updateError) throw updateError;
			setNotifications((current) =>
				current.map((item) =>
					item.id === notification.id
						? { ...item, read_at: new Date().toISOString() }
						: item,
				),
			);
			window.dispatchEvent(new Event('apym-notifications-updated'));
			notify('Notification marked as read.');
		} catch (readError) {
			setError(getError(readError));
		}
	}

	async function markAllRead() {
		if (!supabase || !user) return;

		try {
			const { error: updateError } = await supabase
				.from('notifications')
				.update({ read_at: new Date().toISOString() })
				.eq('member_id', user.id)
				.is('read_at', null);

			if (updateError) throw updateError;

			setNotifications((current) =>
				current.map((item) =>
					item.read_at
						? item
						: { ...item, read_at: new Date().toISOString() },
				),
			);
			window.dispatchEvent(new Event('apym-notifications-updated'));
			notify('All notifications marked as read.');
		} catch (readError) {
			setError(getError(readError));
		}
	}

	async function clearNotifications() {
		if (!supabase || !user) return;

		setClearing(true);
		setError('');

		try {
			const { data, error: deleteError } = await supabase
				.from('notifications')
				.delete()
				.eq('member_id', user.id)
				.select('id');

			if (deleteError) throw deleteError;

			setNotifications([]);
			window.dispatchEvent(new Event('apym-notifications-updated'));
			notify(
				data?.length
					? `${data.length} notification${data.length === 1 ? '' : 's'} cleared.`
					: 'All notifications cleared.',
			);
		} catch (deleteError) {
			setError(getError(deleteError));
		} finally {
			setClearing(false);
		}
	}

	async function deleteNotification(notification: NotificationItem) {
		if (!supabase || !user) return;

		setDeletingId(notification.id);
		setError('');

		try {
			const { data, error: deleteError } = await supabase
				.from('notifications')
				.delete()
				.eq('id', notification.id)
				.eq('member_id', user.id)
				.select('id');

			if (deleteError) throw deleteError;
			if (!data?.length) {
				throw new Error('The notification could not be deleted.');
			}

			setNotifications((current) =>
				current.filter((item) => item.id !== notification.id),
			);
			window.dispatchEvent(new Event('apym-notifications-updated'));
			notify('Notification deleted.');
		} catch (deleteError) {
			setError(getError(deleteError));
		} finally {
			setDeletingId(null);
		}
	}

	return (
		<>
			<PageHead
				eyebrow='STAY INFORMED'
				title='Notifications'
				text='Important PYFG updates, community activity and birthday messages.'
			/>
			{notifications.length > 0 && (
				<div className='notification-toolbar'>
					<span>
						{notifications.filter((notification) => !notification.read_at).length}{' '}unread
					</span>
					<div className='notification-toolbar-actions'>
						{notifications.some((notification) => !notification.read_at) && (
							<button
								className='btn-soft'
								onClick={() => void markAllRead()}
							>
								Mark all read
							</button>
						)}
						<button
							className='notification-clear-button'
							onClick={() =>
								setConfirmation({
									title: 'Clear all notifications?',
									message:
										'Every notification in your inbox will be permanently removed.',
									confirmLabel: 'Clear all',
									action: clearNotifications,
								})
							}
							disabled={clearing}
						>
							{clearing ? <Loader2 size={14} className='spin' /> : <Trash2 size={14} />}
							{clearing ? 'Clearing...' : 'Clear all'}
						</button>
					</div>
				</div>
			)}
			<ErrorMessage message={error} />
			{loading ? (
				<LoadingMessage text='Loading notifications...' />
			) : notifications.length === 0 ? (
				<div className='panel empty-state'>
					<Bell />
					<h3>No notifications yet</h3>
					<p>Important updates will appear here.</p>
				</div>
			) : (
				<div className='panel notification-list'>
					{notifications.map((notification) => (
						<div
							key={notification.id}
							className={notification.read_at ? '' : 'unread'}
						>
							<Bell />
							<span>
								{notification.link ? (
									<Link
										className='notification-title-link'
										to={notification.link}
									>
										<b>{notification.title}</b>
									</Link>
								) : (
									<b>{notification.title}</b>
								)}
								<small>{notification.body}</small>
							</span>
							<time>{formatDate(notification.created_at)}</time>
							{!notification.read_at && (
								<button
									className='btn-soft'
									onClick={() => markRead(notification)}
								>
									Mark read
								</button>
							)}
							<button
								className='notification-delete-button'
								onClick={() =>
									setConfirmation({
										title: 'Delete notification?',
										message: 'This notification will be permanently removed.',
										confirmLabel: 'Delete',
										action: () => deleteNotification(notification),
									})
								}
								aria-label={`Delete notification: ${notification.title}`}
								title='Delete notification'
								disabled={deletingId === notification.id}
							>
								{deletingId === notification.id ? (
									<Loader2 size={14} className='spin' />
								) : (
									<Trash2 size={14} />
								)}
							</button>
						</div>
					))}
				</div>
			)}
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

export function Settings() {
	const { theme, setTheme, colorMode, setColorMode, user } = useStore();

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
						Choose a colour theme and interface accent. Preferences are saved on
						this device.
					</p>

					<button
						type='button'
						className='color-mode-toggle'
						role='switch'
						aria-checked={colorMode === 'dark'}
						aria-label='Dark mode'
						onClick={() =>
							setColorMode(colorMode === 'dark' ? 'light' : 'dark')
						}
					>
						<span className='color-mode-track'>
							<i />
						</span>
						<span>{colorMode === 'dark' ? 'Dark mode on' : 'Light mode on'}</span>
						{colorMode === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
					</button>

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
								aria-pressed={theme === value}
								key={value}
								onClick={() => setTheme(value)}
							>
								<i className={`swatch ${value}`} />
								{label}
							</button>
						))}
					</div>

					<label className='custom-accent'>
						<span>Custom accent</span>
						<input
							type='color'
							aria-label='Choose a custom accent colour'
							value={/^#[0-9a-f]{6}$/i.test(theme) ? theme : '#10b981'}
							onChange={(event) => setTheme(event.target.value)}
						/>
					</label>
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
