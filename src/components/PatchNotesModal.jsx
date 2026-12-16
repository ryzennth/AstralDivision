import { FileText, Sparkles, X } from 'lucide-react';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';

const TAG_STYLES = {
  NEW: 'border-[#5B8FB9]/45 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  BALANCE: 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]',
  SYSTEM: 'border-[#6BA384]/45 bg-[#6BA384]/15 text-[#6BA384]',
  'UI/UX': 'border-white/[0.15] bg-[#23262E] text-[#ECEEF2]',
};

const PATCH_NOTES = [
  {
    version: 'v1.4',
    title: 'Cosmetic Shop, Christmas Skins & Profile Showcase',
    badge: 'LATEST',
    summary:
      'Hadirnya Cosmetic Boutique dengan batch perdana Date A Live: Silent Night Christmas Edition, kustomisasi Player Profile (Avatar, Banner, 4-Slot Pajangan), serta History duel & summon.',
    items: [
      {
        tag: 'NEW',
        text: 'Boutique Shop Kosmetik & 4 Alt Skin Date A Live: Silent Night / Christmas Edition (Kurumi Crimson Noel Nightmare, Mio Starlight Snow Sovereign, Origami Frost Angel Metatron, Tohka Astral Holiday Princess) lengkap dengan preview Split 1:1 & 16:9.',
      },
      {
        tag: 'NEW',
        text: 'Player Profile Showcase: kustomisasi Avatar (1:1), Banner (16:9), dan 4 slot pajangan karakter favorit (sinkron dengan Alt Skin aktif), serta mode View-Only saat melihat profil teman di Friend List.',
      },
      {
        tag: 'SYSTEM',
        text: 'Tab History otomatis mencatat 20 riwayat duel terakhir (Match History) dan 50 tarikan gacha terbaru (Summon History), beserta fitur In-Game PvP Chat & Friend Direct Chat.',
      },
    ],
  },
  {
    version: 'v1.3',
    title: 'Astral Reinforcements & Social Update',
    summary:
      'Penambahan 4 karakter OG baru, kembalinya banner & karakter Date A Live, mode banner Permanent Pre-Release, serta fitur sosial Friend List & Patch Notes.',
    items: [
      {
        tag: 'NEW',
        text: 'Menambahkan 4 Karakter OG baru: Han (S-Limited OG — Pasif balikkan Chaos Card negatif 50% & Ultimate Terminalia isolasi 1 ronde), Aileen (S-Standard — Benediction of Dawn & Covenant of Purity), Karin (S-Standard — Astral Resonance +1 Energy & Overdrive Relay), dan Ryan (S-Standard — Vanguard’s Resolve & Cataclysmic Cleave).',
      },
      {
        tag: 'NEW',
        text: 'Perilisan kembali seluruh 4 karakter Date A Live (Kurumi, Mio, Origami, Tohka) beserta Limited Banner Date A Live dan Limited Banner Han.',
      },
      {
        tag: 'SYSTEM',
        text: 'Penghapusan batas waktu 40 hari pada banner menjadi PERMANENT // PRE-RELEASE hingga patch full release, dengan Hard Pity 90 & Rate Off/On tetap tersinkron antar Limited Banner.',
      },
      {
        tag: 'NEW',
        text: 'Rilis sistem Friend List, Friend Request berbasis Supabase (Tantang PvP, Requests masuk/keluar, Cari Pemain) dengan notifikasi langsung, serta modal riwayat Patch Notes.',
      },
    ],
  },
  {
    version: 'v1.2',
    title: 'Exorcist x Sorcerer & Gacha System',
    summary:
      'Peluncuran sistem ekonomi Dual Currency, Gacha Banner dengan Pity 90, Dummy Top-Up, dan Event Quest kolaborasi.',
    items: [
      {
        tag: 'NEW',
        text: 'Implementasi sistem Gacha dengan Hard Pity 90 dan mekanik 50/50 Rate Off → Rate On pada Limited Banner.',
      },
      {
        tag: 'SYSTEM',
        text: 'Dual Currency (Astral Shard & Astral Prism) dengan reward kemenangan duel PvP +35% lebih besar (135 Shard vs 100 Shard AI), Paid Ticket (+5% S-Rank rate), dan Dummy Top-Up instan.',
      },
      {
        tag: 'UI/UX',
        text: 'Penambahan menu Summon terintegrasi, Deck Builder Lock dengan label sumber perolehan, dan Event Quest gratis Mahoraga.',
      },
    ],
  },
  {
    version: 'v1.1',
    title: 'Tactical Overhaul & Balance Patch',
    summary:
      'Penyeimbangan stat karakter utama, aturan ronde Chaos Card bertahap, perombakan Soft Matte Tactical UI, Panduan/Codex, serta sistem kartu kipas.',
    items: [
      {
        tag: 'BALANCE',
        text: 'Rework Mahoraga (HP 4500, ATK 125, kebal debuff berulang ke-2+, Ultimate Sword of Extermination mencuri 100% Shield target), penyesuaian HP Gojo (1900 + pasif peluang per ronde) & Sukuna (2650), buff +700 HP seluruh 8 OG awal, serta penyesuaian stat Kurumi.',
      },
      {
        tag: 'SYSTEM',
        text: 'Aturan kemunculan Chaos Card bertahap mulai Ronde 2 (Ronde 1: 0 kartu, Ronde 2: 1 kartu, Ronde 3+: 2–3 kartu) yang sinkron antara VS AI & PvP, serta perbaikan auto-dismiss banner Chaos.',
      },
      {
        tag: 'UI/UX',
        text: 'Perombakan Soft Matte Tactical Minimalist UI, penambahan Menu Panduan & Codex (3 tab), serta sistem Fanned Card Hand & Drag-to-Table di arena duel.',
      },
    ],
  },
  {
    version: 'v1.0',
    title: 'Initial Release',
    summary:
      'Peluncuran inti permainan Astral Division: Chaos Card Duel dengan dukungan web dan Android.',
    items: [
      {
        tag: 'NEW',
        text: 'Duel taktis 4v4 Turn-Based (Fase Aksi AP + Fase Clash berbasis SPD), Ultimate Cut-in sinematik 2.6 detik, serta Shared Chaos Card Deck.',
      },
      {
        tag: 'SYSTEM',
        text: 'Mode Solo VS AI (Normal & Hard), PvP Realtime lintas perangkat menggunakan Kode Room Supabase, dan integrasi Capacitor Android (Immersive StatusBar & Haptics).',
      },
    ],
  },
];

