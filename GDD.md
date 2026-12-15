# Game Design Document (GDD)
## Astral Division: Chaos Card Duel

---

### 1. High Concept & Vision
**Astral Division: Chaos Card Duel** adalah game web **4v4 Tactical Squad Card Battler** berbasis giliran (*turn-based*) dengan mekanik **Shared Chaos Deck**. Tanpa eksplorasi world map atau grinding RPG panjang—pemain langsung terjun ke atas meja duel gelap bergaya **modern cyber-occult** (*neon sigils, obsidian slate, glitch telemetry, dan astral runes*).

- **Platform:** Web Browser (React + Vite + Tailwind CSS + Lucide Icons)
- **Mode:** Player vs AI (4v4 Squad Duel)
- **Durasi Match:** Cepat & taktis (5–10 menit per duel)
- **Core Hook:** Kedua kubu berbagi **1 Shared Chaos Deck** yang sama. Setiap kartu aksi bisa berupa buff taktis, debuff mematikan, atau efek **Absurd Chaotic** yang membalikkan kondisi papan secara drastis.

---

### 2. Core Gameplay Loop
1. **Squad Draft / Setup (4v4):**
   - Pemain memilih 4 unit karakter dari 11 roster utama (8 unit *Astral Division* + 3 anomali *Another Dimension*); AI memilih 4 unit secara acak dari kandidat sisanya.
   - Masing-masing unit ditempatkan pada 4 slot formasi (Slot 1–4) di sisi meja duel masing-masing.
2. **Turn Start & Draw:**
   - Kedua sisi mendapat **3 Action Points (AP)** per giliran (dapat dimodifikasi efek kartu seperti *Tax Fraud*).
   - Kartu ditarik dari **Shared Action & Chaos Deck** hingga batas tangan (*hand limit*, misal 5 kartu).
3. **Tactical Action Phase:**
   - Pemain dan AI memainkan kartu Buff, Debuff, atau Chaos dari tangan dengan membayar biaya **AP** (1–2 AP).
   - **Ultimate Gauge (0–100%)** terisi dari aksi kartu, serangan, dan damage yang diterima. Saat mencapai 100%, karakter dapat mengaktifkan **Ultimate** mereka.
4. **Clash Phase (Auto-Resolve by Speed):**
   - Seluruh unit yang masih hidup dan tidak terkena status *Lockdown / Mugen Binding* menyerang berdasarkan urutan **Speed** (tertinggi ke terendah).
   - Modifikator pasif, shield, taunt (*Taunt Beacon*), pantulan (*Mirror Ward* / *Rihan* / *Damian*), serta serangan ganda (*Astral Acceleration*) diselesaikan secara berurutan.
5. **End-Turn Resolution:**
   - Efek *Damage over Time* seperti **Spirit Sickness** (15% Max HP selama 2 ronde) terpicu.
   - Durasi status berkurang, giliran berpindah atau lanjut ke ronde berikutnya.
6. **Victory Condition:**
   - Sisi pertama yang mengalahkan seluruh 4 unit lawan memenangkan duel.

---

### 3. Sistem Elemen & Atribut Unit
Empat elemen utama dalam *Astral Division*:
- **PUR (Purity / Sanctuary):** Pertahanan, shield, heal, dan eksekusi suci.
- **ARC (Arcane / Seal):** Kontrol ruang, penyegelan, dan manipulasi status.
- **TEC (Tactical / SHOE Tech):** Efisiensi AP, serangan presisi, AoE teknologi, dan tempo kartu.
- **ABY (Abyss / Ouroboros):** Skala kekuatan dari kekacauan, lifesteal, dan serangan balik.

Atribut setiap unit karakter:
- `maxHp`: Kapasitas HP maksimum
- `baseAtk`: Nilai serangan dasar pada fase Clash
- `speed`: Penentu urutan serang saat fase Clash
- `shield`: Lapisan pelindung sementara sebelum HP berkurang
- `ultimateGauge`: 0–100% (siap dilepas pada 100%)
- `passiveDesc`: Efek pasif unik yang aktif otomatis sesuai kondisi pemicunya
- `ultimate`: Jurus pamungkas unik saat Gauge penuh

---

### 4. Roster Karakter Utama (11 Unit)
Pemain dan AI masing-masing membawa 4 unit ke arena (`src/data/characters.js`):

