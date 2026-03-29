"use client";

import { useState, useEffect, useMemo } from "react";
import type { KeyboardEvent } from "react";
import { useSocket } from "@/hooks/useSocket";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import type { Message } from "@/types";
type ChatMsg = {
  id: string;
  text: string;
  user: { username: string; avatar?: string };
  isVip?: boolean;
};
import { Heart, Users } from "lucide-react";
import { useUserStore } from "@/stores/userStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ChatBoxProps {
  streamId: string;
  followers?: number;
  likes?: number;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onHeart?: () => void;
  onlySubscribers?: boolean;
  heightVariant?: "full" | "split";
  bordered?: boolean;
  isStreamerMe?: boolean;
}

export default function ChatBox({
  streamId,
  followers,
  likes,
  isFollowing,
  onToggleFollow,
  onHeart,
  onlySubscribers = false,
  heightVariant = "full",
  bordered = true,
  isStreamerMe = false,
}: ChatBoxProps) {
  const { socket, typingUsers, startTyping, stopTyping } = useSocket();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [hearts, setHearts] = useState<number[]>([]);
  const [tab, setTab] = useState<"chat" | "users">("chat");
  const me = useUserStore((s) => s.user);
  type UserItem = {
    id: string;
    username: string;
    role: "vip" | "viewer" | "mod" | "streamer";
    avatar?: string;
  };
  const users = useMemo<UserItem[]>(() => {
    const map = new Map<string, UserItem>();
    for (const m of messages) {
      const uname = m.user.username;
      if (!map.has(uname)) {
        map.set(uname, {
          id: uname,
          username: uname,
          role: m.isVip ? "vip" : "viewer",
          avatar: m.user.avatar,
        });
      }
    }
    return Array.from(map.values());
  }, [messages]);
  const [roleFilter, setRoleFilter] = useState<
    "all" | "streamer" | "mod" | "vip" | "viewer"
  >("all");
  const [userQuery, setUserQuery] = useState("");
  const filteredUsers = useMemo(() => {
    const base =
      roleFilter === "all"
        ? users
        : users.filter(
            (u) => u.role === (roleFilter === "vip" ? "vip" : "viewer")
          );
    const q = userQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((u) => u.username.toLowerCase().includes(q));
  }, [roleFilter, users, userQuery]);
  const [heartsCount, setHeartsCount] = useState<Record<string, number>>({});
  const topFans = useMemo(
    () =>
      Object.entries(heartsCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [heartsCount]
  );
  const roleOf = (username: string) =>
    users.find((u) => u.username === username)?.role;
  const [pinned, setPinned] = useState<ChatMsg | null>(null);
  const [slowMode, setSlowMode] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const groupedEmotes = useMemo(
    () => ({
      Smileys: [
        "😀",
        "😁",
        "😂",
        "🤣",
        "😊",
        "😍",
        "😘",
        "😎",
        "🤩",
        "🥳",
        "😇",
        "😉",
      ],
      Symbols: ["👍", "👏", "🙏", "🔥", "💯", "✨"],
      Hearts: ["❤️", "💙", "💜", "💚", "💛", "🧡"],
    }),
    []
  );
  const [emoteQuery, setEmoteQuery] = useState("");
  const [recentEmotes, setRecentEmotes] = useState<string[]>([]);
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["Có", "Không"]);
  const [pollActive, setPollActive] = useState(false);
  const [pollVotes, setPollVotes] = useState<Record<string, number>>({});
  const [pollDuration, setPollDuration] = useState(30);
  const [pollEndsAt, setPollEndsAt] = useState<number | null>(null);
  const [pollRemaining, setPollRemaining] = useState(0);
  const mentionOptions = useMemo(() => {
    const atIdx = input.lastIndexOf("@");
    if (atIdx >= 0) {
      const q = input.slice(atIdx + 1).trim();
      if (q.length > 0) {
        return users
          .map((u) => u.username)
          .filter((n) => n.toLowerCase().startsWith(q.toLowerCase()))
          .slice(0, 5);
      }
    }
    return [] as string[];
  }, [input, users]);
  const mentionOpen = mentionOptions.length > 0;
  const [compact, setCompact] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [attachment, setAttachment] = useState<{ name: string } | null>(null);

  const listHeightClass = "h-full";
  const containerClass = `w-full md:w-80 ${bordered ? "border-l" : ""} ${
    heightVariant === "split" ? "flex-1 min-h-0" : "h-full"
  } flex flex-col`;
  const displayMessages = useMemo(() => {
    if (!onlySubscribers) return messages;
    return messages.filter((m) => !!m.isVip);
  }, [messages, onlySubscribers]);

  useEffect(() => {
    socket.emit("join", streamId);
    const onChat = (data: {
      id: string;
      text: string;
      user: { username: string; avatar?: string };
      isVip?: boolean;
    }) => {
      const m: ChatMsg = {
        id: data.id,
        text: data.text,
        user: { username: data.user.username, avatar: data.user.avatar },
        isVip: data.isVip,
      };
      setMessages((prev) =>
        prev.some((x) => x.id === m.id) ? prev : [...prev, m]
      );
    };
    socket.on("chat_message", onChat);
    return () => {
      socket.emit("leave", streamId);
      socket.off("chat_message", onChat);
    };
  }, [streamId, socket]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api") +
            `/chats/stream/${encodeURIComponent(streamId)}`,
          {
            headers: {
              Authorization:
                typeof document !== "undefined"
                  ? `Bearer ${
                      document.cookie.match(/(?:^|; )token=([^;]+)/)?.[1] || ""
                    }`
                  : "",
            },
          }
        );
        const json = await res.json();
        const list = json?.data?.messages || json?.data || json;
        if (Array.isArray(list)) {
          setMessages((prev) => {
            const existing = new Set(prev.map((m) => m.id));
            const next = list
              .map((item) => {
                const x = item as {
                  _id?: string;
                  id?: string | number;
                  message?: string;
                  text?: string;
                  user?: { username?: string; avatar?: string };
                  isVip?: boolean;
                };
                const xid = String(x._id || x.id || "");
                if (!xid) return null as unknown as ChatMsg;
                return {
                  id: xid,
                  text: String(x.message ?? x.text ?? ""),
                  user: {
                    username: String(x.user?.username || "Ẩn danh"),
                    avatar: x.user?.avatar ? String(x.user.avatar) : undefined,
                  },
                  isVip: !!x.isVip,
                } as ChatMsg;
              })
              .filter((m: ChatMsg | null) => !!m && m.id !== "undefined")
              .filter((m: ChatMsg) => !existing.has(m.id));
            return [...prev, ...next];
          });
        }
      } catch {}
    })();
  }, [streamId]);

  const sendMessage = () => {
    if (cooldown > 0 || !input.trim()) return;
    if (input.trim()) {
      const text =
        input + (attachment ? ` [đính kèm: ${attachment.name}]` : "");
      (async () => {
        try {
          const res = await fetch(
            (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api") +
              `/chats/stream/${encodeURIComponent(streamId)}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization:
                  typeof document !== "undefined"
                    ? `Bearer ${
                        document.cookie.match(/(?:^|; )token=([^;]+)/)?.[1] ||
                        ""
                      }`
                    : "",
              },
              body: JSON.stringify({ message: text, type: "text" }),
            }
          );
          if (!res.ok) {
            let msg = "Gửi tin nhắn thất bại";
            try {
              const err = await res.json();
              msg = err?.message || msg;
            } catch {}
            if (res.status === 429) {
              toast.error(
                msg || "Bạn đang gửi quá nhanh (10s/lần cho user free)"
              );
            } else {
              toast.error(msg);
            }
            return;
          }
          await res.json();
        } catch {}
      })();
      setInput("");
      setReplyTo(null);
      setAttachment(null);
      stopTyping(streamId);
      if (slowMode) {
        setCooldown(5);
      }
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setInput(e.target.value);
    startTyping(streamId);
  };

  const dropHeart = () => {
    setHearts((h) => [...h, Date.now()]);
    setTimeout(() => {
      setHearts((h) => h.slice(1));
    }, 1200);
    const name = me?.username || "Bạn";
    setHeartsCount((prev) => ({ ...prev, [name]: (prev[name] ?? 0) + 1 }));
    onHeart?.();
  };

  useEffect(() => {
    if (!slowMode || cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [slowMode, cooldown]);

  useEffect(() => {
    if (!pollActive || !pollEndsAt) return;
    const tick = () => {
      const r = Math.max(0, Math.ceil((pollEndsAt - Date.now()) / 1000));
      setPollRemaining(r);
      if (r <= 0) setPollActive(false);
    };
    const id = setInterval(tick, 500);
    tick();
    return () => clearInterval(id);
  }, [pollActive, pollEndsAt]);

  return (
    <div className={containerClass}>
      <div className="px-3 pt-2 border-b">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">
            {onlySubscribers ? "Sub chat" : "Trò chuyện"}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted">
              <Users className="size-3" />
              {followers ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted">
              <Heart className="size-3" />
              {likes ?? 0}
            </span>
            {isStreamerMe ? null : (
              <>
                <button
                  type="button"
                  className="px-2 py-1 rounded border hover:bg-muted"
                  onClick={dropHeart}
                >
                  ❤️
                </button>
                <button
                  type="button"
                  className="px-2 py-1 rounded border hover:bg-muted"
                  onClick={onToggleFollow}
                >
                  {isFollowing ? "Bỏ theo dõi" : "Theo dõi"}
                </button>
              </>
            )}
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
              onClick={() => setPollOpen((p) => !p)}
            >
              {pollOpen ? "Đóng poll" : "Tạo poll"}
            </button>
          </div>
        </div>
        <div className="mt-2 flex gap-2 text-xs">
          <button
            type="button"
            className={`px-2 py-1 rounded ${
              tab === "chat" ? "bg-muted" : "hover:bg-muted"
            }`}
            onClick={() => setTab("chat")}
          >
            Chat
          </button>
          <button
            type="button"
            className={`px-2 py-1 rounded ${
              tab === "users" ? "bg-muted" : "hover:bg-muted"
            }`}
            onClick={() => setTab("users")}
          >
            Người xem
          </button>
          <button
            type="button"
            className={`ml-auto px-2 py-1 rounded border ${
              slowMode ? "bg-muted" : "hover:bg-muted"
            }`}
            onClick={() => setSlowMode((s) => !s)}
            aria-label="Slow mode"
          >
            Slow-mode {slowMode ? `(${cooldown}s)` : ""}
          </button>
          <button
            type="button"
            className={`px-2 py-1 rounded border ${
              compact ? "bg-muted" : "hover:bg-muted"
            }`}
            onClick={() => setCompact((v) => !v)}
          >
            Compact
          </button>
        </div>
        {pollOpen ? (
          <div className="mt-2 p-2 border rounded text-xs space-y-2">
            <input
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Câu hỏi"
              className="h-8 rounded-md border bg-background px-2 w-full"
            />
            <div className="space-y-1">
              {pollOptions.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={opt}
                    onChange={(e) =>
                      setPollOptions((arr) =>
                        arr.map((v, idx) => (idx === i ? e.target.value : v))
                      )
                    }
                    placeholder={`Tuỳ chọn #${i + 1}`}
                    className="h-8 rounded-md border bg-background px-2 w-full"
                  />
                  {pollOptions.length > 2 ? (
                    <button
                      type="button"
                      className="px-2 py-1 rounded border hover:bg-muted"
                      onClick={() =>
                        setPollOptions((arr) =>
                          arr.filter((_, idx) => idx !== i)
                        )
                      }
                    >
                      Xoá
                    </button>
                  ) : null}
                </div>
              ))}
              {pollOptions.length < 4 ? (
                <button
                  type="button"
                  className="px-2 py-1 rounded border hover:bg-muted"
                  onClick={() => setPollOptions((arr) => [...arr, "Tuỳ chọn"])}
                >
                  Thêm tuỳ chọn
                </button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={300}
                value={pollDuration}
                onChange={(e) => setPollDuration(Number(e.target.value))}
                className="h-8 w-20 rounded-md border bg-background px-2"
              />
              <button
                type="button"
                className="px-2 py-1 rounded border hover:bg-muted"
                onClick={() => {
                  setPollActive(true);
                  setPollVotes({});
                  setPollEndsAt(Date.now() + pollDuration * 1000);
                  setPollOpen(false);
                }}
              >
                Bắt đầu
              </button>
              <button
                type="button"
                className="px-2 py-1 rounded border hover:bg-muted"
                onClick={() => {
                  setPollActive(false);
                  setPollVotes({});
                }}
              >
                Kết thúc
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <div className="relative flex-1 min-h-0 flex flex-col">
        {tab === "chat" ? (
          <div
            className={`space-y-3 overflow-y-auto flex-1 ${listHeightClass} p-4`}
          >
            {pollActive ? (
              <div className="mb-2 p-2 rounded border bg-muted">
                <div className="text-xs font-medium">Poll</div>
                <div className="text-sm">
                  {pollQuestion || "Không có câu hỏi"}
                </div>
                <div className="text-xs text-muted-foreground">
                  Còn {pollRemaining}s
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2">
                  {pollOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className="px-2 py-1 rounded border hover:bg-muted flex items-center gap-2"
                      onClick={() =>
                        setPollVotes((v) => ({
                          ...v,
                          [opt]: (v[opt] ?? 0) + 1,
                        }))
                      }
                    >
                      <span className="flex-1 text-left">{opt}</span>
                      <span className="text-xs">{pollVotes[opt] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {pinned ? (
              <div className="mb-2 p-2 rounded border bg-muted">
                <div className="text-xs text-muted-foreground">Đã ghim</div>
                <div className="flex items-start gap-2">
                  <Avatar className="size-7">
                    {pinned.user.avatar ? (
                      <AvatarImage
                        src={pinned.user.avatar}
                        alt={pinned.user.username}
                      />
                    ) : null}
                    <AvatarFallback>
                      {pinned.user.username?.slice(0, 1)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-sm leading-relaxed">{pinned.text}</div>
                </div>
              </div>
            ) : null}
            {displayMessages.map((msg) => (
              <div key={msg.id} className="group flex items-start gap-2">
                <Avatar className={compact ? "size-6" : "size-7"}>
                  {msg.user.avatar ? (
                    <AvatarImage
                      src={msg.user.avatar}
                      alt={msg.user.username}
                    />
                  ) : null}
                  <AvatarFallback>
                    {msg.user.username?.slice(0, 1)?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {msg.user.username}
                    </span>
                    {roleOf(msg.user.username) ? (
                      <Badge
                        variant={
                          roleOf(msg.user.username) === "viewer"
                            ? "outline"
                            : "secondary"
                        }
                        className={
                          roleOf(msg.user.username) === "mod"
                            ? "bg-green-500 text-white border-transparent"
                            : roleOf(msg.user.username) === "vip"
                            ? "bg-purple-500 text-white border-transparent"
                            : undefined
                        }
                      >
                        {roleOf(msg.user.username) === "vip"
                          ? "SUB"
                          : (roleOf(msg.user.username) as string)}
                      </Badge>
                    ) : null}
                    <span className="ml-auto">
                      {new Date().toLocaleTimeString().slice(0, 5)}
                    </span>
                  </div>
                  <div
                    className={`text-sm ${
                      compact ? "leading-snug" : "leading-relaxed"
                    } ${
                      roleOf(msg.user.username) === "streamer" ||
                      roleOf(msg.user.username) === "mod"
                        ? "bg-muted p-2 rounded"
                        : roleOf(msg.user.username) === "vip"
                        ? "p-2 rounded border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/30"
                        : ""
                    }`}
                  >
                    {msg.text}
                  </div>
                  {roleOf(msg.user.username) === "streamer" ||
                  roleOf(msg.user.username) === "mod" ? (
                    <div className="opacity-0 group-hover:opacity-100 transition text-xs mt-1 flex gap-2">
                      <button
                        type="button"
                        className="px-2 py-1 rounded border hover:bg-muted"
                        onClick={() => setPinned(msg)}
                      >
                        Ghim
                      </button>
                      <div className="relative">
                        <button
                          type="button"
                          className="px-2 py-1 rounded border hover:bg-muted"
                          onClick={() => setPinned(msg)}
                        >
                          Reply
                        </button>
                      </div>
                      <ModActions msgId={msg.id} />
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`overflow-y-auto flex-1 ${listHeightClass} p-4 space-y-2`}
          >
            <div className="mb-2 flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                className={`px-2 py-1 rounded ${
                  roleFilter === "all" ? "bg-muted" : "hover:bg-muted"
                }`}
                onClick={() => setRoleFilter("all")}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded ${
                  roleFilter === "streamer" ? "bg-muted" : "hover:bg-muted"
                }`}
                onClick={() => setRoleFilter("streamer")}
              >
                Streamer
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded ${
                  roleFilter === "mod" ? "bg-muted" : "hover:bg-muted"
                }`}
                onClick={() => setRoleFilter("mod")}
              >
                Mod
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded ${
                  roleFilter === "vip" ? "bg-muted" : "hover:bg-muted"
                }`}
                onClick={() => setRoleFilter("vip")}
              >
                VIP
              </button>
              <button
                type="button"
                className={`px-2 py-1 rounded ${
                  roleFilter === "viewer" ? "bg-muted" : "hover:bg-muted"
                }`}
                onClick={() => setRoleFilter("viewer")}
              >
                Viewer
              </button>
            </div>
            <div className="mb-2">
              <input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Tìm người xem"
                className="h-8 rounded-md border bg-background px-2 w-full text-sm"
              />
            </div>
            <div className="overflow-y-auto space-y-2">
              {filteredUsers.map((u) => (
                <div key={u.id} className="flex items-center gap-2">
                  <Avatar className="size-6">
                    {u.avatar ? (
                      <AvatarImage src={u.avatar} alt={u.username} />
                    ) : null}
                    <AvatarFallback>
                      {u.username.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-sm">{u.username}</div>
                  {u.role ? (
                    <Badge
                      variant={u.role === "viewer" ? "outline" : "secondary"}
                      className={
                        u.role === "mod"
                          ? "bg-green-500 text-white border-transparent"
                          : u.role === "vip"
                          ? "bg-purple-500 text-white border-transparent"
                          : undefined
                      }
                    >
                      {u.role === "vip" ? "SUB" : u.role}
                    </Badge>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="px-4 pb-2 border-t">
          <div className="text-xs font-medium mb-1">Top fan</div>
          {topFans.length === 0 ? (
            <div className="text-xs text-muted-foreground">
              Chưa có ai thả tim
            </div>
          ) : (
            <ul className="space-y-1 text-sm">
              {topFans.map(([name, count], idx) => (
                <li key={name} className="flex items-center gap-2">
                  <span className="text-muted-foreground">#{idx + 1}</span>
                  <span className="font-medium">{name}</span>
                  <Badge variant="outline" className="ml-auto">
                    ❤️ {count}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pointer-events-none absolute bottom-12 left-0 right-0 h-24">
          {hearts.map((k) => (
            <div
              key={k}
              className="absolute left-1/2 -translate-x-1/2 animate-bounce text-xl"
            >
              ❤️
            </div>
          ))}
        </div>
      </div>
      <div className="p-3 space-y-2 border-t">
        <Textarea
          value={input}
          onChange={(e) => handleInputChange(e)}
          onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          rows={3}
          placeholder="Nhập tin nhắn (Enter để gửi, Shift+Enter xuống dòng)"
        />
        {replyTo ? (
          <div className="mt-1 text-xs flex items-center gap-2">
            <span className="px-2 py-1 rounded bg-muted">
              Đang trả lời {replyTo.user.username}
            </span>
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
              onClick={() => setReplyTo(null)}
            >
              Huỷ
            </button>
          </div>
        ) : null}
        {mentionOpen ? (
          <div className="mt-1 border rounded bg-popover shadow-sm p-2 text-sm">
            {mentionOptions.map((n) => (
              <button
                key={n}
                type="button"
                className="block w-full text-left px-2 py-1 rounded hover:bg-muted"
                onClick={() => setInput((t) => t.replace(/@[^\s]*$/, `@${n} `))}
              >
                @{n}
              </button>
            ))}
          </div>
        ) : null}
        <div className="relative flex items-center gap-2 text-sm">
          <button
            type="button"
            className="px-2 py-1 rounded border hover:bg-muted"
            onClick={() => setEmoteOpen((o) => !o)}
          >
            😀
          </button>
          {emoteOpen ? (
            <div className="absolute bottom-full mb-2 left-0 w-64 p-2 border rounded bg-popover shadow-sm">
              <input
                value={emoteQuery}
                onChange={(e) => setEmoteQuery(e.target.value)}
                placeholder="Tìm emote"
                className="h-8 rounded-md border bg-background px-2 w-full text-xs mb-2"
              />
              {recentEmotes.length ? (
                <div className="mb-2">
                  <div className="text-xs text-muted-foreground mb-1">
                    Gần đây
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {recentEmotes.map((e) => (
                      <button
                        key={e}
                        type="button"
                        className="h-8 rounded hover:bg-muted"
                        onClick={() => {
                          setInput((t) => t + " " + e);
                          setEmoteOpen(false);
                        }}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {Object.entries(groupedEmotes).map(([group, arr]) => (
                <div key={group} className="mb-2">
                  <div className="text-xs text-muted-foreground mb-1">
                    {group}
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {arr
                      .filter((e) => e.includes(emoteQuery))
                      .map((e) => (
                        <button
                          key={e}
                          type="button"
                          className="h-8 rounded hover:bg-muted"
                          onClick={() => {
                            setInput((t) => t + " " + e);
                            setRecentEmotes((prev) =>
                              [e, ...prev.filter((x) => x !== e)].slice(0, 10)
                            );
                            setEmoteOpen(false);
                          }}
                        >
                          {e}
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="px-2 py-1 rounded border hover:bg-muted"
            onClick={() => setAttachment({ name: "image.png" })}
          >
            Đính kèm
          </button>
          <Button
            type="button"
            className="ml-auto"
            onClick={sendMessage}
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Gửi (${cooldown}s)` : "Gửi"}
          </Button>
        </div>
        {typingUsers.length > 0 && (
          <p className="text-xs text-muted-foreground mt-1">
            {typingUsers.join(", ")} đang gõ...
          </p>
        )}
      </div>
    </div>
  );
}

function ModActions({ msgId }: { msgId?: string }) {
  const reasons = ["Spam", "Ngôn ngữ thô tục", "Quảng cáo", "Troll"];
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(reasons[0]);
  return (
    <div className="relative" data-msg-id={msgId || ""}>
      <button
        type="button"
        className="px-2 py-1 rounded border hover:bg-muted"
        onClick={() => setOpen((o) => !o)}
      >
        Mod
      </button>
      {open ? (
        <div className="absolute z-10 top-full mt-1 left-0 w-56 p-2 border rounded bg-popover shadow-sm text-xs space-y-2">
          <div className="flex items-center gap-2">
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-8 rounded-md border bg-background px-2 flex-1"
            >
              {reasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
            >
              Timeout 5m
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
            >
              Timeout 10m
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
            >
              Ban
            </button>
          </div>
          <div className="text-muted-foreground">Lý do: {reason}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
              onClick={() => setOpen(false)}
            >
              Đóng
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded border hover:bg-muted"
            >
              Xác nhận
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
