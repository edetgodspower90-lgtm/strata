import { getSupabaseClient } from './supabase';
import {
  importUserStorageFromSupabase,
  uploadMediaAsset,
  type StoredStorageFile,
} from './storage-adapter';
import type {
  AudienceSetting,
  BlipNotification,
  BlipPost,
  BlipSettings,
  BlipStory,
  BlipWorld,
  Conversation,
  CreatorSummary,
  DirectMessage,
  IrCategory,
  IrRoom,
  IrRoomType,
  NavSection,
  NotificationType,
  PostMediaType,
  ProfileLink,
  UserProfile,
  WorldCategory,
} from '@/types/blip';

interface SupabaseSnapshot {
  profile: UserProfile | null;
  creators: CreatorSummary[];
  posts: BlipPost[];
  stories: BlipStory[];
  worlds: BlipWorld[];
  irRooms: IrRoom[];
  conversations: Conversation[];
  notifications: BlipNotification[];
  settings: Partial<BlipSettings> | null;
  storageFiles: StoredStorageFile[];
}

async function createNotificationRecord(params: {
  recipientId: string;
  actorId: string;
  type: NotificationType;
  title: string;
  body: string;
  targetSection: NavSection;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (!params.recipientId || params.recipientId === params.actorId) return;

  await supabase.from('notifications').insert({
    recipient_id: params.recipientId,
    actor_id: params.actorId,
    type: params.type,
    title: params.title,
    body: params.body,
    target_section: params.targetSection,
  });
}

export async function fetchConversationsForUser(
  userId: string
): Promise<Conversation[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data: myMembership } = await supabase
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', userId);

  const convIds = Array.from(
    new Set(
      (myMembership ?? []).map((row) => row.conversation_id as string)
    )
  );
  if (convIds.length === 0) return [];

  const [convsRes, partsRes, msgsRes] = await Promise.all([
    supabase
      .from('conversations')
      .select('id, updated_at')
      .in('id', convIds)
      .order('updated_at', { ascending: false }),
    supabase
      .from('conversation_participants')
      .select(
        'conversation_id, user_id, profile:profiles(id, username, display_name, avatar_url)'
      )
      .in('conversation_id', convIds),
    supabase
      .from('direct_messages')
      .select('*')
      .in('conversation_id', convIds)
      .order('created_at', { ascending: true }),
  ]);

  const participants = partsRes.data ?? [];
  const messages = msgsRes.data ?? [];

  return (convsRes.data ?? []).map((conv) => {
    const convParts = participants.filter(
      (p) => p.conversation_id === conv.id
    );
    const otherPart =
      convParts.find((p) => p.user_id !== userId) ?? convParts[0];
    const rawProfile = otherPart?.profile;
    const otherProfile = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;

    const convMessages: DirectMessage[] = messages
      .filter((m) => m.conversation_id === conv.id)
      .map((m) => ({
        id: m.id as string,
        senderId: m.sender_id as string,
        text: (m.text as string) || '',
        attachmentUrl: (m.attachment_url as string | null) || null,
        attachmentType:
          (m.attachment_type as 'image' | 'video' | null) || null,
        createdAt: m.created_at as string,
      }));

    return {
      id: conv.id as string,
      participantId: (otherProfile?.id as string) || (otherPart?.user_id as string) || undefined,
      participantName: (otherProfile?.display_name as string) || 'BLIP Member',
      participantUsername: (otherProfile?.username as string) || 'member',
      participantAvatarUrl: (otherProfile?.avatar_url as string | null) || null,
      isOnline: true,
      unreadCount: 0,
      messages: convMessages,
      updatedAt: (conv.updated_at as string) || new Date().toISOString(),
    };
  });
}

