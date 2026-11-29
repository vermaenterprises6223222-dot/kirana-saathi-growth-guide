import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { askGemini, KEY_STORAGE } from "../lib/gemini";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kirana-Mitra AI — Dashboard for India's Kirana stores" },
      { name: "description", content: "Smart restocking, Udhaar reminders and ONDC & MSME guidance for neighbourhood Kirana stores." },
      { property: "og:title", content: "Kirana-Mitra AI" },
      { property: "og:description", content: "AI co-pilot empowering 60 million Kirana stores — Rise of New India 2036." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = "stock" | "hisab" | "ondc";

function Index() {
  const [tab, setTab] = useState<Tab>("stock");
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  useEffect(() => setApiKey(localStorage.getItem(KEY_STORAGE) ?? ""), []);

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "stock", label: "Stock Predictor", icon: "📦" },
    { id: "hisab", label: "Hisab & Udhaar", icon: "📒" },
    { id: "ondc", label: "ONDC Advisor", icon: "🚀" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="bg-hero grid size-9 shrink-0 place-items-center rounded-xl text-lg">🛒</div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold leading-tight">Kirana-Mitra <span className="text-saffron">AI</span></p>
              <p className="truncate text-xs text-muted-foreground">Rise of New India 2036</p>
            </div>
          </div>
          <button onClick={() => setShowSettings(true)} className="shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            ⚙️ Settings / API Key
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <section className="bg-hero rounded-3xl p-6 text-primary-foreground shadow-lg sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-wider opacity-90">Namaste, Dukaandaar ji 🙏</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Your AI partner for a smarter Kirana store</h1>
          <p className="mt-2 max-w-xl text-sm opacity-95 sm:text-base">Empowering 60 million neighbourhood stores with smart stock, easy hisab and a digital future.</p>
          <span className="mt-4 inline-block rounded-full bg-background/25 px-3 py-1 text-xs font-semibold">
            {apiKey ? "● Live Gemini AI connected" : "● Demo mode — add your Gemini key for live AI"}
          </span>
        </section>

        <nav className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-muted p-1.5">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${tab === t.id ? "bg-background text-emerald shadow-sm" : "text-muted-foreground"}`}>
              <span className="block text-lg sm:inline sm:mr-1">{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>

        <div className="mt-6">
          {tab === "stock" && <StockPredictor apiKey={apiKey} />}
          {tab === "hisab" && <HisabAssistant apiKey={apiKey} />}
          {tab === "ondc" && <OndcAdvisor apiKey={apiKey} />}
        </div>
      </main>

      <footer className="border-t bg-emerald-soft py-5 text-center text-sm font-medium text-emerald">
        Built for BUILD 2036 - Transforming Indian Retail by 2036
      </footer>

      {showSettings && <SettingsDialog current={apiKey} onClose={() => setShowSettings(false)} onSave={(k) => { setApiKey(k); if (k) localStorage.setItem(KEY_STORAGE, k); else localStorage.removeItem(KEY_STORAGE); setShowSettings(false); }} />}
    </div>
  );
}

function SettingsDialog({ current, onClose, onSave }: { current: string; onClose: () => void; onSave: (k: string) => void }) {
  const [val, setVal] = useState(current);
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-foreground/40 p-4" onClick={onClose}>
      <div role="dialog" aria-label="Settings" className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-xl font-bold">Gemini API Key</h2>
        <p className="mt-1 text-sm text-muted-foreground">Paste your key from Google AI Studio to get live AI answers. It is saved only in this browser. Leave empty to use demo answers.</p>
        <label className="mt-4 block text-sm font-medium" htmlFor="gk">API key</label>
        <input id="gk" type="password" value={val} onChange={(e) => setVal(e.target.value)} placeholder="AIza..." className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
        <div className="mt-5 flex justify-end gap-2">
          {current && <button onClick={() => onSave("")} className="mr-auto text-sm text-destructive">Remove key</button>}
          <button onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
          <button onClick={() => onSave(val.trim())} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save</button>
        </div>
      </div>
    </div>
  );
}