export const LATEST_PATCH_VERSION = 'v1.4';
export const PATCH_NOTES_SEEN_KEY = 'astral_division_patch_seen_v1_4';

export default function PatchNotesModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 backdrop-blur-xs sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#23262E] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#1A1C21] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#C8A97E]/40 bg-[#C8A97E]/10 text-[#C8A97E]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
                Archive Pembaruan
              </p>
              <h2 className="font-display text-lg font-bold text-[#ECEEF2]">
                Patch Notes · Astral Division
              </h2>
            </div>
          </div>

          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onClose();
            }}
            className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-2 text-[#9499A6] transition hover:text-[#ECEEF2]"
            aria-label="Tutup Patch Notes"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#121316] p-4 sm:p-5">
          {PATCH_NOTES.map((patch, idx) => (
            <article
              key={patch.version}
              className={`rounded-[4px] border p-4 ${
                idx === 0
                  ? 'border-[#C8A97E]/45 bg-[#1A1C21]'
                  : 'border-white/[0.08] bg-[#1A1C21]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-[2px] px-2 py-0.5 font-mono text-xs font-bold ${
                      idx === 0
                        ? 'bg-[#C8A97E] text-[#121316]'
                        : 'border border-white/[0.08] bg-[#121316] text-[#5B8FB9]'
                    }`}
                  >
                    {patch.version}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#ECEEF2] sm:text-lg">
                    {patch.title}
                  </h3>
                </div>
                {patch.badge && (
                  <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#5B8FB9]/45 bg-[#5B8FB9]/15 px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#5B8FB9]">
                    <Sparkles className="h-3 w-3" />
                    {patch.badge}
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#9499A6]">
                {patch.summary}
              </p>

              <ul className="mt-3 space-y-2">
                {patch.items.map((item, itemIdx) => (
                  <li
                    key={`${patch.version}-${itemIdx}`}
                    className="flex items-start gap-2 rounded-[4px] border border-white/[0.06] bg-[#121316] p-2.5 text-xs leading-relaxed text-[#ECEEF2]"
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                        TAG_STYLES[item.tag] || TAG_STYLES.SYSTEM
                      }`}
                    >
                      {item.tag}
                    </span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
