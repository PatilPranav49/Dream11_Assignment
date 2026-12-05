import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, CircleDot, LoaderCircle, Minus, Send, Sparkles, X } from "@/lib/lucide-react";
import { friendlyError, sendChatMessage, type ChatMessage } from "@/lib/matchApi";

const suggestions = [
  "What matches are available right now?",
  "Which team has the highest score?",
  "Show me the latest score for India",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Hey! I'm MatchMitra AI. Ask me about cricket matches, teams and player statistics." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  async function sendMessage(value = input) {
    const message = value.trim();
    if (!message || loading) return;
    const previous = messages;
    setMessages([...previous, { role: "user", text: message }]);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const history = previous.slice(-8);
      const response = await sendChatMessage({ message, conversationHistory: history });
      if (response.error) throw new Error(response.error);
      setMessages((current) => [...current, { role: "assistant", text: response.answer || "I couldn't find an answer to that question right now." }]);
    } catch (chatError) {
      setError(friendlyError(chatError, "I'm having trouble responding right now. Please try again in a moment."));
      setMessages((current) => current.slice(0, -1));
      setInput(message);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  return (
    <div className="chat-widget" data-testid="chat-widget">
      {open && (
        <section className="chat-panel" aria-label="MatchMitra AI chat" data-testid="chat-panel">
          <div className="chat-header">
            <div className="chat-avatar"><CircleDot size={21} /></div>
            <div className="chat-title"><strong>MatchMitra AI</strong><span><i /> Cricket assistant</span></div>
            <button className="chat-icon-button" onClick={() => setOpen(false)} aria-label="Minimize chat" data-testid="chat-minimize-button"><Minus size={17} /></button>
          </div>
          <div className="chat-messages" aria-live="polite" data-testid="chat-messages">
            {messages.map((item, index) => (
              <div className={`chat-row ${item.role}`} key={`${index}-${item.role}`}>
                <div className="chat-bubble">{item.role === "assistant" && <Bot size={13} />}<div className="chat-text">{item.text}</div></div>
              </div>
            ))}
            {loading && <div className="chat-row assistant"><div className="chat-bubble chat-typing"><span /><span /><span /></div></div>}
            <div ref={bottomRef} />
          </div>
          {messages.length === 1 && (
            <div className="chat-suggestions" data-testid="chat-suggestions">
              {suggestions.map((suggestion, index) => <button key={suggestion} onClick={() => void sendMessage(suggestion)} disabled={loading} data-testid={`chat-suggestion-${index + 1}`}>{suggestion}<Sparkles size={12} /></button>)}
            </div>
          )}
          {error && <div className="chat-error" role="alert" data-testid="chat-error">{error}</div>}
          <form className="chat-form" onSubmit={onSubmit} data-testid="chat-form">
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about cricket matches..." aria-label="Your cricket question" maxLength={1200} disabled={loading} data-testid="chat-input" />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send message" data-testid="chat-send-button">{loading ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />}</button>
          </form>
          <div className="chat-disclaimer" data-testid="chat-disclaimer">Your cricket companion, whenever you need it.</div>
        </section>
      )}
      <button className={`chat-launcher ${open ? "is-open" : ""}`} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close MatchMitra AI chat" : "Open MatchMitra AI chat"} data-testid="chat-launcher">{open ? <X size={21} /> : <><Sparkles size={17} /><span>Ask MatchMitra AI</span></>}</button>
    </div>
  );
}