| ID | Nama | Gelar | Asal | Elemen | HP / ATK / SPD | Pasif | Ultimate |
|---|---|---|---|---|---|---|---|
| `riku-mugen` | Riku Mugen | Ouroboros Sovereign | Astral Division | ABY | 1180 / 185 / 112 | +20% ATK tiap kali kartu Chaos dimainkan di arena | **Eclipse Verdict** — Damage besar ke 1 target + membakar 1 kartu di tangan lawan |
| `hannah` | Hannah | Astral Architect | Astral Division | TEC | 1060 / 170 / 120 | Mengurangi biaya AP kartu Buff pertama tiap giliran sebesar 1 | **Orbital SHOE Barrage** — Damage AoE ke seluruh kartu karakter lawan |
| `rihan` | Rihan | Keeper of Seals | Astral Division | ARC | 1120 / 165 / 124 | Saat terkena Debuff, 50% peluang memantulkannya kembali | **Spatial Lockdown** — Menyegel 2 kartu karakter lawan selama 1 giliran |
| `arthur` | Arthur | Valkyrie Bastion | Astral Division | PUR | 1380 / 150 / 96 | Mengalihkan 30% damage yang diterima rekan sebelahnya ke dirinya sendiri | **Unbreakable Rampart** — Memberi Shield tebal ke seluruh tim |
| `laura` | Laura | Banner of Sanctuary | Astral Division | PUR | 1200 / 155 / 116 | Memulihkan HP rekan terendah tiap kali kartu Buff digunakan | **Sacred Standard** — Heal besar seluruh tim + hapus semua Debuff |
| `kaito` | Kaito | First-Gen Exorcist | Astral Division | PUR | 1020 / 210 / 128 | +35% damage ke target dengan HP di bawah 50% | **Crimson Horizon** — Eksekusi target tunggal |
| `reina` | Reina | SHOE Squad Commander | Astral Division | TEC | 1080 / 190 / 132 | Menarik 1 kartu tambahan jika berhasil mengalahkan kartu lawan | **Dual-Mode Suppression** — Damage ke 2 target + turunkan ATK mereka |
| `damian` | Damian | Ex-Opposition Elder | Astral Division | ABY | 1240 / 175 / 104 | Membalas 40% damage tiap kali diserang | **Fallen Bloodward** — Serap HP dari seluruh kartu lawan |
| `gojo` | Gojo Satoru | The Honored Anomaly | Another Dimension | ARC | 2900 / 310 / 132 | **Infinity Barrier** — Kebal Debuff pertama tiap giliran & -35% single-target damage, tapi tidak bisa ditarget Buff sekutu | **Hollow Purple** — Abaikan 100% DEF & Shield ke 1 target + buang 1 kartu tangan lawan |
| `sukuna` | Ryomen Sukuna | King of Curses | Another Dimension | ABY | 3150 / 340 / 126 | **Malevolent Ego** — Tebas 1 target acak tiap kartu Chaos dimainkan +15% ATK per unit gugur | **Malevolent Shrine** — Serangan AoE 3-hit ke seluruh lawan + Spirit Sickness 2 giliran |
| `mahoraga` | Mahoraga | The Adaptive Calamity | Another Dimension | ABY | 3800 / 270 / 112 | **Wheel of Adaptation** — Simpan `adaptedElements` & `adaptedDebuffs`; serangan elemen sama berkurang 50% & kebal debuff sama | **Sword of Extermination** — Damage besar ke 1 target (+60% vs ABY/COR) + pulihkan 35% Max HP diri |

---

### 5. Shared Action & Chaos Deck (18 Jenis Kartu)
Semua pemain menarik kartu dari dek bersama (`src/data/cards.js`). Maksimal **3 AP** per giliran (normal).

#### A. BUFF (Biru / Emas — Target Sekutu)
1. **SHOE Overclock** (1 AP): +60% ATK di giliran ini, tapi HP berkurang 10% setelah menyerang.
2. **Aegis Seal** (1 AP): Beri Shield sebesar 25% Max HP.
3. **Purifying Flame** (1 AP): Hapus semua Debuff & pulihkan 20% HP.
4. **Astral Acceleration** (2 AP): Karakter ini menyerang 2x di fase Clash.
5. **Mirror Ward** (2 AP): Pantulkan kartu Debuff berikutnya kembali ke lawan.
6. **Emergency Energy** (1 AP): Isi +50% Ultimate Gauge karakter ini.

#### B. DEBUFF (Merah / Ungu — Target Lawan)
7. **Mugen Binding** (1 AP): Target tidak bisa menyerang pada Clash giliran ini.
8. **Armor Fracture** (1 AP): Target menerima +40% damage tambahan.
9. **Spirit Sickness** (1 AP): Racun yang mengurangi 15% Max HP tiap akhir giliran selama 2 ronde.
10. **Parasite Tether** (2 AP): Semua Heal yang diterima target ini dialihkan ke karaktermu dengan HP terendah.
11. **Contract Nullifier** (2 AP): Hapus semua Buff & Shield pada target, serta kurangi Ultimate Gauge-nya 30%.
12. **Taunt Beacon** (1 AP): Paksa seluruh serangan timmu fokus menghantam target ini.

#### C. ABSURD CHAOTIC EFFECT (Pelangi / Glitch — Efek Liar Pengubah Papan)
13. **Soul Swap / Identity Theft** (2 AP): Tukar persentase HP saat ini antara 1 karaktermu dengan 1 karakter lawan!
14. **Purgatory Roulette** (1 AP): Lempar kutukan acak—1 dari 8 kartu karakter di arena (bisa timmu atau lawan) langsung terkena 45% Max HP True Damage!
15. **Uno Reverse: Hand Swap** (2 AP): Tukar seluruh kartu di tanganmu dengan kartu di tangan lawan sekarang juga!
16. **Tax Fraud** (1 AP): Curi 2 AP milik lawan untuk giliranmu berikutnya, tapi acak ulang semua kartu di tanganmu.
17. **Limbo Shuffle** (2 AP): Acak ulang posisi & distribusi total HP seluruh karakter di kedua sisi papan!
18. **Double or Nothing** (1 AP): 50% peluang menggandakan seluruh Buff di timmu, 50% peluang malah menghapusnya.

---

### 6. Arsitektur Folder Proyek
```
e:\AstralDivision\
├── GDD.md                  # Game Design Document
├── index.html              # Entry HTML (dark cyber-occult styling)
├── vite.config.js          # Vite + React + Tailwind v4 plugin
├── package.json
└── src/
    ├── main.jsx            # Entry point React
    ├── App.jsx             # Root shell / preview setup
    ├── index.css           # Tailwind CSS + cyber-occult theme tokens
    ├── data/
    │   ├── characters.js   # Database 8 karakter utama
    │   └── cards.js        # Database 18 kartu Action & Chaos
    ├── engine/             # Logika duel, AI, Clash & efek kartu (tahap berikutnya)
    └── components/         # Komponen UI meja duel & kartu (tahap berikutnya)
```