export async function fetchSupabaseSnapshot(
  userId: string
): Promise<SupabaseSnapshot | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const [
    profileRes,
    allProfilesRes,
    allFollowsRes,
    settingsRes,
    worldsRes,
    worldMembersRes,
    postsRes,
    likesRes,
    bookmarksRes,
    commentsRes,
    storiesRes,
    irRes,
    notifRes,
    conversations,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('profiles')
      .select('id, username, display_name, bio, avatar_url, created_at')
      .order('created_at', { ascending: false })
      .limit(80),
    supabase.from('follows').select('follower_id, following_id'),
    supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('worlds')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase.from('world_members').select('world_id, user_id'),
    supabase
      .from('posts')
      .select(
        '*, author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url), world:worlds(id, name), ir_room:ir_rooms(id, title, category)'
      )
      .order('created_at', { ascending: false })
      .limit(80),
    supabase.from('post_likes').select('post_id, user_id'),
    supabase
      .from('post_bookmarks')
      .select('post_id')
      .eq('user_id', userId),
    supabase
      .from('post_comments')
      .select(
        '*, author:profiles!post_comments_author_id_fkey(username, display_name, avatar_url)'
      )
      .order('created_at', { ascending: true }),
    supabase
      .from('stories')
      .select(
        '*, author:profiles!stories_author_id_fkey(username, display_name, avatar_url)'
      )
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false }),
    supabase
      .from('ir_rooms')
      .select(
        '*, host:profiles!ir_rooms_host_id_fkey(username, display_name)'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select(
        '*, actor:profiles!notifications_actor_id_fkey(username, display_name)'
      )
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
    fetchConversationsForUser(userId),
  ]);

  const importedStorage = await importUserStorageFromSupabase(userId).catch(
    () => ({ avatarUrl: null, bannerUrl: null, files: [] })
  );

  if (postsRes.error && postsRes.error.code === '42P01') {
    throw new Error(
      'Database tables have not been created yet. Run supabase/schema.sql in your Supabase SQL Editor.'
    );
  }

  let profileRow = profileRes.data;
  if (!profileRow) {
    const { data: authData } = await supabase.auth.getUser();
    const authUser = authData.user;
    if (authUser && authUser.id === userId) {
      const metaUsername =
        typeof authUser.user_metadata?.username === 'string'
          ? authUser.user_metadata.username
          : authUser.email?.split('@')[0] || '';
      const cleanBase = metaUsername
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '');
      const fallbackUsername = cleanBase
        ? `${cleanBase}_${userId.slice(0, 4)}`
        : `user_${userId.slice(0, 8)}`;
      const fallbackDisplayName =
        (typeof authUser.user_metadata?.display_name === 'string' &&
          authUser.user_metadata.display_name.trim()) ||
        authUser.email?.split('@')[0] ||
        'BLIP Member';

      const { data: insertedProfile } = await supabase
        .from('profiles')
        .upsert(
          {
            id: userId,
            username: cleanBase || fallbackUsername,
            display_name: fallbackDisplayName,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .maybeSingle();

      if (insertedProfile) {
        profileRow = insertedProfile;
      } else {
        const { data: retryProfile } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              username: fallbackUsername,
              display_name: fallbackDisplayName,
            },
            { onConflict: 'id' }
          )
          .select('*')
          .maybeSingle();
        profileRow = retryProfile ?? null;
      }

      await supabase
        .from('user_settings')
        .upsert({ user_id: userId }, { onConflict: 'user_id' });
    }
  }

  const followRows = allFollowsRes.data ?? [];
  const myFollowersCount = followRows.filter(
    (f) => f.following_id === userId
  ).length;
  const myFollowingCount = followRows.filter(
    (f) => f.follower_id === userId
  ).length;

  const profile: UserProfile | null = profileRow
    ? {
        id: profileRow.id,
        displayName: profileRow.display_name || 'BLIP Member',
        username: profileRow.username || 'member',
        bio: profileRow.bio || '',
        avatarUrl: profileRow.avatar_url || importedStorage.avatarUrl,
        bannerUrl: profileRow.banner_url || importedStorage.bannerUrl,
        links: Array.isArray(profileRow.links)
          ? (profileRow.links as ProfileLink[])
          : [],
        followersCount: myFollowersCount,
        followingCount: myFollowingCount,
        joinedAt: profileRow.created_at || new Date().toISOString(),
      }
    : null;

  const rawPosts = postsRes.data ?? [];
  const creators: CreatorSummary[] = (allProfilesRes.data ?? [])
    .filter((p) => p.id !== userId)
    .map((p) => ({
      id: p.id as string,
      displayName: (p.display_name as string) || 'BLIP Member',
      username: (p.username as string) || 'member',
      bio: (p.bio as string) || '',
      avatarUrl: (p.avatar_url as string | null) || null,
      followersCount: followRows.filter((f) => f.following_id === p.id).length,
      followingCount: followRows.filter((f) => f.follower_id === p.id).length,
      postsCount: rawPosts.filter((post) => post.author_id === p.id).length,
      isFollowing: followRows.some(
        (f) => f.follower_id === userId && f.following_id === p.id
      ),
      followsMe: followRows.some(
        (f) => f.follower_id === p.id && f.following_id === userId
      ),
    }));

  const memberRows = worldMembersRes.data ?? [];
  const worlds: BlipWorld[] = (worldsRes.data ?? []).map((w) => {
    const members = memberRows.filter((m) => m.world_id === w.id);
    return {
      id: w.id,
      name: w.name,
      slug: w.slug,
      category: w.category as WorldCategory,
      description: w.description,
      coverUrl: w.cover_url || null,
      memberCount: members.length,
      joined: members.some((m) => m.user_id === userId),
      createdByMe: w.created_by === userId,
      createdAt: w.created_at,
    };
  });

  const likeRows = likesRes.data ?? [];
  const bookmarkedSet = new Set(
    (bookmarksRes.data ?? []).map((b) => b.post_id as string)
  );
  const commentRows = commentsRes.data ?? [];

  const posts: BlipPost[] = rawPosts.map((p) => {
    const author = Array.isArray(p.author) ? p.author[0] : p.author;
    const world = Array.isArray(p.world) ? p.world[0] : p.world;
    const irRoom = Array.isArray(p.ir_room) ? p.ir_room[0] : p.ir_room;
    const postLikes = likeRows.filter((l) => l.post_id === p.id);
    const postComments = commentRows
      .filter((c) => c.post_id === p.id)
      .map((c) => {
        const commentAuthor = Array.isArray(c.author) ? c.author[0] : c.author;
        return {
          id: c.id as string,
          authorName:
            (commentAuthor?.display_name as string) || 'BLIP Member',
          authorUsername: (commentAuthor?.username as string) || 'member',
          authorAvatarUrl: (commentAuthor?.avatar_url as string | null) || null,
          content: c.content as string,
          createdAt: c.created_at as string,
        };
      });

    return {
      id: p.id,
      authorId: p.author_id,
      authorName: author?.display_name || 'BLIP Member',
      authorUsername: author?.username || 'member',
      authorAvatarUrl: author?.avatar_url || null,
      mediaType: p.media_type as PostMediaType,
      mediaUrl: p.media_url || null,
      caption: p.caption || '',
      hashtags: Array.isArray(p.hashtags) ? p.hashtags : [],
      audience: (p.audience as AudienceSetting) || 'public',
      worldId: world?.id,
      worldName: world?.name,
      irRoomId: irRoom?.id,
      irRoomTitle: irRoom?.title,
      irRoomCategory: irRoom?.category as IrCategory | undefined,
      likesCount: postLikes.length,
      likedByMe: postLikes.some((l) => l.user_id === userId),
      bookmarkedByMe: bookmarkedSet.has(p.id),
      sharesCount: p.shares_count ?? 0,
      comments: postComments,
      createdAt: p.created_at,
    };
  });

  const stories: BlipStory[] = (storiesRes.data ?? []).map((s) => {
    const author = Array.isArray(s.author) ? s.author[0] : s.author;
    return {
      id: s.id,
      authorName: author?.display_name || 'BLIP Member',
      authorUsername: author?.username || 'member',
      authorAvatarUrl: author?.avatar_url || null,
      mediaUrl: s.media_url || null,
      textOverlay: s.text_overlay || '',
      accentTone:
        (s.accent_tone as 'violet' | 'blue' | 'indigo') || 'violet',
      createdAt: s.created_at,
      viewed: false,
    };
  });

  const irRooms: IrRoom[] = (irRes.data ?? []).map((r) => {
    const host = Array.isArray(r.host) ? r.host[0] : r.host;
    return {
      id: r.id,
      title: r.title,
      category: r.category as IrCategory,
      roomType: r.room_type as IrRoomType,
      description: r.description,
      hostName: host?.display_name || 'Host',
      hostUsername: host?.username || 'member',
      participantCount: r.participant_count ?? 1,
      isLive: Boolean(r.is_live),
      coverUrl: r.cover_url || null,
      createdAt: r.created_at,
    };
  });

  const notifications: BlipNotification[] = (notifRes.data ?? []).map((n) => {
    const actor = Array.isArray(n.actor) ? n.actor[0] : n.actor;
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      actorName: actor?.display_name || 'BLIP',
      actorUsername: actor?.username || 'blip',
      read: Boolean(n.read),
      createdAt: n.created_at,
      targetSection: n.target_section || undefined,
    };
  });

  const sRow = settingsRes.data;
  const settings: Partial<BlipSettings> | null = sRow
    ? {
        theme: sRow.theme === 'light' ? 'light' : 'dark',
        feedStyle:
          sRow.feed_style === 'mosaic' || sRow.feed_style === 'thread'
            ? sRow.feed_style
            : 'pulse',
        reducedMotion: Boolean(sRow.reduced_motion),
        compactFeed: Boolean(sRow.compact_feed),
        accountPrivate: Boolean(sRow.account_private),
        allowMessagesFrom: sRow.allow_messages_from || 'everyone',
        showActivityStatus: sRow.show_activity_status ?? true,
        twoFactorEnabled: Boolean(sRow.two_factor_enabled),
        notifyLikes: sRow.notify_likes ?? true,
        notifyComments: sRow.notify_comments ?? true,
        notifyFollowers: sRow.notify_followers ?? true,
        notifyMentions: sRow.notify_mentions ?? true,
        notifyMessages: sRow.notify_messages ?? true,
        notifyWorlds: sRow.notify_worlds ?? true,
      }
    : null;

  return {
    profile,
    creators,
    posts,
    stories,
    worlds,
    irRooms,
    conversations,
    notifications,
    settings,
    storageFiles: importedStorage.files,
  };
}

