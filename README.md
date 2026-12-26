# Kozel (Козёл) — 4-Player Russian Card Game

A cross-platform **Android, iOS, and Web** mobile card game built with **React Native (Expo + TypeScript)** implementing classic **4-player 2v2 Kozel (Козёл)**.

## Features

- **Authentic 8-Card 2v2 Kozel Rules**:
  - 32-card deck, 120 total card points (`A=11`, `10=10`, `K=4`, `Q=3`, `J=2`, `9/8/7/6=0`).
  - **Configurable Highest Trump**: Toggle between **♣7 («Кочерга»)** and **♣6 («Шаха»)** in Settings.
  - **Exact 30 / 90 Rule Toggle**: Choose whether scoring exactly 30 gives `+4` penalty (strict `>30`) or `+2` penalty (`30` is safe).
  - **Catch ♣Q Rule**: Toggle instant `+4` penalty when the top trump (`♣7`/`♣6`) catches an opposing `♣Q` in the same trick.
  - **60 : 60 «Яйца» (Eggs)** carryover bonus and penalty race to **12 points**.
- **Rotating Trump Selection & 3 Reveal Styles**:
  - **Round 1**: Whoever holds **♣J («трефовый валет»)** chooses the first trump suit and leads.
  - **Round 2+**: Trump chooser rotates clockwise and picks 1 of 3 methods (AI picks **95% / 2.5% / 2.5%**):
    1. **Open Top Card**: Flip top card — if not J/Q, its suit is trump; otherwise flip another (3 consecutive J/Q triggers a redeal).
    2. **3 Cards Blind**: Deal 3 cards to the chooser, who picks any trump suit before dealing the rest.
    3. **Four Table Cards**: Sequentially flip 1 open card and deal 7 cards to each player clockwise; the 4 open cards decide the trump suit.
- **Customizable Appearance & AI Difficulty**:
  - **3 Card Styles**: Classic Ivory, Russian Atlas («Атласная»), Modern 4-Color High-Contrast.
  - **4 Card Backs**: Royal Crimson, Imperial Navy, Forest Emerald, Velvet Noir.
  - **3 AI Difficulty Levels**: Easy, Medium (partnership-aware), and Hard (full card counting).
- **Responsive Phone & Tablet Layout**:
  - Auto-scales across compact phones (including **Android 11 / API 30** down to Android 7.0 / API 24), modern phones, and tablets in portrait & landscape.
- **Bilingual UI**: Instant **Русский / English** toggle + built-in visual Rules guide.

## Getting Started

```bash
npm install
npm test
npm run typecheck
npm start
```

## Building an Android APK

Supported on **Android 7.0+ (API 24+)**, including **Android 11 (API 30)** and tablets.

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleDebug
```
