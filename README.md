# Kozel (Козёл) — 4-Player Russian Card Game

A cross-platform **Android, iOS, and Web** mobile card game built with **React Native (Expo + TypeScript)** implementing classic **4-player 2v2 Kozel (Козёл)** with **♣7 («Кочерга» / «Шамок»)** as the highest trump.

## Features

- **Authentic 8-Card 2v2 Kozel Rules**:
  - 32-card deck (`7` through `A`), 120 total card points (`A=11`, `10=10`, `K=4`, `Q=3`, `J=2`, `9/8/7=0`).
  - **14 Trumps** ranked strictly: `♣7 (Кочерга) > ♣Q > ♠Q > ♥Q > ♦Q > ♣J > ♠J > ♥J > ♦J > ♣A > ♣10 > ♣K > ♣9 > ♣8`.
  - Strict follow-suit rules (Queens, Jacks, and ♣7 always belong to the trump suit).
  - Classic **♣7 catches opposing ♣Q** instant +4 penalty rule (configurable in Settings).
  - Authentic penalty scoring to 12 (**Козёл**):
    - `31–59` pts: `+2` penalty
    - `1–30` pts: `+4` penalty
    - `0` tricks («всухую»): `+6` penalty
    - `60 : 60` tie («Яйца» / Eggs): `0` now, `+2` carries over to the next round's loser.
- **Partnership-Aware AI Bots**:
  - 3 smart AI bots (Partner across from you + 2 opponents) that fatten tricks when partner is winning, protect `♣Q` while `♣7` is unseen, and hunt opposing `♣Q` with `♣7`.
- **Responsive Phone & Tablet Layout**:
  - Dynamically scales card sizes, hand fan overlap, trick slots, and typography across compact phones (including **Android 11 / API 30** and older down to Android 7.0 / API 24), modern phones, and tablets in portrait or landscape.
- **Bilingual UI**: Instant **Русский / English** toggle + built-in visual Rules & Trump Order guide.

## Getting Started

```bash
npm install

# Run unit tests (game engine, rules & AI match simulation)
npm test

# Type-check TypeScript
npm run typecheck

# Start Expo dev server (Android, iOS via Expo Go, or Web)
npm start
npm run android
npm run ios
npm run web
```

## Building an Android APK

Supported on **Android 7.0+ (API 24+)**, including **Android 11 (API 30)** and newer tablets/phones.

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleDebug
```