function useAI(apiKey: string) {
  const [out, setOut] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [isLive, setIsLive] = useState(false);
  const run = async (prompt: string, demo: string) => {
    setErr(""); setOut(""); setIsLive(false);
    if (!apiKey) { setOut(demo); return; }
    setLoading(true);
    try { setOut(await askGemini(apiKey, prompt)); setIsLive(true); }
    catch { setOut(demo); }
    finally { setLoading(false); }
  };
  return { out, loading, err, run, isLive };
}

function Card({ title, sub, accent, children }: { title: string; sub: string; accent: "saffron" | "emerald"; children: ReactNode }) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
      <div className={`mb-4 h-1.5 w-14 rounded-full ${accent === "saffron" ? "bg-saffron" : "bg-emerald"}`} />
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const inputCls = "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm font-medium">{label}{children}</label>;
}

function RunButton({ loading, children, onClick }: { loading: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={loading} className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-md transition hover:opacity-90 disabled:opacity-60 sm:w-auto">
      {loading ? "Thinking…" : children}
    </button>
  );
}

function Output({ out, err, live }: { out: string; err: string; live: boolean }) {
  if (err) return <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{err}</p>;
  if (!out) return null;
  return (
    <div className="mt-5 rounded-2xl border border-emerald/30 bg-emerald-soft p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald">{live ? "✨ Gemini AI" : "✨ Demo AI response"}</p>
      <div className="whitespace-pre-wrap text-sm leading-relaxed">{out}</div>
    </div>
  );
}

function StockPredictor({ apiKey }: { apiKey: string }) {
  const [loc, setLoc] = useState("Indore, MP");
  const [season, setSeason] = useState("Diwali");
  const [items, setItems] = useState("Atta, rice, sugar, toor dal, mustard oil, biscuits, soaps");
  const ai = useAI(apiKey);
  const demo = `📍 ${loc} · ${season} season

🔼 Restock now (expected demand jump)
• Sugar & Besan: +60% — sweets prep for ${season}. Order 2x usual.
• Mustard / Groundnut oil: +40% — keep 5L & 15L tins.
• Dry fruits (kaju, badam, kishmish): +80% — gift packs move fast.
• Ghee (1L): +50% — local brands like Sanchi give better margin.

💰 High-margin picks to add
• Diwali gift hampers (dry fruit + chocolates) — 25–35% margin
• Puja samagri kits, diyas, rangoli colours — 40% margin
• Namkeen (Indori sev, mixture) — 22% margin, local favourite
• Branded chocolates boxes — 18–20% margin

⚠️ Slow movers — hold orders
• Biscuits & soaps: steady demand, no extra stock needed.

📊 Tip: Place wholesale orders 10 days before ${season}; ask distributor for festive scheme (buy 10 get 1).`;
  return (
    <Card accent="saffron" title="📦 Smart Stock & Demand Predictor" sub="Tell us about your store and get AI restocking and high-margin product ideas.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Store location"><input className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)} /></Field>
        <Field label="Season / Festival">
          <select className={inputCls} value={season} onChange={(e) => setSeason(e.target.value)}>
            {["Diwali", "Holi", "Eid", "Navratri", "Raksha Bandhan", "Summer", "Monsoon", "Winter", "Wedding season"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2"><Field label="Current items in store"><textarea rows={3} className={inputCls} value={items} onChange={(e) => setItems(e.target.value)} /></Field></div>
      </div>
      <RunButton loading={ai.loading} onClick={() => ai.run(`You are a retail advisor for an Indian Kirana store in ${loc}. Season/festival: ${season}. Current items: ${items}. Give concise restocking recommendations with expected demand change %, high-margin products to add with margin %, slow movers to hold, and one ordering tip. Use short bullet points and emojis, under 250 words.`, demo)}>Get AI recommendations</RunButton>
      <Output out={ai.out} err={ai.err} live={ai.isLive} />
    </Card>
  );
}