export async function syncCreatePost(
  userId: string,
  input: {
    mediaType: PostMediaType;
    mediaUrl: string | null;
    caption: string;
    hashtags: string[];
    audience: AudienceSetting;
    worldId?: string;
    irRoomId?: string;
  }
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  let uploadedMediaUrl = input.mediaUrl;
  if (input.mediaUrl && input.mediaUrl.startsWith('data:')) {
    const ext = input.mediaType === 'video' ? 'mp4' : 'png';
    const res = await uploadMediaAsset(input.mediaUrl, 'post-media', userId, ext);
    uploadedMediaUrl = res.url;
  }

  const { data } = await supabase
    .from('posts')
    .insert({
      author_id: userId,
      world_id: input.worldId || null,
      ir_room_id: input.irRoomId || null,
      media_type: input.mediaType,
      media_url: uploadedMediaUrl,
      caption: input.caption.trim(),
      hashtags: input.hashtags,
      audience: input.audience,
    })
    .select('id')
    .single();

  return data?.id ?? null;
}

export async function syncDeletePost(postId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from('posts').delete().eq('id', postId);
}

export async function syncSavePostToWorld(
  userId: string,
  postId: string,
  worldId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase
    .from('posts')
    .update({ world_id: worldId })
    .eq('id', postId)
    .eq('author_id', userId);
}

