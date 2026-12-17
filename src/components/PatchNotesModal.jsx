import { createPortal } from 'react-dom';
import { FileText, Sparkles, X } from 'lucide-react';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';

const TAG_STYLES = {
  NEW: 'border-[#5B8FB9]/45 bg-[#5B8FB9]/15 text-[#5B8FB9]',
  BALANCE: 'border-[#C8A97E]/45 bg-[#C8A97E]/15 text-[#C8A97E]',
  SYSTEM: 'border-[#6BA384]/45 bg-[#6BA384]/15 text-[#6BA384]',
  'UI/UX': 'border-white/[0.15] bg-[#23262E] text-[#ECEEF2]',
};

const PATCH_NOTES = [
  {
    version: 'v1.5',
    title: 'Tactical Effect Cards & Procedural Audio Engine',
    badge: 'LATEST',
    summary:
      'Penambahan 4 Kartu Efek Taktis baru ke dalam deck pertempuran (didukung kecerdasan AI & Codex), serta perombakan total mesin suara prosedural berbasis Web Audio API (src/lib/sfx.js) tanpa gelombang square/sawtooth mentah.',
    items: [
      {
        tag: 'NEW',
        text: '4 Kartu Efek / Command Cards baru berdesain Soft Matte Tactical di Action Deck & Codex: Astral Overclock (1 AP: +2 Astral Energy & tarik +1 kartu), Ouroboros Ward (1 AP: Shield tim & hapus 1 Debuff dari sekutu HP terendah), Sunder Protocol (2 AP: -50% Shield musuh, 320 damage langsung & -35% DEF selama 2 giliran), dan Soul Resonance (2 AP: Heal seluruh tim & +25% Ultimate Gauge sekutu energi tertinggi).',
      },
      {
        tag: 'SYSTEM',
        text: 'Enemy AI kini mengenali dan mengevaluasi kondisi penggunaan keempat Kartu Efek Taktis secara cerdas (energi rendah, status debuff tim, atau Shield musuh tinggi), serta terintegrasi penuh di PvP Realtime.',
      },
      {
        tag: 'UI/UX',
        text: 'Procedural Tactical Web Audio Sound Engine (src/lib/sfx.js): klik mekanis soft-matte 18ms, gesekan kartu taktil drag & drop, SFX unik per kartu efek, sub-bass rift Ultimate & attack slash, harmonic swell Gacha S-Rank reveal, notifikasi chat, serta kontrol Sound On / Mute global yang tersimpan di localStorage.',
      },
    ],
  },
  {
    version: 'v1.4',
    title: 'Cosmetic Shop, Christmas Skins & Profile Showcase',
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

export const LATEST_PATCH_VERSION = 'v1.5';
export const PATCH_NOTES_SEEN_KEY = 'astral_division_patch_seen_v1_5';

export default function PatchNotesModal({ isOpen, onClose }) {
  useBodyScrollLock(isOpen);
  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[var(--accent-gold)]">
                Riwayat Pembaruan
              </p>
              <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
                Patch Notes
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
            className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.97]"
            aria-label="Tutup Patch Notes"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[var(--bg-canvas)] p-5">
          {PATCH_NOTES.map((patch, idx) => (
            <article
              key={patch.version}
              style={{ '--stagger-i': idx }}
              className="animate-stagger-item rounded-[4px] bg-[var(--bg-surface)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-[3px] px-2 py-0.5 text-[12px] font-bold tabular-nums ${
                      idx === 0
                        ? 'bg-[#C8A97E] text-[#111317]'
                        : 'bg-[var(--bg-canvas)] text-[var(--accent-astral)]'
                    }`}
                  >
                    {patch.version}
                  </span>
                  <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                    {patch.title}
                  </h3>
                </div>
                {patch.badge && (
                  <span className="inline-flex items-center gap-1 rounded-[3px] bg-[var(--accent-astral)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-astral)]">
                    <Sparkles className="h-3 w-3" />
                    {patch.badge}
                  </span>
                )}
              </div>

              <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {patch.summary}
              </p>

              <ul className="mt-3 space-y-2">
                {patch.items.map((item, itemIdx) => (
                  <li
                    key={`${patch.version}-${itemIdx}`}
                    className="flex items-start gap-2.5 rounded-[4px] bg-[var(--bg-canvas)] p-3 text-[13px] leading-relaxed text-[var(--text-primary)]"
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold ${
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
    </div>,
    document.body
  );
}
