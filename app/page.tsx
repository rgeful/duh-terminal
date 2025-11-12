"use client";

import { useEffect, useRef } from "react";
import Header from "@/components/header";
import { useChat } from "ai/react"; // requires ai@^3

export default function Page() {
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    setInput,
    setMessages,
  } = useChat({
    api: "/api/ask",
    onError: (err) => console.error("useChat error:", err),
  });

  const viewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    viewRef.current?.scrollTo({
      top: viewRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "sys-" + Date.now(),
          role: "system",
          content: "DuhTerminal — simple answers only. Type /help.",
        },
      ]);
    }
  }, [messages, setMessages]);

  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      setMessages([
        { id: "sys-" + Date.now(), role: "system", content: "Cleared." },
      ]);
      setInput("");
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const trimmed = input.trim();
    if (trimmed === "/clear") {
      e.preventDefault();
      setMessages([
        { id: "sys-" + Date.now(), role: "system", content: "Cleared." },
      ]);
      setInput("");
      return;
    }
    if (trimmed === "/help") {
      e.preventDefault();
      setMessages((prev) => [
        ...prev,
        {
          id: "sys-" + Date.now(),
          role: "system",
          content:
            "Tips: Enter to send • /explain <q> for more detail • Ctrl+L to clear",
        },
      ]);
      setInput("");
      return;
    }
    handleSubmit(e);
  }

  return (
    <div
      className="min-h-screen text-neutral-100 flex flex-col relative font-mono"
      style={{
        backgroundImage: "url(/background.gif)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="absolute inset-0 bg-black/60 pointer-events-none z-0"></div>

      <div className="relative z-10">
        <Header />

        <div ref={viewRef} className="flex-1 overflow-auto p-4 text-sm">
          <div className="response">
            {messages.map((m, i) => (
              <div key={m.id ?? i} className="chat-line">
                <div className="flex" style={{ width: "100%", marginLeft: 0 }}>
                  <p className="message whitespace-pre-wrap text-green-300">
                    <span className="text-green-400 select-none">
                      {m.role === "user" ? "$" : m.role === "assistant" ? ">" : "#"}
                    </span>{" "}
                    {m.content}
                  </p>
                </div>
                {i < messages.length - 1 && (
                  <div className="horizontal-line border-b border-green-900/30 my-2" />
                )}
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          onKeyDown={onKeyDown}
          className="p-4 border-t border-green-900/40"
        >
          <div className="flex items-center gap-2">
            <span className="text-green-400 select-none">$</span>
            <input
              name="input-field"
              type="text"
              placeholder="Say anything"
              className="flex-1 bg-transparent outline-none text-green-300 placeholder-green-700"
              onChange={handleInputChange}
              value={input}
              autoFocus
            />
            <button
              type="submit"
              className="px-3 py-1 border border-green-900/50 text-green-300 hover:bg-green-900/10 transition"
              disabled={isLoading}
              title={isLoading ? "Thinking…" : "Send"}
            >
              {isLoading ? "…" : "›"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}