export async function syncToggleLike(
  userId: string,
  postId: string,
  liked: boolean,
  recipientId?: string,
  actorName?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (liked) {
    await supabase
      .from('post_likes')
      .upsert({ post_id: postId, user_id: userId });

    if (recipientId && recipientId !== userId) {
      await createNotificationRecord({
        recipientId,
        actorId: userId,
        type: 'like',
        title: `${actorName || 'Someone'} liked your post`,
        body: 'Tap to check your recent post activity.',
        targetSection: 'home',
      });
    }
  } else {
    await supabase
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
  }
}

export async function syncToggleBookmark(
  userId: string,
  postId: string,
  bookmarked: boolean
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (bookmarked) {
    await supabase
      .from('post_bookmarks')
      .upsert({ post_id: postId, user_id: userId });
  } else {
    await supabase
      .from('post_bookmarks')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
  }
}

export async function syncAddComment(
  userId: string,
  postId: string,
  content: string,
  recipientId?: string,
  actorName?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from('post_comments').insert({
    post_id: postId,
    author_id: userId,
    content,
  });

  if (recipientId && recipientId !== userId) {
    await createNotificationRecord({
      recipientId,
      actorId: userId,
      type: 'comment',
      title: `${actorName || 'Someone'} commented on your post`,
      body: content.slice(0, 120),
      targetSection: 'home',
    });
  }
}

export async function syncCreateStory(
  userId: string,
  input: {
    mediaUrl: string | null;
    textOverlay: string;
    accentTone: 'violet' | 'blue' | 'indigo';
  }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  let uploadedUrl = input.mediaUrl;
  if (input.mediaUrl && input.mediaUrl.startsWith('data:')) {
    const res = await uploadMediaAsset(input.mediaUrl, 'post-media', userId, 'png');
    uploadedUrl = res.url;
  }

  await supabase.from('stories').insert({
    author_id: userId,
    media_url: uploadedUrl,
    text_overlay: input.textOverlay.trim(),
    accent_tone: input.accentTone,
  });
}

