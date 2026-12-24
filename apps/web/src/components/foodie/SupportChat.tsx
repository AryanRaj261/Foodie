"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import type {
  AssistantAction,
  AssistantCitation,
  AssistantContext,
  AssistantCouponCard,
  AssistantDishCard,
} from "../../lib/assistant";
import type { Dish } from "../../lib/catalog";
import { money } from "./types";

type ChatMessage = {
  role: "user" | "bot";
  text: string;
  time: string;
  dishSuggestions?: AssistantDishCard[];
  coupons?: AssistantCouponCard[];
  citations?: AssistantCitation[];
  actions?: AssistantAction[];
};

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const WELCOME_FOLLOW_UPS = [
  "Veg dinner under ₹400",
  "Nearest kitchens",
  "Best promo codes",
  "Track my order",
];

type SupportChatProps = {
  onClose: () => void;
  context?: AssistantContext;
  onAddDish?: (dish: Dish, restaurant: string) => void;
  onApplyCoupon?: (code: string) => void;
  onAction?: (type: AssistantAction["type"]) => void;
};

export function SupportChat({
  onClose,
  context,
  onAddDish,
  onApplyCoupon,
  onAction,
}: SupportChatProps) {
  const area = context?.locationArea ?? "your area";
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      role: "bot",
      text: `Hi! I'm Foodie AI — your dining concierge for ${area}. Ask me for meal ideas by budget, active promo codes, nearest kitchens, bag help, or live order tracking.`,
      time: nowTime(),
    },
  ]);
  const [followUps, setFollowUps] = useState<string[]>(WELCOME_FOLLOW_UPS);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    const supported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    const raf = window.requestAnimationFrame(() => setVoiceSupported(supported));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendQuestion(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;
    setMessages((current) => [...current, { role: "user", text: trimmed, time: nowTime() }]);
    setQuestion("");
    setLoading(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, context }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Request failed");
      const data = payload.data;
      setMessages((current) => [
        ...current,
        {
          role: "bot",
          text: data.answer,
          time: nowTime(),
          dishSuggestions: data.dishSuggestions,
          coupons: data.coupons,
          citations: data.citations,
          actions: data.actions,
        },
      ]);
      if (Array.isArray(data.followUps) && data.followUps.length > 0) {
        setFollowUps(data.followUps);
      }
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "bot",
          text: "I couldn't reach Foodie AI just now. Please try again in a moment.",
          time: nowTime(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendQuestion(question);
  }

  function startVoice() {
    type Recognition = {
      lang: string;
      interimResults: boolean;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    type Factory = new () => Recognition;
    const win = window as unknown as { SpeechRecognition?: Factory; webkitSpeechRecognition?: Factory };
    const RecognitionCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!RecognitionCtor) return;
    const rec = new RecognitionCtor();
    rec.lang = "en-IN";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      if (spoken.trim()) void sendQuestion(spoken);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  function clearChat() {
    setMessages([
      {
        role: "bot",
        text: `Fresh start! What are you in the mood for around ${area}?`,
        time: nowTime(),
      },
    ]);
    setFollowUps(WELCOME_FOLLOW_UPS);
  }

  return (
    <div
      className="support-layer"
      role="dialog"
      aria-modal="true"
      aria-label="Foodie AI assistant"
      onMouseDown={onClose}
    >
      <section className="support-chat ai-concierge" onMouseDown={(event) => event.stopPropagation()}>
        <header className="ai-header">
          <div className="ai-header-id">
            <span className="ai-avatar">✦</span>
            <div>
              <b>
                Foodie AI <i className="ai-online-dot" aria-label="online" />
              </b>
              <small>Concierge · {area}{context?.cartCount ? ` · ${context.cartCount} in bag` : ""}</small>
            </div>
          </div>
          <div className="ai-header-actions">
            <button type="button" onClick={clearChat} className="ai-clear-btn" aria-label="Clear conversation" title="Clear chat">
              ↺
            </button>
            <button type="button" onClick={onClose} aria-label="Close assistant">
              ×
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="chat-messages ai-messages" aria-live="polite">
          {messages.map((message, index) => (
            <article className={`ai-msg ${message.role}`} key={`${message.role}-${index}`}>
              <p className="ai-bubble">{message.text}</p>

              {message.dishSuggestions && message.dishSuggestions.length > 0 && (
                <div className="ai-dish-list">
                  {message.dishSuggestions.map((card) => (
                    <div className="ai-dish-card" key={card.dish.id}>
                      <img src={card.dish.image} alt={card.dish.name} />
                      <div className="ai-dish-info">
                        <small>
                          <i className={card.dish.veg ? "veg-dot" : "nonveg-dot"} />
                          {card.restaurant} · {card.distanceKm} km
                        </small>
                        <b>{card.dish.name}</b>
                        <span>
                          {money(card.dish.price)} · {card.deliverable ? card.time : "Out of range"}
                        </span>
                      </div>
                      {onAddDish && (
                        <button
                          type="button"
                          disabled={!card.deliverable}
                          onClick={() => onAddDish(card.dish, card.restaurant)}
                        >
                          {card.deliverable ? "Add +" : "Far"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {message.coupons && message.coupons.length > 0 && (
                <div className="ai-coupon-list">
                  {message.coupons.map((coupon) => (
                    <div className="ai-coupon-card" key={coupon.code}>
                      <div>
                        <span className="ai-coupon-code">{coupon.code}</span>
                        <b>{coupon.label}</b>
                        <small>{coupon.detail}</small>
                      </div>
                      {onApplyCoupon && (
                        <button type="button" onClick={() => onApplyCoupon(coupon.code)}>
                          Apply
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {message.actions && message.actions.length > 0 && onAction && (
                <div className="ai-action-row">
                  {message.actions.map((action) => (
                    <button
                      type="button"
                      key={action.type + action.label}
                      onClick={() => {
                        onAction(action.type);
                        onClose();
                      }}
                    >
                      {action.label} →
                    </button>
                  ))}
                </div>
              )}

              {message.citations && message.citations.length > 0 && (
                <div className="citations">
                  {message.citations.map((citation) => (
                    <Link href={citation.href} key={citation.id} onClick={onClose}>
                      ↗ {citation.title}
                    </Link>
                  ))}
                </div>
              )}

              <time className="ai-time">{message.time}</time>
            </article>
          ))}

          {loading && (
            <article className="ai-msg bot">
              <div className="ai-typing" aria-label="Foodie AI is typing">
                <i />
                <i />
                <i />
              </div>
            </article>
          )}
        </div>

        <div className="chat-suggestions ai-followups">
          {followUps.map((chip) => (
            <button type="button" key={chip} onClick={() => void sendQuestion(chip)} disabled={loading}>
              {chip}
            </button>
          ))}
        </div>

        <form className="ai-composer" onSubmit={handleSubmit}>
          <input
            autoFocus
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={listening ? "Listening…" : "Ask for food ideas, coupons, or order help"}
            maxLength={600}
          />
          {voiceSupported && (
            <button
              type="button"
              className={listening ? "ai-mic-btn listening" : "ai-mic-btn"}
              onClick={startVoice}
              aria-label="Speak your question"
              title="Voice input"
            >
              ◉
            </button>
          )}
          <button type="submit" disabled={loading || !question.trim()} aria-label="Send message">
            ↑
          </button>
        </form>

        <small className="chat-disclaimer">
          Local AI concierge grounded in the live Foodie menu, your bag, and approved policies.
        </small>
      </section>
    </div>
  );
}
