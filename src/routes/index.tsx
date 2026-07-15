import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import heroImg from "@/assets/hero.jpg";
import nuggetImg from "@/assets/nugget.jpg";
import dimsumImg from "@/assets/dimsum.jpg";
import sausageImg from "@/assets/sausage.jpg";
import shrimpImg from "@/assets/shrimp.jpg";
import storeImg from "@/assets/store.jpg";

export const Route = createFileRoute("/")({
  component: Home,
});

const WA_NUMBER = "6285695837177"; // 085695837177

type Product = {
  id: string;
  name: string;
  variant: string;
  price: number;
  image: string;
  tag: string;
  nutrition: { serving: string; kcal: number; protein: number; fat: number; carbs: number };
};

const PRODUCTS: Product[] = [
  {
    id: "nugget",
    name: "Crispy Chicken Nugget",
    variant: "Original • Spicy • Cheese",
    price: 32000,
    image: nuggetImg,
    tag: "Best Seller",
    nutrition: { serving: "100g (5 pcs)", kcal: 220, protein: 14, fat: 12, carbs: 15 },
  },
  {
    id: "dimsum",
    name: "Premium Dimsum Ayam Udang",
    variant: "Ayam • Udang • Mentai",
    price: 38000,
    image: dimsumImg,
    tag: "New",
    nutrition: { serving: "100g (4 pcs)", kcal: 180, protein: 12, fat: 7, carbs: 18 },
  },
  {
    id: "sausage",
    name: "Juicy Grill Sausage",
    variant: "Beef • Chicken • Cheese Bomb",
    price: 28000,
    image: sausageImg,
    tag: "Family Pack",
    nutrition: { serving: "100g (2 pcs)", kcal: 250, protein: 11, fat: 20, carbs: 4 },
  },
  {
    id: "shrimp",
    name: "Golden Crispy Ebi",
    variant: "Original • Panko • Katsu",
    price: 45000,
    image: shrimpImg,
    tag: "Premium",
    nutrition: { serving: "100g (6 pcs)", kcal: 210, protein: 13, fat: 9, carbs: 20 },
  },
];

const STORES = [
  { name: "GrabFood", desc: "Antar cepat, promo tiap hari", color: "oklch(0.65 0.18 145)", icon: "🛵" },
  { name: "GoFood", desc: "Pilihan favorit gojek", color: "oklch(0.55 0.18 155)", icon: "🍱" },
  { name: "ShopeeFood", desc: "Gratis ongkir & cashback", color: "oklch(0.62 0.22 25)", icon: "🧡" },
  { name: "Online Web", desc: "Pesan langsung via WhatsApp", color: "oklch(0.55 0.18 240)", icon: "🌐" },
  { name: "Offline Store", desc: "Kunjungi toko kami", color: "oklch(0.45 0.05 250)", icon: "🏬" },
];

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