export async function syncCreateWorld(
  userId: string,
  world: {
    name: string;
    slug: string;
    category: string;
    description: string;
    coverUrl: string | null;
  }
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  let uploadedCoverUrl = world.coverUrl;
  if (world.coverUrl && world.coverUrl.startsWith('data:')) {
    const res = await uploadMediaAsset(world.coverUrl, 'post-media', userId, 'png');
    uploadedCoverUrl = res.url;
  }

  const { data } = await supabase
    .from('worlds')
    .insert({
      name: world.name,
      slug: world.slug,
      category: world.category,
      description: world.description,
      cover_url: uploadedCoverUrl,
      created_by: userId,
    })
    .select('id')
    .single();

  if (data?.id) {
    await supabase
      .from('world_members')
      .upsert({ world_id: data.id, user_id: userId });
  }

  return data?.id ?? null;
}

export async function syncToggleJoinWorld(
  userId: string,
  worldId: string,
  joined: boolean
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  if (joined) {
    await supabase
      .from('world_members')
      .upsert({ world_id: worldId, user_id: userId });
  } else {
    await supabase
      .from('world_members')
      .delete()
      .eq('world_id', worldId)
      .eq('user_id', userId);
  }
}

export async function syncCreateIrRoom(
  userId: string,
  room: {
    title: string;
    category: IrCategory;
    roomType: IrRoomType;
    description: string;
  }
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from('ir_rooms')
    .insert({
      title: room.title,
      category: room.category,
      room_type: room.roomType,
      description: room.description,
      host_id: userId,
      is_live: true,
    })
    .select('id')
    .single();

  return data?.id ?? null;
}

export async function syncToggleFollow(
  userId: string,
  targetUserId: string,
  following: boolean,
  actorName?: string,
  actorUsername?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || !targetUserId || targetUserId === userId) return;

  if (following) {
    await supabase
      .from('follows')
      .upsert({ follower_id: userId, following_id: targetUserId });

    await createNotificationRecord({
      recipientId: targetUserId,
      actorId: userId,
      type: 'follow',
      title: `${actorName || 'Someone'} followed you`,
      body: `@${actorUsername || 'member'} is now following your updates on BLIP.`,
      targetSection: 'profile',
    });
  } else {
    await supabase
      .from('follows')
      .delete()
      .eq('follower_id', userId)
      .eq('following_id', targetUserId);
  }
}

export async function syncStartConversation(
  userId: string,
  targetUsername: string,
  targetParticipantId?: string
): Promise<{
  id: string;
  participantId: string;
  participantName: string;
  participantUsername: string;
  participantAvatarUrl: string | null;
} | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const cleanHandle = targetUsername.replace(/^@/, '').trim();
  const profileQuery = targetParticipantId
    ? supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .eq('id', targetParticipantId)
        .maybeSingle()
    : supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .ilike('username', cleanHandle)
        .maybeSingle();

  const { data: targetProfile } = await profileQuery;
  if (!targetProfile) return null;

  // Check if a conversation already exists between userId and targetProfile.id
  const { data: myConvs } = await supabase
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', userId);

  const myConvIds = (myConvs ?? []).map((r) => r.conversation_id as string);
  if (myConvIds.length > 0) {
    const { data: allParticipants } = await supabase
      .from('conversation_participants')
      .select('conversation_id, user_id')
      .in('conversation_id', myConvIds);

    const grouped = new Map<string, string[]>();
    for (const row of allParticipants ?? []) {
      const cid = row.conversation_id as string;
      const list = grouped.get(cid) ?? [];
      list.push(row.user_id as string);
      grouped.set(cid, list);
    }

    for (const [cid, members] of grouped.entries()) {
      if (targetProfile.id === userId && members.length === 1 && members[0] === userId) {
        return {
          id: cid,
          participantId: targetProfile.id as string,
          participantName: (targetProfile.display_name as string) || 'Saved Notes',
          participantUsername: (targetProfile.username as string) || cleanHandle,
          participantAvatarUrl: (targetProfile.avatar_url as string | null) || null,
        };
      }
      if (
        targetProfile.id !== userId &&
        members.includes(userId) &&
        members.includes(targetProfile.id as string)
      ) {
        return {
          id: cid,
          participantId: targetProfile.id as string,
          participantName: (targetProfile.display_name as string) || cleanHandle,
          participantUsername: (targetProfile.username as string) || cleanHandle,
          participantAvatarUrl: (targetProfile.avatar_url as string | null) || null,
        };
      }
    }
  }

  const { data: newConv } = await supabase
    .from('conversations')
    .insert({ updated_at: new Date().toISOString() })
    .select('id')
    .single();

  if (!newConv?.id) return null;

  const participantRows =
    targetProfile.id === userId
      ? [{ conversation_id: newConv.id, user_id: userId }]
      : [
          { conversation_id: newConv.id, user_id: userId },
          { conversation_id: newConv.id, user_id: targetProfile.id },
        ];

  await supabase.from('conversation_participants').insert(participantRows);

  return {
    id: newConv.id as string,
    participantId: targetProfile.id as string,
    participantName: (targetProfile.display_name as string) || cleanHandle,
    participantUsername: (targetProfile.username as string) || cleanHandle,
    participantAvatarUrl: (targetProfile.avatar_url as string | null) || null,
  };
}

