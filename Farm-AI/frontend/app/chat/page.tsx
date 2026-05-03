"use client";

import { FormEvent, useMemo, useState } from "react";

import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { useFarmContext } from "@/src/components/farm-provider";
import { Textarea } from "@/src/components/ui/textarea";
import { api } from "@/src/lib/api";

type Message = { role: "user" | "assistant"; text: string };

export default function ChatPage() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const sessionId = useMemo(() => crypto.randomUUID(), []);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "I am Farmageddon Assistant. Ask about irrigation, weather, or pest risk." },
  ]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState("mock");
  const [loading, setLoading] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    const nextUser: Message = { role: "user", text };
    setMessages((prev) => [...prev, nextUser]);
    setText("");
    setLoading(true);
    const response = await api.chat({
      session_id: sessionId,
      message: nextUser.text,
      page: "/chat",
      farm_id: activeFarmId ?? undefined,
      farm_scope: "auto",
      page_context: { source: "chat_page" },
    });
    setMode(response.mode);
    setMessages((prev) => [...prev, { role: "assistant", text: response.reply }]);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-amber-950">Farm Assistant Chatbot</h1>
      <p className="text-xs text-amber-900/70">Active farm: {activeFarm ? activeFarm.name : "Not selected"}</p>
      <Card>
        <CardTitle>Ask for Actionable Guidance</CardTitle>
        <CardDescription>
          Current mode: <span className="font-semibold">{mode}</span>. The assistant can explain weather trends, crop
          data, irrigation decisions, and pest risk actions.
        </CardDescription>
      </Card>
      <Card className="space-y-3">
        <div className="max-h-[360px] space-y-2 overflow-y-auto rounded-md border border-amber-200 p-3">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.role}-${idx}`}
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                msg.role === "user" ? "ml-auto bg-emerald-700 text-white" : "bg-amber-100 text-amber-900"
              }`}
            >
              {msg.text}
            </div>
          ))}
          {loading ? <p className="text-sm text-amber-800">Assistant is thinking...</p> : null}
        </div>
        <form className="space-y-2" onSubmit={send}>
          <label htmlFor="chat-input" className="text-sm font-medium text-amber-900">
            Message
          </label>
          <Textarea
            id="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Ask anything..."
            aria-describedby="chat-help"
          />
          <p id="chat-help" className="text-xs text-amber-800/80">
            Tip: ask about a page or current data, e.g. “summarize my crop records”.
          </p>
          <Button type="submit" disabled={loading}>
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
