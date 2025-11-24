"use client";

import { useState, useEffect } from "react";
import type { KeyboardEvent } from "react";
import { useSocket } from "@/hooks/useSocket";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Message } from "@/types";

interface ChatBoxProps {
  streamId: string;
}

export default function ChatBox({ streamId }: ChatBoxProps) {
  const { socket, typingUsers, startTyping, stopTyping } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    socket.emit("join", streamId);
    socket.on("message", (msg: Message) =>
      setMessages((prev) => [...prev, msg])
    );

    return () => {
      socket.emit("leave", streamId);
      socket.off("message");
    };
  }, [streamId, socket]);

  const sendMessage = () => {
    if (input.trim()) {
      socket.emit("message", { streamId, text: input });
      setInput("");
      stopTyping(streamId);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    startTyping(streamId);
  };

  return (
    <div className="w-full md:w-80 border-l p-4">
      <div className="space-y-2 overflow-y-auto h-[calc(100vh-100px)]">
        {messages.map((msg) => (
          <div key={msg.id} className="flex items-center space-x-2">
            <Avatar>
              <img src={msg.user.avatar} alt={msg.user.username} />
            </Avatar>
            <span>
              {msg.user.username}: {msg.text}
            </span>
          </div>
        ))}
      </div>
      <Input
        value={input}
        onChange={handleInputChange}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) =>
          e.key === "Enter" && sendMessage()
        }
        placeholder="Gửi tin nhắn..."
      />
      {typingUsers.length > 0 && (
        <p className="text-sm">{typingUsers.join(", ")} đang gõ...</p>
      )}
    </div>
  );
}