function HisabAssistant({ apiKey }: { apiKey: string }) {
  const [name, setName] = useState("Ramesh ji");
  const [amount, setAmount] = useState("1250");
  const [days, setDays] = useState("15");
  const [lang, setLang] = useState("Hindi");
  const [sales, setSales] = useState("8500");
  const [cost, setCost] = useState("7200");
  const [expenses, setExpenses] = useState("300");
  const reminder = useAI(apiKey);
  const profit = useAI(apiKey);
  const s = Number(sales) || 0, c = Number(cost) || 0, x = Number(expenses) || 0;
  const net = s - c - x;
  const margin = s ? ((net / s) * 100).toFixed(1) : "0";
  const demoMsg = lang === "Hindi"
    ? `🙏 नमस्ते ${name},\n\nआशा है आप और आपका परिवार कुशल हैं। आपके खाते में ₹${amount} बाकी है (पिछले ${days} दिनों से)।\n\nसुविधा अनुसार UPI या दुकान पर आकर भुगतान कर दें। UPI: kiranamitra@upi\n\nआपके भरोसे के लिए धन्यवाद! 🛒\n– आपकी Kirana दुकान`
    : `🙏 Namaste ${name},\n\nHope you and your family are doing well. A gentle reminder that ₹${amount} is pending on your account for the last ${days} days.\n\nPlease pay at your convenience via UPI (kiranamitra@upi) or at the store.\n\nThank you for your trust! 🛒\n– Your Kirana Store`;
  const demoProfit = `📊 Today's Hisab\n• Sales: ₹${s}\n• Cost of goods: ₹${c}\n• Expenses: ₹${x}\n• Net profit: ₹${net} (${margin}% margin)\n\n${Number(margin) < 12 ? "⚠️ Margin is below the healthy 12–15% for Kirana stores." : "✅ Healthy margin — great job!"}\n\n💡 Tips to grow margin\n• Push loose staples (dal, rice) — 15–20% margin vs 5–8% on packaged.\n• Add private-label masalas & namkeen.\n• Collect Udhaar weekly — locked credit hurts cash flow.\n• Use UPI for supplier payments to get cash discounts.`;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card accent="emerald" title="📒 Udhaar Reminder" sub="Draft a polite WhatsApp payment reminder in Hindi or English.">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Field label="Customer name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field></div>
          <Field label="Amount (₹)"><input inputMode="numeric" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Days pending"><input inputMode="numeric" className={inputCls} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          <div className="col-span-2"><Field label="Language">
            <select className={inputCls} value={lang} onChange={(e) => setLang(e.target.value)}><option>Hindi</option><option>English</option></select>
          </Field></div>
        </div>
        <RunButton loading={reminder.loading} onClick={() => reminder.run(`Write a short, very polite and warm WhatsApp payment reminder in ${lang} from an Indian Kirana store owner to customer ${name}, who owes ₹${amount} for ${days} days. Mention UPI payment option. Use a couple of emojis. Only output the message.`, demoMsg)}>Draft reminder</RunButton>
        <Output out={reminder.out} err={reminder.err} live={reminder.isLive} />
        {reminder.out && (
          <a href={`https://wa.me/?text=${encodeURIComponent(reminder.out)}`} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-xl bg-emerald px-4 py-2 text-sm font-semibold text-primary-foreground">Send on WhatsApp</a>
        )}
      </Card>
      <Card accent="saffron" title="💹 Daily Profit Analyzer" sub="Enter today's numbers to see your margin and AI tips.">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Sales ₹"><input inputMode="numeric" className={inputCls} value={sales} onChange={(e) => setSales(e.target.value)} /></Field>
          <Field label="Cost ₹"><input inputMode="numeric" className={inputCls} value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
          <Field label="Expenses ₹"><input inputMode="numeric" className={inputCls} value={expenses} onChange={(e) => setExpenses(e.target.value)} /></Field>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-saffron-soft p-3"><p className="text-xs text-muted-foreground">Net profit</p><p className="font-display text-2xl font-bold">₹{net}</p></div>
          <div className="rounded-xl bg-emerald-soft p-3"><p className="text-xs text-muted-foreground">Margin</p><p className="font-display text-2xl font-bold text-emerald">{margin}%</p></div>
        </div>
        <RunButton loading={profit.loading} onClick={() => profit.run(`An Indian Kirana store had sales ₹${s}, cost of goods ₹${c}, other expenses ₹${x} today. Net profit ₹${net}, margin ${margin}%. Briefly analyze and give 4 practical tips to improve margin. Short bullets with emojis, under 150 words.`, demoProfit)}>Analyze with AI</RunButton>
        <Output out={profit.out} err={profit.err} live={profit.isLive} />
      </Card>
    </div>
  );
}

