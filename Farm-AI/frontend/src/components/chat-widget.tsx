"use client";

import { FormEvent, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";

import { Button } from "@/src/components/ui/button";
import { useFarmContext } from "@/src/components/farm-provider";
import { Textarea } from "@/src/components/ui/textarea";
import { api } from "@/src/lib/api";

type Message = { role: "user" | "assistant"; text: string };

export function ChatWidget() {
  const pathname = usePathname();
  const { activeFarmId, activeFarm } = useFarmContext();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Ask me about this page, weather, irrigation, pests, or crop records." },
  ]);
  const [contextHint, setContextHint] = useState("");
  const [mode, setMode] = useState<"mock" | "llm-disabled" | "gemini">("mock");
  const sessionId = useMemo(() => crypto.randomUUID(), []);

  const onSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    const userMsg = text.trim();
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setText("");
    setLoading(true);
    try {
      const response = await api.chat({
        session_id: sessionId,
        message: userMsg,
        page: pathname,
        farm_id: activeFarmId ?? undefined,
        farm_scope: "auto",
        page_context: { route: pathname, captured_at: new Date().toISOString() },
      });
      setMode(response.mode);
      setMessages((prev) => [...prev, { role: "assistant", text: response.reply }]);
      if (response.context_used) {
        setContextHint(
          `Farm: ${activeFarm?.name ?? "Global"} | Context: ${response.context_used.crop_records_count ?? 0} records, weather context ${
            response.context_used.has_weather_context ? "available" : "not available"
          }`,
        );
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "Could not reach assistant service." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="fixed bottom-5 right-5 z-50 rounded-full bg-emerald-700 p-4 text-white shadow-lg hover:bg-emerald-600"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle assistant"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
      {open ? (
        <section className="fixed bottom-20 right-5 z-50 w-[360px] rounded-[24px] border border-white/50 bg-[rgba(255,255,255,0.92)] p-3 shadow-xl backdrop-blur-md">
          <h3 className="text-sm font-semibold text-[#1b4332]">Gideon Assistant</h3>
          <p className="text-xs text-[#1b4332]/80">Page-aware agronomy guidance across the command center.</p>
          <p className="text-[11px] text-[#ff9f1c]">Mode: {mode}</p>
          {contextHint ? <p className="mt-1 text-[11px] text-emerald-700">{contextHint}</p> : null}
          <div aria-live="polite" className="mt-2 max-h-56 space-y-2 overflow-y-auto rounded-md border border-amber-200 p-2">
            {messages.map((msg, idx) => (
              <p
                key={`${idx}-${msg.role}`}
                className={`rounded px-2 py-1 text-xs ${msg.role === "user" ? "bg-emerald-700 text-white" : "bg-amber-100 text-amber-900"}`}
              >
                {msg.text}
              </p>
            ))}
            {loading ? <p className="text-xs text-amber-700">Thinking...</p> : null}
          </div>
          <form className="mt-2 space-y-2" onSubmit={onSend}>
            <label htmlFor="assistant-input" className="text-xs font-medium text-amber-900">
              Ask a question
            </label>
            <Textarea
              id="assistant-input"
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Example: explain this page data"
              aria-describedby="assistant-help"
            />
            <p id="assistant-help" className="text-[11px] text-amber-700/80">
              Press Enter on Send. Shift+Enter for a new line.
            </p>
            <Button type="submit" disabled={loading}>
              Send
            </Button>
          </form>
        </section>
      ) : null}
    </>
  );
}