function Home() {
  const [qty, setQty] = useState<Record<string, number>>(
    Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])),
  );
  const [payment, setPayment] = useState<"Debit" | "Cash" | "QRIS">("QRIS");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [trackId, setTrackId] = useState("");
  const [trackResult, setTrackResult] = useState<null | {
    id: string;
    status: string;
    step: number;
  }>(null);

  type Review = { name: string; rating: number; category: string; text: string; at: string };
  const [reviews, setReviews] = useState<Review[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("fb_reviews") || "[]");
    } catch {
      return [];
    }
  });
  const [rvName, setRvName] = useState("");
  const [rvRating, setRvRating] = useState(5);
  const [rvCat, setRvCat] = useState("Kualitas");
  const [rvText, setRvText] = useState("");

  const cart = useMemo(
    () => PRODUCTS.map((p) => ({ ...p, qty: qty[p.id] })).filter((p) => p.qty > 0),
    [qty],
  );
  const total = cart.reduce((s, p) => s + p.qty * p.price, 0);
  const totalQty = cart.reduce((s, p) => s + p.qty, 0);

  const setQtyBounded = (id: string, val: number) => {
    if (Number.isNaN(val)) val = 0;
    val = Math.max(0, Math.min(100, Math.floor(val)));
    setQty((q) => ({ ...q, [id]: val }));
  };

  const handleQtyKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowed = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (allowed.includes(e.key)) return;
    if (e.ctrlKey || e.metaKey) return;
    if (!/^[0-9]$/.test(e.key)) e.preventDefault();
  };

  const handleQtyChange = (id: string, raw: string) => {
    const cleaned = raw.replace(/\D+/g, "");
    setQtyBounded(id, cleaned === "" ? 0 : parseInt(cleaned, 10));
  };

  const sendOrder = () => {
    if (cart.length === 0) {
      alert("Pilih produk dulu ya 🥟");
      return;
    }
    if (!name.trim() || !address.trim()) {
      alert("Isi nama & alamat pengiriman terlebih dahulu");
      return;
    }
    const orderId = "FB" + Date.now().toString().slice(-8);
    const lines = [
      "*Pesanan Baru — FrozenBite* 🧊",
      `Order ID: ${orderId}`,
      `Nama: ${name}`,
      `Alamat: ${address}`,
      `Pembayaran: ${payment}`,
      "",
      "*Detail Pesanan:*",
      ...cart.map((c) => `• ${c.name} x${c.qty} = ${rupiah(c.qty * c.price)}`),
      "",
      `*Total: ${rupiah(total)} (${totalQty} pcs)*`,
    ].join("\n");
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines)}`;
    window.open(url, "_blank");
  };

  const trackOrder = () => {
    if (!trackId.trim()) return;
    const statuses = [
      "Pesanan diterima",
      "Sedang dikemas",
      "Dalam pengiriman",
      "Sampai tujuan",
    ];
    const step = (Math.abs(hashCode(trackId)) % statuses.length) + 1;
    setTrackResult({ id: trackId.toUpperCase(), status: statuses[step - 1], step });
  };

  const submitReview = () => {
    if (!rvName.trim() || !rvText.trim()) return;
    const rv: Review = {
      name: rvName,
      rating: rvRating,
      category: rvCat,
      text: rvText,
      at: new Date().toLocaleDateString("id-ID"),
    };
    const next = [rv, ...reviews].slice(0, 20);
    setReviews(next);
    localStorage.setItem("fb_reviews", JSON.stringify(next));
    setRvName("");
    setRvText("");
    setRvRating(5);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border">
        <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between">
          <a href="#top" className="flex items-center gap-2 font-bold text-lg">
            <span className="w-9 h-9 rounded-xl grid place-items-center text-white text-xl" style={{ background: "var(--gradient-hero)" }}>🧊</span>
            FrozenBite
          </a>
          <nav className="hidden md:flex gap-7 text-sm font-medium text-muted-foreground">
            <a href="#produk" className="hover:text-foreground transition">Produk</a>
            <a href="#toko" className="hover:text-foreground transition">Toko</a>
            <a href="#pesan" className="hover:text-foreground transition">Pesan</a>
            <a href="#lacak" className="hover:text-foreground transition">Lacak</a>
            <a href="#ulasan" className="hover:text-foreground transition">Ulasan</a>
          </nav>
          <a
            href={`https://wa.me/${WA_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-soft)] transition hover:scale-105"
            style={{ background: "var(--gradient-hero)" }}
          >
            💬 Chat Admin
          </a>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10" style={{ background: "var(--gradient-frost)" }} />
        <div className="max-w-7xl mx-auto px-5 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur px-3 py-1 text-xs font-semibold text-primary border border-border">
              ❄ Fresh Frozen • Halal • BPOM
            </span>
            <h1 className="mt-5 text-4xl md:text-6xl font-extrabold leading-tight tracking-tight">
              Beku Sempurna,<br />
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--gradient-hero)" }}>
                Rasa Istimewa.
              </span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-lg">
              <strong className="text-foreground">"Praktis di Dapur, Nikmat di Meja Makan"</strong> — Frozen food premium untuk keluarga Indonesia, tersedia di semua platform favoritmu.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#produk" className="rounded-full px-6 py-3 font-semibold text-white shadow-[var(--shadow-glow)] transition hover:scale-105" style={{ background: "var(--gradient-hero)" }}>
                Lihat Produk
              </a>
              <a href="#pesan" className="rounded-full px-6 py-3 font-semibold border border-border bg-card hover:bg-muted transition">
                Pesan Sekarang
              </a>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
              {[
                { n: "12rb+", l: "Pelanggan" },
                { n: "4.9★", l: "Rating" },
                { n: "24/7", l: "Support" },
              ].map((s) => (
                <div key={s.l} className="text-center">
                  <div className="text-2xl font-bold">{s.n}</div>
                  <div className="text-xs text-muted-foreground">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-6 rounded-3xl blur-3xl opacity-40" style={{ background: "var(--gradient-hero)" }} />
            <img
              src={heroImg}
              alt="Frozen food premium FrozenBite"
              width={1600}
              height={1008}
              className="relative rounded-3xl shadow-[var(--shadow-glow)] w-full h-auto"
            />
          </div>
        </div>
      </section>

      {/* Products */}
      <section id="produk" className="max-w-7xl mx-auto px-5 py-20">
        <SectionTitle eyebrow="Katalog Produk" title="Varian Unggulan Kami" desc="Semua produk melalui quality check ketat & dikirim dalam kondisi beku sempurna." />

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PRODUCTS.map((p) => (
            <article key={p.id} className="group rounded-3xl overflow-hidden border border-border shadow-[var(--shadow-card)] bg-card flex flex-col transition hover:shadow-[var(--shadow-glow)] hover:-translate-y-1">
              <div className="relative aspect-square overflow-hidden bg-muted">
                <img src={p.image} alt={p.name} loading="lazy" width={800} height={800} className="w-full h-full object-cover transition duration-500 group-hover:scale-110" />
                <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur px-3 py-1 text-xs font-bold text-primary">
                  {p.tag}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-lg">{p.name}</h3>
                <p className="text-xs text-muted-foreground mt-1">{p.variant}</p>

                <details className="mt-3 text-xs">
                  <summary className="cursor-pointer font-semibold text-secondary select-none">Nutrition Facts</summary>
                  <div className="mt-2 rounded-lg bg-muted/60 p-3 space-y-1 text-muted-foreground">
                    <div className="flex justify-between"><span>Serving</span><span className="font-medium text-foreground">{p.nutrition.serving}</span></div>
                    <div className="flex justify-between"><span>Kalori</span><span className="font-medium text-foreground">{p.nutrition.kcal} kkal</span></div>
                    <div className="flex justify-between"><span>Protein</span><span className="font-medium text-foreground">{p.nutrition.protein} g</span></div>
                    <div className="flex justify-between"><span>Lemak</span><span className="font-medium text-foreground">{p.nutrition.fat} g</span></div>
                    <div className="flex justify-between"><span>Karbo</span><span className="font-medium text-foreground">{p.nutrition.carbs} g</span></div>
                  </div>
                </details>

                <div className="mt-4 flex items-center justify-between">
                  <span className="font-bold text-lg text-primary">{rupiah(p.price)}</span>
                  <span className="text-[10px] text-muted-foreground">/ pack</span>
                </div>

                <QtyControl
                  value={qty[p.id]}
                  onDec={() => setQtyBounded(p.id, qty[p.id] - 1)}
                  onInc={() => setQtyBounded(p.id, qty[p.id] + 1)}
                  onChange={(v) => handleQtyChange(p.id, v)}
                  onKeyDown={handleQtyKey}
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Where to buy */}
      <section id="toko" className="py-20" style={{ background: "var(--gradient-frost)" }}>
        <div className="max-w-7xl mx-auto px-5">
          <SectionTitle eyebrow="Online & Offline Store" title="Temukan Kami Di Mana Saja" desc="Pesan lewat platform favoritmu, atau mampir langsung ke toko kami." />

          <div className="mt-12 grid md:grid-cols-2 gap-6">
            <img src={storeImg} alt="FrozenBite offline store" loading="lazy" width={1200} height={800} className="rounded-3xl shadow-[var(--shadow-card)] w-full h-full object-cover" />
            <div className="grid gap-4">
              {STORES.map((s) => (
                <div key={s.name} className="flex items-center gap-4 rounded-2xl bg-card border border-border p-4 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5">
                  <div className="w-14 h-14 rounded-2xl grid place-items-center text-3xl" style={{ background: `color-mix(in oklab, ${s.color} 15%, white)` }}>
                    {s.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold">{s.name}</h4>
                    <p className="text-sm text-muted-foreground">{s.desc}</p>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full text-white" style={{ background: s.color }}>Buka</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Order form */}
      <section id="pesan" className="max-w-7xl mx-auto px-5 py-20">
        <SectionTitle eyebrow="Checkout" title="Selesaikan Pesananmu" desc="Pesanan akan langsung terkirim ke WhatsApp Admin kami." />

        <div className="mt-10 grid lg:grid-cols-[1fr,380px] gap-8">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nama Lengkap">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kamu" className="w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
              </Field>
              <Field label="Alamat Pengiriman">
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Alamat lengkap" className="w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring" />
              </Field>
            </div>

            <div className="mt-6">
              <label className="text-sm font-semibold">Metode Pembayaran</label>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {(["Debit", "Cash", "QRIS"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setPayment(m)}
                    className={`rounded-xl border py-3 font-semibold transition ${payment === m ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-soft)]" : "border-border bg-background hover:bg-muted"}`}
                  >
                    {m === "Debit" ? "💳 Debit" : m === "Cash" ? "💵 Cash" : "📱 QRIS"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-semibold mb-3">Ringkasan Keranjang</h4>
              {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground rounded-xl bg-muted p-4">Belum ada produk dipilih. Tambahkan dari katalog di atas ⬆️</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                  {cart.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 p-3">
                      <img src={c.image} alt="" className="w-12 h-12 rounded-lg object-cover" />
                      <div className="flex-1 text-sm">
                        <div className="font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{c.qty} x {rupiah(c.price)}</div>
                      </div>
                      <div className="font-semibold text-sm">{rupiah(c.qty * c.price)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <aside className="rounded-3xl p-6 shadow-[var(--shadow-glow)] text-white sticky top-24 h-fit" style={{ background: "var(--gradient-hero)" }}>
            <div className="text-sm opacity-90">Total Pesanan</div>
            <div className="text-4xl font-extrabold mt-1">{rupiah(total)}</div>
            <div className="text-sm opacity-90 mt-1">{totalQty} pcs · {payment}</div>
            <button
              onClick={sendOrder}
              className="mt-6 w-full rounded-2xl bg-white text-primary font-bold py-4 hover:scale-[1.02] transition shadow-lg"
            >
              💬 Kirim ke WhatsApp Admin
            </button>
            <p className="text-xs opacity-80 mt-3 text-center">Nomor Admin: 0856-9583-7177</p>
          </aside>
        </div>
      </section>

      {/* Tracking */}
      <section id="lacak" className="py-20 bg-muted/40">
        <div className="max-w-4xl mx-auto px-5">
          <SectionTitle eyebrow="Tracking Pengiriman" title="Lacak Status Pesanan" desc="Masukkan Order ID kamu (format: FBxxxxxxxx)." />

          <div className="mt-10 rounded-3xl bg-card border border-border p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                placeholder="Contoh: FB12345678"
                className="flex-1 rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
              />
              <button onClick={trackOrder} className="rounded-xl px-6 py-3 font-semibold text-white shadow-[var(--shadow-soft)]" style={{ background: "var(--gradient-hero)" }}>
                🔍 Lacak
              </button>
            </div>

            {trackResult && (
              <div className="mt-6">
                <div className="text-sm text-muted-foreground">Order <span className="font-mono font-bold text-foreground">{trackResult.id}</span></div>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {["Diterima", "Dikemas", "Dikirim", "Sampai"].map((s, i) => {
                    const active = i < trackResult.step;
                    return (
                      <div key={s} className="text-center">
                        <div className={`mx-auto w-10 h-10 rounded-full grid place-items-center font-bold transition ${active ? "text-white shadow-[var(--shadow-soft)]" : "bg-muted text-muted-foreground"}`} style={active ? { background: "var(--gradient-hero)" } : {}}>
                          {active ? "✓" : i + 1}
                        </div>
                        <div className="text-xs mt-2 font-medium">{s}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 rounded-xl p-4 text-center font-semibold" style={{ background: "color-mix(in oklab, var(--primary) 10%, white)", color: "var(--primary)" }}>
                  Status: {trackResult.status}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section id="ulasan" className="max-w-7xl mx-auto px-5 py-20">
        <SectionTitle eyebrow="Testimoni" title="Ulasan Pembeli" desc="Bagikan pengalamanmu tentang kualitas, pelayanan, atau pengiriman." />

        <div className="mt-10 grid lg:grid-cols-[380px,1fr] gap-8">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] h-fit">
            <h4 className="font-bold mb-4">Tulis Ulasan</h4>
            <Field label="Nama"><input value={rvName} onChange={(e) => setRvName(e.target.value)} className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:ring-2 focus:ring-ring" /></Field>
            <div className="mt-3">
              <label className="text-sm font-semibold">Kategori</label>
              <div className="mt-2 flex gap-2">
                {["Kualitas", "Pelayanan", "Pengiriman"].map((c) => (
                  <button key={c} onClick={() => setRvCat(c)} className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${rvCat === c ? "bg-primary text-primary-foreground border-primary" : "border-border bg-background hover:bg-muted"}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <label className="text-sm font-semibold">Rating</label>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRvRating(s)} className={`text-2xl transition ${s <= rvRating ? "" : "grayscale opacity-30"}`}>⭐</button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <label className="text-sm font-semibold">Ulasan</label>
              <textarea value={rvText} onChange={(e) => setRvText(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:ring-2 focus:ring-ring resize-none" />
            </div>
            <button onClick={submitReview} className="mt-4 w-full rounded-xl font-semibold text-white py-3 shadow-[var(--shadow-soft)]" style={{ background: "var(--gradient-hero)" }}>
              Kirim Ulasan
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 content-start">
            {reviews.length === 0 && (
              <div className="sm:col-span-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
                Belum ada ulasan. Jadilah yang pertama! ⭐
              </div>
            )}
            {reviews.map((r, i) => (
              <div key={i} className="rounded-2xl bg-card border border-border p-5 shadow-[var(--shadow-card)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full grid place-items-center text-white font-bold" style={{ background: "var(--gradient-hero)" }}>
                      {r.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{r.name}</div>
                      <div className="text-xs text-muted-foreground">{r.at} · {r.category}</div>
                    </div>
                  </div>
                  <div className="text-sm">{"⭐".repeat(r.rating)}</div>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 bg-card">
        <div className="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg grid place-items-center text-white" style={{ background: "var(--gradient-hero)" }}>🧊</span>
            <span className="font-bold text-foreground">FrozenBite</span> © {new Date().getFullYear()}
          </div>
          <div>Admin WA: <a className="font-semibold text-primary" href={`https://wa.me/${WA_NUMBER}`}>0856-9583-7177</a></div>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
  return (
    <div className="max-w-2xl">
      <div className="text-xs font-bold uppercase tracking-widest text-primary">{eyebrow}</div>
      <h2 className="mt-2 text-3xl md:text-4xl font-extrabold tracking-tight">{title}</h2>
      <p className="mt-3 text-muted-foreground">{desc}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-semibold">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function QtyControl({
  value,
  onDec,
  onInc,
  onChange,
  onKeyDown,
}: {
  value: number;
  onDec: () => void;
  onInc: () => void;
  onChange: (v: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="mt-4 flex items-center justify-between rounded-xl bg-muted p-1">
      <button
        onClick={onDec}
        disabled={value <= 0}
        aria-label="Kurangi"
        className="w-9 h-9 rounded-lg bg-card border border-border font-bold text-lg disabled:opacity-40 transition hover:bg-background"
      >
        −
      </button>
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="w-full text-center bg-transparent font-bold outline-none"
        aria-label="Jumlah"
      />
      <button
        onClick={onInc}
        disabled={value >= 100}
        aria-label="Tambah"
        className="w-9 h-9 rounded-lg text-white font-bold text-lg disabled:opacity-40 transition"
        style={{ background: "var(--gradient-hero)" }}
      >
        +
      </button>
    </div>
  );
}

function hashCode(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return h;
}
