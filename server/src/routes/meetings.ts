
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { authenticate, requireAdmin } from '../middleware/authenticate.js';

const router = Router();

function getRoomService() {
  const url = process.env.LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;

  if (!url || !key || !secret) {
    throw new Error('LiveKit environment variables are missing.');
  }

  return new RoomServiceClient(url, key, secret);
}

function canAccessMeeting(
  meeting: {
    access_level: string;
    chapter_id: string | null;
  },
  user: {
    role: string;
    chapter_id: string | null;
  },
) {
  const isAdmin = [
    'chapter_admin',
    'state_admin',
    'super_admin',
  ].includes(user.role);

  if (isAdmin) return true;

  if (meeting.access_level === 'all_members') return true;

  if (
    meeting.access_level === 'chapter' &&
    meeting.chapter_id &&
    meeting.chapter_id === user.chapter_id
  ) {
    return true;
  }

  return false;
}

// Schedule a meeting. Admin only.
router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { title, description, starts_at, ends_at, chapter_id, access_level } =
      req.body;

    if (!title?.trim() || !starts_at) {
      res.status(400).json({ error: 'Meeting title and start time are required.' });
      return;
    }

    const startDate = new Date(starts_at);

    if (Number.isNaN(startDate.getTime()) || startDate <= new Date()) {
      res.status(400).json({ error: 'Choose a valid future meeting time.' });
      return;
    }

    if (ends_at) {
      const endDate = new Date(ends_at);

      if (Number.isNaN(endDate.getTime()) || endDate <= startDate) {
        res.status(400).json({ error: 'Meeting end time must be after its start time.' });
        return;
      }
    }

    const allowedLevels = ['leadership', 'chapter', 'all_members'];

    if (access_level && !allowedLevels.includes(access_level)) {
      res.status(400).json({ error: 'Invalid meeting access level.' });
      return;
    }

    const roomName = `apym-${randomUUID()}`;

    const { data, error } = await req.apym!.supabase
      .from('meetings')
      .insert({
        title: title.trim(),
        description: description?.trim() || null,
        starts_at: startDate.toISOString(),
        ends_at: ends_at ? new Date(ends_at).toISOString() : null,
        chapter_id: chapter_id || null,
        access_level: access_level || 'all_members',
        room_name: roomName,
        status: 'scheduled',
        created_by: req.apym!.user.id,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'Meeting scheduled successfully.',
      meeting: data,
    });
  } catch (error) {
    console.error('Schedule meeting error:', error);
    res.status(500).json({ error: 'Unable to schedule meeting.' });
  }
});

// Start a scheduled meeting. Admin only.
router.post('/:id/start', authenticate, requireAdmin, async (req, res) => {
  try {
    const client = req.apym!.supabase;

    const { data: meeting, error: findError } = await client
      .from('meetings')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (findError) throw findError;

    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }

    if (meeting.status !== 'scheduled') {
      res.status(409).json({ error: 'Only scheduled meetings can be started.' });
      return;
    }

    if (!meeting.room_name) {
      res.status(400).json({ error: 'This meeting has no room assigned.' });
      return;
    }

    const roomService = getRoomService();

    await roomService.createRoom({
      name: meeting.room_name,
      emptyTimeout: 10 * 60,
      maxParticipants: 100,
    });

    const { data, error } = await client
      .from('meetings')
      .update({
        status: 'live',
        started_at: new Date().toISOString(),
      })
      .eq('id', meeting.id)
      .eq('status', 'scheduled')
      .select()
      .single();

    if (error) {
      await roomService.deleteRoom(meeting.room_name).catch(() => undefined);
      throw error;
    }

    res.json({ message: 'Meeting started.', meeting: data });
  } catch (error) {
    console.error('Start meeting error:', error);
    res.status(500).json({ error: 'Unable to start meeting.' });
  }
});

// End a live meeting. Admin only.
router.post('/:id/end', authenticate, requireAdmin, async (req, res) => {
  try {
    const client = req.apym!.supabase;

    const { data: meeting, error: findError } = await client
      .from('meetings')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (findError) throw findError;

    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }

    if (meeting.status !== 'live') {
      res.status(409).json({ error: 'This meeting is not currently live.' });
      return;
    }

    const { data, error } = await client
      .from('meetings')
      .update({
        status: 'ended',
        ended_at: new Date().toISOString(),
      })
      .eq('id', meeting.id)
      .eq('status', 'live')
      .select()
      .single();

    if (error) throw error;

    if (meeting.room_name) {
      await getRoomService()
        .deleteRoom(meeting.room_name)
        .catch((roomError) => {
          console.error('LiveKit room cleanup error:', roomError);
        });
    }

    res.json({ message: 'Meeting ended.', meeting: data });
  } catch (error) {
    console.error('End meeting error:', error);
    res.status(500).json({ error: 'Unable to end meeting.' });
  }
});

// Generate a short-lived LiveKit token for an authorised member.
router.post('/:id/token', authenticate, async (req, res) => {
  try {
    const { user, supabase: client } = req.apym!;

    const { data: meeting, error } = await client
      .from('meetings')
      .select('id, title, room_name, status, access_level, chapter_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;

    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found or you cannot access it.' });
      return;
    }

    if (!canAccessMeeting(meeting, user)) {
      res.status(403).json({ error: 'You are not authorised to join this meeting.' });
      return;
    }

    if (meeting.status !== 'live' || !meeting.room_name) {
      res.status(409).json({ error: 'This meeting is not live yet.' });
      return;
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const livekitUrl = process.env.LIVEKIT_URL;

    if (!apiKey || !apiSecret || !livekitUrl) {
      throw new Error('LiveKit credentials are not configured.');
    }

    const token = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: user.name,
      ttl: '1h',
    });

    token.addGrant({
      roomJoin: true,
      room: meeting.room_name,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    res.json({
      token: await token.toJwt(),
      serverUrl: livekitUrl,
      roomName: meeting.room_name,
      meetingTitle: meeting.title,
    });
  } catch (error) {
    console.error('Meeting token error:', error);
    res.status(500).json({ error: 'Unable to create meeting access token.' });
  }
});

export default router;