export async function syncSendMessage(
  userId: string,
  conversationId: string,
  text: string,
  attachmentUrl: string | null,
  attachmentType: 'image' | 'video' | null,
  recipientId?: string,
  senderName?: string
): Promise<{ id: string; attachmentUrl: string | null } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  let finalAttachmentUrl = attachmentUrl;
  if (attachmentUrl && attachmentUrl.startsWith('data:')) {
    const ext = attachmentType === 'video' ? 'mp4' : 'png';
    const uploaded = await uploadMediaAsset(
      attachmentUrl,
      'message-media',
      userId,
      ext
    );
    finalAttachmentUrl = uploaded.url;
  }

  const { data } = await supabase
    .from('direct_messages')
    .insert({
      conversation_id: conversationId,
      sender_id: userId,
      text,
      attachment_url: finalAttachmentUrl,
      attachment_type: attachmentType,
    })
    .select('id')
    .single();

  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId);

  if (recipientId && recipientId !== userId) {
    await createNotificationRecord({
      recipientId,
      actorId: userId,
      type: 'message',
      title: `New message from ${senderName || 'BLIP Member'}`,
      body: text ? text.slice(0, 120) : 'Sent a media attachment',
      targetSection: 'messages',
    });
  }

  return data?.id
    ? { id: data.id as string, attachmentUrl: finalAttachmentUrl }
    : null;
}

export async function syncMarkNotificationRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId)
    .eq('recipient_id', userId);
}

export async function syncMarkAllNotificationsRead(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('recipient_id', userId)
    .eq('read', false);
}

export async function syncClearNotifications(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from('notifications').delete().eq('recipient_id', userId);
}

export async function syncProfileUpdate(
  userId: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const payload: Record<string, unknown> = {};
  if (updates.displayName !== undefined)
    payload.display_name = updates.displayName;
  if (updates.username !== undefined) payload.username = updates.username;
  if (updates.bio !== undefined) payload.bio = updates.bio;
  if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
  if (updates.bannerUrl !== undefined) payload.banner_url = updates.bannerUrl;
  if (updates.links !== undefined) payload.links = updates.links;

  if (Object.keys(payload).length > 0) {
    await supabase.from('profiles').update(payload).eq('id', userId);
  }
}

export async function syncSettingsUpdate(
  userId: string,
  updates: Partial<BlipSettings>
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const payload: Record<string, unknown> = { user_id: userId };
  if (updates.theme !== undefined) payload.theme = updates.theme;
  if (updates.feedStyle !== undefined) payload.feed_style = updates.feedStyle;
  if (updates.reducedMotion !== undefined)
    payload.reduced_motion = updates.reducedMotion;
  if (updates.compactFeed !== undefined)
    payload.compact_feed = updates.compactFeed;
  if (updates.accountPrivate !== undefined)
    payload.account_private = updates.accountPrivate;
  if (updates.allowMessagesFrom !== undefined)
    payload.allow_messages_from = updates.allowMessagesFrom;
  if (updates.showActivityStatus !== undefined)
    payload.show_activity_status = updates.showActivityStatus;
  if (updates.twoFactorEnabled !== undefined)
    payload.two_factor_enabled = updates.twoFactorEnabled;
  if (updates.notifyLikes !== undefined)
    payload.notify_likes = updates.notifyLikes;
  if (updates.notifyComments !== undefined)
    payload.notify_comments = updates.notifyComments;
  if (updates.notifyFollowers !== undefined)
    payload.notify_followers = updates.notifyFollowers;
  if (updates.notifyMentions !== undefined)
    payload.notify_mentions = updates.notifyMentions;
  if (updates.notifyMessages !== undefined)
    payload.notify_messages = updates.notifyMessages;
  if (updates.notifyWorlds !== undefined)
    payload.notify_worlds = updates.notifyWorlds;

  await supabase.from('user_settings').upsert(payload);
}