const guides = [
  { id: "ondc", title: "Join ONDC", icon: "🌐", steps: ["Get GST registration (or Udyam certificate) and a current bank account.", "Choose a Seller App on ONDC — e.g. Paytm, Mystore, eSamudaay or SellerApp.", "Complete KYC: PAN, GST/Udyam, bank details, shop address.", "Upload your catalogue with prices & photos (most apps offer bulk upload).", "Set delivery radius & timings — ONDC logistics partners handle delivery.", "Go live! Orders from Paytm, Magicpin & other buyer apps reach you."] },
  { id: "pay", title: "Digital Payments", icon: "📲", steps: ["Get a free UPI merchant QR from PhonePe, Paytm, BharatPe or your bank.", "Add a soundbox so you hear every payment confirmation.", "Enable UPI Lite & RuPay credit on UPI to accept more customers.", "Use UPI payment links for Udhaar collection on WhatsApp.", "Digital sales history helps you get loans without collateral."] },
  { id: "msme", title: "Government Schemes", icon: "🏛️", steps: ["Register free on Udyam portal (udyamregistration.gov.in) — your MSME identity.", "PM SVANidhi: working-capital loans of ₹10,000 → ₹20,000 → ₹50,000 with 7% interest subsidy and digital cashback.", "PM Mudra Yojana: Shishu (up to ₹50k), Kishore (up to ₹5L), Tarun (up to ₹10L, Tarun Plus up to ₹20L) — no collateral.", "CGTMSE: collateral-free credit guarantee for larger loans.", "Apply via your bank, Jan Samarth portal or a nearby CSC centre."] },
];

function OndcAdvisor({ apiKey }: { apiKey: string }) {
  const [open, setOpen] = useState("ondc");
  const [q, setQ] = useState("I run a small store in Indore with ₹3 lakh yearly turnover. Which loan scheme suits me?");
  const ai = useAI(apiKey);
  const demo = `For a store with ~₹3 lakh turnover, here's your best path:\n\n1️⃣ Register on Udyam (free, 10 minutes, just Aadhaar + PAN).\n2️⃣ Apply for PM Mudra – Shishu (up to ₹50,000) for stock expansion — no collateral.\n3️⃣ If you need quick small capital, PM SVANidhi offers ₹10,000 with 7% interest subsidy + cashback on UPI use.\n4️⃣ Keep all sales on UPI — 6 months of digital history improves loan eligibility.\n5️⃣ Join ONDC via a seller app to reach online customers in your area.\n\n📍 Visit your nearest bank branch or CSC centre in Indore with Aadhaar, PAN and bank passbook.`;
  return (
    <Card accent="emerald" title="🚀 2036 Digital Store & ONDC Advisor" sub="Step-by-step guides to take your Kirana store digital.">
      <div className="space-y-3">
        {guides.map((g) => (
          <div key={g.id} className="overflow-hidden rounded-2xl border">
            <button onClick={() => setOpen(open === g.id ? "" : g.id)} className="flex w-full items-center justify-between gap-2 bg-muted/50 px-4 py-3 text-left font-semibold">
              <span>{g.icon} {g.title}</span><span className="shrink-0 text-muted-foreground">{open === g.id ? "−" : "+"}</span>
            </button>
            {open === g.id && (
              <ol className="space-y-3 p-4">
                {g.steps.map((s, i) => (
                  <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
                    <span className="grid size-6 place-items-center rounded-full bg-saffron text-xs font-bold text-accent-foreground">{i + 1}</span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-2xl bg-saffron-soft p-4">
        <Field label="Ask the advisor"><textarea rows={2} className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <RunButton loading={ai.loading} onClick={() => ai.run(`You are an expert advisor helping Indian Kirana store owners go digital (ONDC, UPI, MSME schemes like PM SVANidhi, Mudra, Udyam, CGTMSE). Answer simply in numbered steps with emojis, under 200 words. Question: ${q}`, demo)}>Get guidance</RunButton>
        <Output out={ai.out} err={ai.err} live={ai.isLive} />
      </div>
    </Card>
  );
}
