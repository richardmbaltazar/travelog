"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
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
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";

const mockComments = [
  {
    id: 1,
    author: {
      name: "Sarah Johnson",
      avatar: "/google-logo.png",
      verified: true,
    },
    content:
      "This destination looks absolutely amazing! I visited here last summer and the experience was unforgettable.",
    timestamp: "2 hours ago",
    likes: 24,
    replies: 3,
    liked: false,
    pinned: true,
  },
  {
    id: 2,
    author: {
      name: "Mike Chen",
      avatar: "/google-logo.png",
      verified: false,
    },
    content:
      "Thanks for sharing this! I've been looking for authentic travel experiences.",
    timestamp: "4 hours ago",
    likes: 12,
    replies: 1,
    liked: true,
    pinned: false,
  },
  {
    id: 3,
    author: {
      name: "Emily Davis",
      avatar: "/google-logo.png",
      verified: true,
    },
    content: "Can’t wait to go here next year!",
    timestamp: "5 hours ago",
    likes: 7,
    replies: 0,
    liked: false,
    pinned: false,
  },
  {
    id: 4,
    author: {
      name: "David Smith",
      avatar: "/google-logo.png",
      verified: false,
    },
    content: "Looks crowded though, anyone been during off season?",
    timestamp: "6 hours ago",
    likes: 10,
    replies: 2,
    liked: false,
    pinned: false,
  },
  {
    id: 5,
    author: {
      name: "Linda Perez",
      avatar: "/google-logo.png",
      verified: false,
    },
    content: "Great memories here with family!",
    timestamp: "8 hours ago",
    likes: 15,
    replies: 4,
    liked: true,
    pinned: false,
  },
];

export default function AllCommentsPage() {
  const router = useRouter();
  const { destination } = useParams();
  const [comments, setComments] = useState(mockComments.slice(0, 3));
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [showAddComment, setShowAddComment] = useState(false);
  const [newComment, setNewComment] = useState("");

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById("global-loading");
    if (el) el.remove();
  }, []);

  const handleAddComment = () => {
    if (!newComment.trim()) return;

    const newId = comments.length + 1;
    const comment = {
      id: newId,
      author: {
        name: "You",
        avatar: "/google-logo.png",
        verified: false,
      },
      content: newComment.trim(),
      timestamp: "Just now",
      likes: 0,
      replies: 0,
      liked: false,
      pinned: false,
    };

    setComments([comment, ...comments]);
    setNewComment("");
    setShowAddComment(false);
  };

  const handleLike = (commentId) => {
    setComments((prev) =>
      prev.map((comment) =>
        comment.id === commentId
          ? {
              ...comment,
              liked: !comment.liked,
              likes: comment.liked ? comment.likes - 1 : comment.likes + 1,
            }
          : comment,
      ),
    );
  };

  const handleDelete = (commentId) => {
    setComments((prev) => prev.filter((comment) => comment.id !== commentId));
  };

  const handleLoadMore = () => {
    const loaded = comments.length;
    const more = mockComments.slice(loaded, loaded + 2);
    setComments((prev) => [...prev, ...more]);
  };

  const filteredComments = comments.filter((comment) => {
    const matchesSearch =
      comment.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.author.name.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterType === "liked") return matchesSearch && comment.liked;
    return matchesSearch;
  });

  const sortedComments = [...filteredComments].sort((a, b) => {
    if (filterType === "recent") return b.id - a.id;
    if (filterType === "popular") return b.likes - a.likes;
    return 0;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/dashboard/${destination}`)}
                className="p-2 hover:bg-gray-100 rounded-xl"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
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
              { key: "all", label: "All", icon: MessageCircle },
              { key: "recent", label: "Recent", icon: Clock },
              { key: "popular", label: "Popular", icon: TrendingUp },
              { key: "liked", label: "Liked", icon: Heart },
            ].map((filter) => {
              const Icon = filter.icon;
              return (
                <button
                  key={filter.key}
                  onClick={() => setFilterType(filter.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                    filterType === filter.key
                      ? "bg-blue-500 text-white"
                      : "bg-white text-gray-600 border border-gray-200"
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
        {sortedComments.map((comment) => (
          <div
            key={comment.id}
            className={`bg-white rounded-2xl shadow-sm border p-4 ${
              comment.pinned ? "border-blue-300 bg-blue-50" : "border-gray-200"
            }`}
          >
            <div className="flex items-start gap-3">
              <Image
                src={comment.author.avatar}
                alt={comment.author.name}
                width={40}
                height={40}
                className="rounded-full object-cover"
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
                <p className="text-gray-700 text-sm mb-4">{comment.content}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => handleLike(comment.id)}
                      className={`flex items-center gap-1 text-sm ${
                        comment.liked ? "text-red-600" : "text-gray-500"
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${comment.liked ? "fill-red-500" : ""}`}
                      />
                      {comment.likes}
                    </button>
                    <button className="flex items-center gap-1 text-sm text-gray-500">
                      <MessageCircle className="w-4 h-4" />
                      {comment.replies}
                    </button>
                  </div>
                  <div className="flex items-center gap-4 text-gray-400">
                    <button className="hover:text-gray-600">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button className="hover:text-gray-600">
                      <Flag className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {comments.length < mockComments.length && (
          <div className="max-w-2xl mx-auto px-4 pb-8">
            <button
              onClick={handleLoadMore}
              className="w-full py-3 bg-white border border-gray-200 rounded-xl text-gray-600 font-medium hover:bg-gray-50 transition-colors"
            >
              Load More Comments
            </button>
          </div>
        )}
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
                <Image
                  src="/google-logo.png"
                  alt="Your avatar"
                  width={40}
                  height={40}
                  className="rounded-full object-cover"
                />
                <div>
                  <p className="font-semibold text-gray-900">You</p>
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
                      ? "bg-blue-500 hover:bg-blue-600 text-white shadow-lg hover:shadow-xl"
                      : "bg-gray-100 text-gray-400 cursor-not-allowed"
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
