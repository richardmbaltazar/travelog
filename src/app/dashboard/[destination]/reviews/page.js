'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Search,
  Filter,
  Heart,
  MessageCircle,
  Flag,
  Trash2,
  Edit3,
  Clock,
  TrendingUp,
  Star,
} from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { getIdToken } from '@/utils/getIdToken';

export default function AllCommentsPage() {
  const { destination } = useParams();
  const [comments, setComments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showAddComment, setShowAddComment] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [authUser] = useAuthState(auth);
  const currentUid = authUser?.uid || null;

  // fetch DB profile for correct display name/seed in composer
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch('/api/user', {
          headers: { Authorization: `${token}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (mounted) setProfile(data);
        }
      } catch {}
    })();
    return () => {
      mounted = false;
    };
  }, [currentUid]);

  // preserve tripId from the URL
  const searchParams = useSearchParams();
  const tripId = searchParams.get('tripId') || '';

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // --- minimal helpers for API sync (added) ---

  function normalizeCityParam(raw) {
    try {
      // handle "San%20Diego" or "San%2520Diego"
      return decodeURIComponent(decodeURIComponent(raw));
    } catch {
      return raw;
    }
  }

  const cityForApi = normalizeCityParam(destination);
  const apiUrl = `/api/comments/${encodeURIComponent(cityForApi)}`;

  const DEFAULT_STARS = 5;

  function getAuthHeader() {
    if (typeof window === 'undefined') return '';
    const raw =
      localStorage.getItem('idToken') ||
      localStorage.getItem('authToken') ||
      localStorage.getItem('token') ||
      '';
    return raw ? (raw.startsWith('Bearer ') ? raw : `Bearer ${raw}`) : '';
  }

  function timeAgo(isoLike) {
    const d = new Date(isoLike);
    const diff = Math.max(0, Date.now() - d.getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min${mins > 1 ? 's' : ''} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  // safe avatar renderer
  function Avatar({ name, src, seed, size = 40 }) {
    const base = (name && name.trim()) || seed || 'User';
    const letter = base.charAt(0).toUpperCase() || 'U';
    const palette = [
      '#F4511E',
      '#D81B60',
      '#8E24AA',
      '#3949AB',
      '#1E88E5',
      '#039BE5',
      '#00897B',
      '#43A047',
      '#7CB342',
      '#F9A825',
    ];
    const key = (seed || name || 'user').toLowerCase();
    const hash = Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0);
    const color = palette[hash % palette.length];
    return (
      <div
        className="rounded-full border border-gray-200 flex items-center justify-center text-white font-semibold select-none"
        style={{ width: size, height: size, backgroundColor: color }}
        aria-label={`${name}'s avatar`}
      >
        {letter}
      </div>
    );
  }

  // persist likes locally per user+city
  const likesStorageKey = `commentLikes:${cityForApi}:${currentUid || 'anon'}`;
  function loadLikedIds() {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = localStorage.getItem(likesStorageKey);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }
  function saveLikedIds(set_) {
    try {
      localStorage.setItem(likesStorageKey, JSON.stringify([...set_]));
    } catch {}
  }
  function applyLocalLikes(list) {
    const liked = loadLikedIds();
    return list.map((c) => {
      const isLiked = liked.has(c.id);
      const base = Number.isFinite(c.likes) ? c.likes : 0;
      return {
        ...c,
        liked: isLiked,
        likes: isLiked ? Math.max(1, base) : base,
      };
    });
  }

  // keep a numeric timestamp (ts) for sorting; include commenter info + uid
  function toUiComment(c) {
    const iso = c?.postTime || c?.editTime || new Date().toISOString();
    const authorName = c?.user?.name || c?.user?.emailLocal || 'Traveler';
    const avatar = c?.user?.profilePicture || '/google-logo.png';
    const commenterUid = c?.user?.uid || null;

    // Use the same seed as Burger/EditProfile for *my* comments: prefer email.
    const isMe = !!(
      currentUid &&
      commenterUid &&
      String(commenterUid) === String(currentUid)
    );
    const mySeedForColor =
      profile?.email || authUser?.email || currentUid || authorName;

    return {
      id: c?._id || c?.id ? String(c._id || c.id) : undefined,
      userUid: commenterUid,
      author: {
        name: authorName,
        avatar,
        // if it's mine, seed with my email so color matches burger/edit profile
        seed: isMe ? mySeedForColor : commenterUid || authorName,
        verified: false,
      },
      content: c?.content || '',
      timestamp: timeAgo(iso),
      ts: new Date(iso).getTime(),
      likes: 0,
      replies: 0,
      liked: false,
      pinned: false,
      stars: c?.stars ?? DEFAULT_STARS,
    };
  }

  // Load comments from API on mount (added; keeps mock as initial state)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok) return;
        const j = await res.json();
        if (!cancelled && Array.isArray(j?.comments)) {
          const mapped = j.comments.map(toUiComment);
          setComments(applyLocalLikes(mapped));
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [apiUrl, likesStorageKey, profile?.email]); // re-evaluate seeds when profile/email arrives

  // If profile email arrives later, update seeds for *my* existing comments (color snap)
  useEffect(() => {
    if (!currentUid) return;
    const email = profile?.email || authUser?.email;
    if (!email) return;
    setComments((prev) =>
      prev.map((c) =>
        String(c.userUid) === String(currentUid)
          ? { ...c, author: { ...c.author, seed: email } }
          : c
      )
    );
  }, [currentUid, profile?.email, authUser?.email]);

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    // Require auth (prevents verifyUser errors server-side)
    const auth = getAuthHeader();
    if (!auth) {
      alert('Please sign in first to post a comment.');
      return;
    }

    // Try API first (minimal change; same UI flow)
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authorization: auth,
        },
        body: JSON.stringify({
          content: newComment.trim(),
          stars: DEFAULT_STARS,
        }),
      });

      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        const created = j?.comment ? toUiComment(j.comment) : null;
        if (created) {
          // If the controller didn't return an _id for the pushed subdoc,
          // do a one-time refresh to get Mongo's generated _id.
          if (!created.id) {
            try {
              const r2 = await fetch(apiUrl, { cache: 'no-store' });
              if (r2.ok) {
                const j2 = await r2.json();
                if (Array.isArray(j2?.comments)) {
                  const mapped = j2.comments.map(toUiComment);
                  setComments(applyLocalLikes(mapped));
                }
              }
            } catch {}
          } else {
            setComments((prev) => applyLocalLikes([created, ...prev]));
          }
          setNewComment('');
          setShowAddComment(false);
          return;
        }
      }
      // If API fails or returns unexpected, keep quiet (no local add)
    } catch {
      // ignore
    }
  };

  const handleLike = (commentId) => {
    const likedIds = loadLikedIds();
    const wasLiked = likedIds.has(commentId);
    if (wasLiked) likedIds.delete(commentId);
    else likedIds.add(commentId);
    saveLikedIds(likedIds);

    setComments((prev) =>
      prev.map((comment) =>
        comment.id === commentId
          ? {
              ...comment,
              liked: !wasLiked,
              likes: Math.max(
                0,
                (Number.isFinite(comment.likes) ? comment.likes : 0) +
                  (wasLiked ? -1 : 1)
              ),
            }
          : comment
      )
    );
  };

  const handleDelete = async (commentId) => {
    // Require auth
    const auth = getAuthHeader();
    if (!auth) {
      alert('Please sign in first to delete your comment.');
      return;
    }

    // Call API, but keep existing UI if it fails (minimal behavior change)
    try {
      const res = await fetch(apiUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          authorization: auth,
        },
        body: JSON.stringify({ commentId: String(commentId) }),
      });
      // On success, refresh from server so we stay in sync
      if (res.ok) {
        try {
          const r2 = await fetch(apiUrl, { cache: 'no-store' });
          if (r2.ok) {
            const j2 = await r2.json();
            if (Array.isArray(j2?.comments)) {
              const mapped = j2.comments.map(toUiComment);
              setComments(applyLocalLikes(mapped));
              return;
            }
          }
        } catch {}
      }
    } catch {
      // ignore errors to preserve current UX
    }
    setComments((prev) => prev.filter((comment) => comment.id !== commentId));
  };

  // Minimal edit support using prompt; keeps existing button and layout
  const handleEdit = async (
    commentId,
    currentContent,
    currentStars = DEFAULT_STARS
  ) => {
    const next = prompt('Edit your comment:', currentContent);
    if (next == null || next.trim() === '' || next === currentContent) return;

    // Require auth
    const auth = getAuthHeader();
    if (!auth) {
      alert('Please sign in first to edit your comment.');
      return;
    }

    try {
      const res = await fetch(apiUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          authorization: auth,
        },
        body: JSON.stringify({
          commentId: String(commentId),
          content: next.trim(),
          stars: currentStars,
        }),
      });

      if (res.ok) {
        // Refresh once to pick up server-updated timestamps/content
        try {
          const r2 = await fetch(apiUrl, { cache: 'no-store' });
          if (r2.ok) {
            const j2 = await r2.json();
            if (Array.isArray(j2?.comments)) {
              const mapped = j2.comments.map(toUiComment);
              setComments(applyLocalLikes(mapped));
              return;
            }
          }
        } catch {}
      }
    } catch {
      // ignore and fall back to local update
    }

    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, content: next.trim() } : c))
    );
  };

  const filteredComments = comments.filter((comment) => {
    const matchesSearch =
      comment.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.author.name.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterType === 'liked') return matchesSearch && comment.liked;
    return matchesSearch;
  });

  // >>> sort "recent" by newest first using numeric ts
  const sortedComments = [...filteredComments].sort((a, b) => {
    if (filterType === 'recent') return (b.ts || 0) - (a.ts || 0);
    if (filterType === 'popular') return b.likes - a.likes;
    return 0;
  });

  // current user’s letter avatar (for the “Add Comment” modal)
  const myName =
    profile?.name ||
    authUser?.displayName ||
    (authUser?.email ? authUser.email.split('@')[0] : 'You');
  const mySeed = profile?.email || authUser?.email || authUser?.uid || myName;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Link
                href={`/dashboard/${destination}?tripId=${encodeURIComponent(tripId)}`}
                className="p-2 hover:bg-gray-100 rounded-xl"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  All Comments
                </h1>
                <p className="text-sm text-gray-500">
                  {comments.length} total comments
                </p>
              </div>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-xl">
              <Filter className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search comments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border-none rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              { key: 'all', label: 'All', icon: MessageCircle },
              { key: 'recent', label: 'Recent', icon: Clock },
              { key: 'popular', label: 'Popular', icon: TrendingUp },
              { key: 'liked', label: 'Liked', icon: Heart },
            ].map((filter) => {
              const Icon = filter.icon;
              return (
                <button
                  key={filter.key}
                  onClick={() => setFilterType(filter.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                    filterType === filter.key
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {sortedComments.map((comment) => {
          const isOwner = !!(
            currentUid &&
            comment.userUid &&
            String(comment.userUid) === String(currentUid)
          );
          return (
            <div
              key={comment.id}
              className={`bg-white rounded-2xl shadow-sm border p-4 ${
                comment.pinned
                  ? 'border-blue-300 bg-blue-50'
                  : 'border-gray-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <Avatar
                  name={comment.author.name}
                  src={comment.author.avatar}
                  seed={comment.author.seed}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-gray-900 text-sm">
                      {comment.author.name}
                    </h4>
                    {comment.author.verified && (
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                        <Star className="w-2.5 h-2.5 text-white fill-white" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    {comment.timestamp}
                  </p>
                  <p className="text-gray-700 text-sm mb-4">
                    {comment.content}
                  </p>

                  {/* (Replies removed) */}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleLike(comment.id)}
                        className={`flex items-center gap-1 text-sm ${
                          comment.liked ? 'text-red-600' : 'text-gray-500'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${comment.liked ? 'fill-red-500' : ''}`}
                        />
                        {comment.likes}
                      </button>
                      <button className="flex items-center gap-1 text-sm text-gray-500">
                        <MessageCircle className="w-4 h-4" />
                        {comment.replies}
                      </button>
                    </div>
                    <div className="flex items-center gap-4 text-gray-400">
                      {isOwner && (
                        <button
                          onClick={() =>
                            handleEdit(
                              comment.id,
                              comment.content,
                              comment.stars
                            )
                          }
                          className="hover:text-gray-600"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      <button className="hover:text-gray-600">
                        <Flag className="w-4 h-4" />
                      </button>
                      {isOwner && (
                        <button
                          onClick={() => handleDelete(comment.id)}
                          className="hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Comment Floating Button */}
      <button
        onClick={() => setShowAddComment(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110 flex items-center justify-center z-20"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* Add Comment Modal */}
      {showAddComment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-lg max-h-[90vh] overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900">Add Comment</h3>
              <button
                onClick={() => setShowAddComment(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
              >
                <span className="text-2xl text-gray-400">×</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {/* User Info */}
              <div className="flex items-center gap-3 mb-4">
                <Avatar name={myName} seed={mySeed} />
                <div>
                  <p className="font-semibold text-gray-900">
                    {myName || 'You'}
                  </p>
                  <p className="text-sm text-gray-500">Commenting publicly</p>
                </div>
              </div>

              {/* Comment Input */}
              <div className="mb-6">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share your thoughts..."
                  className="w-full h-32 p-4 border border-gray-200 rounded-2xl resize-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 text-gray-700 placeholder-gray-400"
                  maxLength={500}
                  autoFocus
                />
                <div className="flex justify-between items-center mt-2">
                  <p className="text-sm text-gray-400">
                    {newComment.length}/500 characters
                  </p>
                  <div className="flex items-center gap-2">
                    <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                      <span className="text-xl">😊</span>
                    </button>
                    <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                      <span className="text-xl">📷</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowAddComment(false)}
                  className="flex-1 py-3 px-4 border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                  className={`flex-1 py-3 px-4 font-medium rounded-xl transition-all duration-200 ${
                    newComment.trim()
                      ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg hover:shadow-xl'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Post Comment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
