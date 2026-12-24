"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { MagneticButton } from "../../../components/animations/MagneticButton";
import { ScrollReveal } from "../../../components/animations/ScrollReveal";
import { SpotlightEffect } from "../../../components/animations/SpotlightEffect";

type ApiResult = { data?: Record<string, unknown> | Array<Record<string, unknown>>; message?: string; error?: string };
const copy = { en: { eyebrow: "Foodie Labs", title: "Plan, share, and order together.", intro: "Customer tools that run in your local Foodie workspace." }, hi: { eyebrow: "फूडी लैब्स", title: "साथ मिलकर प्लान करें और ऑर्डर करें।", intro: "आपके स्थानीय फूडी वर्कस्पेस में चलने वाले ग्राहक टूल।" }, or: { eyebrow: "ଫୁଡି ଲ୍ୟାବ୍ସ", title: "ଏକାଠି ଯୋଜନା କରନ୍ତୁ ଏବଂ ଅର୍ଡର କରନ୍ତୁ।", intro: "ଆପଣଙ୍କର ସ୍ଥାନୀୟ ଫୁଡି ୱାର୍କସ୍ପେସରେ ଚାଲୁଥିବା ଟୁଲ।" } } as const;
type Language = keyof typeof copy;

async function run(action: string, payload: Record<string, unknown>): Promise<ApiResult> {
  try {
    const response = await fetch("/api/customer-tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
    const parsed: unknown = await response.json().catch(() => null);
    if (!parsed || typeof parsed !== "object") {
      return { error: response.ok ? "Unexpected response from server." : "Unable to complete that request." };
    }
    return parsed as ApiResult;
  } catch {
    return { error: "Could not reach the Foodie tools service. Please try again." };
  }
}

export function AdvancedCustomerHub() {
  const [language, setLanguage] = useState<Language>("en"); const [notice, setNotice] = useState("Ready to help you order smarter."); const [group, setGroup] = useState<Record<string, unknown> | null>(null); const [groupMember, setGroupMember] = useState("Aryan"); const [groupItem, setGroupItem] = useState("Smoked butter paneer"); const [query, setQuery] = useState(""); const [planner, setPlanner] = useState<Array<Record<string, unknown>>>([]); const [budget, setBudget] = useState("500"); const [dietary, setDietary] = useState("Any"); const [vision, setVision] = useState("No image selected."); const words = copy[language];
  const groupCode = typeof group?.code === "string" ? group.code : "";
  const groupItems = Array.isArray(group?.items) ? group.items as Array<{ name: string; contributor: string }> : [];
  const support = async (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("support-ticket", { message: form.get("message") }); setNotice(result.message ?? result.error ?? "Unable to send support request."); };
  const onVoice = () => { type Recognition = { lang: string; onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; start: () => void }; type Factory = new () => Recognition; const factory = (window as unknown as { SpeechRecognition?: Factory; webkitSpeechRecognition?: Factory }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: Factory }).webkitSpeechRecognition; if (!factory) { setNotice("Voice search is not supported by this browser. Use a Chromium browser or type your search."); return; } const recognition = new factory(); recognition.lang = language === "hi" ? "hi-IN" : language === "or" ? "or-IN" : "en-IN"; recognition.onresult = event => { const spoken = event.results[0][0]?.transcript ?? ""; setQuery(spoken); setNotice(`Voice search heard: ${spoken}`); }; recognition.onerror = () => setNotice("Voice search could not hear that. Please try again."); recognition.start(); };
  const onImage = async (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; setVision(`Selected ${file.name}. Image similarity needs a configured vision-embedding provider; the file remains on this device.`); };
  const onQr = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    type Detector = { detect(source: ImageBitmap): Promise<Array<{ rawValue?: string }>> };
    type DetectorFactory = new (options: { formats: string[] }) => Detector;
    const Factory = (window as unknown as { BarcodeDetector?: DetectorFactory }).BarcodeDetector;
    if (!Factory || !window.createImageBitmap) {
      setNotice("QR scanning is unavailable here. Use the restaurant’s Foodie QR code in a supported browser.");
      return;
    }
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      const result = await new Factory({ formats: ["qr_code"] }).detect(bitmap);
      const value = result[0]?.rawValue;
      setNotice(value ? `QR code read: ${value}` : "No Foodie QR code was found in that image.");
    } catch {
      setNotice("Could not read that image. Please try another QR photo.");
    } finally {
      bitmap?.close();
    }
  };
  const plannerSummary = useMemo(() => planner.map(item => `${item.name} · ₹${item.price}`).join(" · "), [planner]);
  return <section className="tools-page" aria-label="Foodie Labs"><ScrollReveal><SpotlightEffect className="tools-hero"><header><p className="eyebrow">{words.eyebrow}</p><h1>{words.title}</h1><p>{words.intro}</p></header><label className="tools-language">Language<select value={language} onChange={event => setLanguage(event.target.value as Language)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="or">ଓଡ଼ିଆ</option></select></label></SpotlightEffect></ScrollReveal><p className="tools-notice" role="status">{notice}</p>
    <div className="tools-grid">
      <article className="tool-card"><p className="eyebrow">Group ordering</p><h2>Build one shared bag.</h2><p>Create a code, share it, and let each person add their choice.</p><div className="tool-actions"><MagneticButton type="button" className="ink-button" onClick={async () => { const result = await run("create-group", { host: groupMember }); if (result.data && !Array.isArray(result.data)) setGroup(result.data); setNotice(result.message ?? result.error ?? "Unable to create group."); }}>Create group</MagneticButton>{groupCode && <b className="tool-code">Code: {groupCode}</b>}</div><label>Your name<input value={groupMember} onChange={event => setGroupMember(event.target.value)} /></label><label>Contribute an item<input value={groupItem} onChange={event => setGroupItem(event.target.value)} /></label><button type="button" className="outline-button" disabled={!groupCode} onClick={async () => { const result = await run("contribute", { code: groupCode, member: groupMember, item: groupItem }); if (result.data && !Array.isArray(result.data)) setGroup(result.data); setNotice(result.message ?? result.error ?? "Unable to save contribution."); }}>Add to group</button>{groupItems.length > 0 && <ul className="tool-list">{groupItems.map((item, index) => <li key={`${item.name}-${index}`}><span>{item.name}</span><b>{item.contributor}</b></li>)}</ul>}</article>
      <article className="tool-card"><p className="eyebrow">Smart meal planner</p><h2>Make a practical meal plan.</h2><p>Uses dietary preference and budget to select available menu ideas.</p><label>Budget (₹)<input inputMode="numeric" value={budget} onChange={event => setBudget(event.target.value)} /></label><label>Dietary preference<select value={dietary} onChange={event => setDietary(event.target.value)}><option>Any</option><option>Vegetarian</option></select></label><button type="button" className="ink-button" onClick={async () => { const result = await run("plan", { budget, dietary }); setPlanner(Array.isArray(result.data) ? result.data : []); setNotice(result.message ?? "Plan ready."); }}>Build plan</button>{plannerSummary && <p className="tool-result">{plannerSummary}</p>}</article>
      <article className="tool-card"><p className="eyebrow">Discover hands-free</p><h2>Voice and image search.</h2><p>Voice input uses your browser’s speech service. Image similarity activates only after a vision provider is connected.</p><div className="tool-actions"><button type="button" className="ink-button" onClick={onVoice}>Start voice search</button><input aria-label="Voice search text" placeholder="or type a craving" value={query} onChange={event => setQuery(event.target.value)} /></div><label>Dish photo<input type="file" accept="image/*" onChange={onImage} /></label><label>Restaurant QR image<input type="file" accept="image/*" onChange={onQr} /></label><p className="tool-result">{vision}</p></article>
      <article className="tool-card"><p className="eyebrow">At the restaurant</p><h2>Reserve a table.</h2><form onSubmit={async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("reserve", { restaurant: form.get("restaurant"), date: form.get("date"), guests: form.get("guests") }); setNotice(result.message ?? result.error ?? "Unable to save reservation."); }}><label>Restaurant<select name="restaurant"><option>Mitti & Co.</option><option>Luna Pizzeria</option><option>Nori House</option></select></label><label>Date and time<input name="date" type="datetime-local" required /></label><label>Guests<input name="guests" type="number" min="1" defaultValue="2" required /></label><button type="submit" className="ink-button">Request table</button></form></article>
      <article className="tool-card"><p className="eyebrow">Gifting and work meals</p><h2>Voucher or office lunch.</h2><form onSubmit={async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("gift-card", { recipient: form.get("recipient"), amount: form.get("amount") }); setNotice(result.message ?? result.error ?? "Unable to create gift card."); }}><label>Gift recipient<input name="recipient" placeholder="Friend or family" /></label><label>Gift amount<input name="amount" type="number" min="100" defaultValue="500" /></label><button type="submit" className="outline-button">Create gift card</button></form><form onSubmit={async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("corporate-order", { company: form.get("company"), headcount: form.get("headcount"), mealWindow: form.get("mealWindow") }); setNotice(result.message ?? result.error ?? "Unable to create office order."); }}><label>Company<input name="company" placeholder="Foodie Studio" /></label><label>Team size<input name="headcount" type="number" min="2" defaultValue="8" /></label><button type="submit" className="outline-button">Create office brief</button></form></article>
      <article className="tool-card"><p className="eyebrow">Order when it makes sense</p><h2>Alerts and repeats.</h2><form onSubmit={async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("price-alert", { item: form.get("item"), target: form.get("target") }); setNotice(result.message ?? result.error ?? "Unable to save alert."); }}><label>Watch a dish<input name="item" defaultValue="Truffle mushroom pizza" /></label><label>Alert below ₹<input name="target" type="number" min="1" defaultValue="450" /></label><button type="submit" className="outline-button">Save price alert</button></form><form onSubmit={async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await run("schedule-order", { item: form.get("item"), cadence: form.get("cadence") }); setNotice(result.message ?? result.error ?? "Unable to schedule order."); }}><label>Repeat a favourite<input name="item" defaultValue="Crispy tofu bowl" /></label><label>Cadence<select name="cadence"><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><button type="submit" className="outline-button">Schedule with confirmation</button></form></article>
      <article className="tool-card tool-card--wide"><p className="eyebrow">Customer support</p><h2>Ask for help now.</h2><p>The request is saved to support. Real-time agent messages activate after the Socket.IO agent service is configured.</p><form onSubmit={support}><label>How can we help?<textarea name="message" placeholder="Describe your issue" required /></label><button type="submit" className="ink-button">Send support request</button></form></article>
    </div>
  </section>;
}
