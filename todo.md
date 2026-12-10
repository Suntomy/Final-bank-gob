# Global Pilgrim Ecosystem — Build Plan

## 1. Foundation
- [x] Copy owner portrait + TIN certificate into `assets/`
- [x] Create `todo.md`
- [x] Write `css/styles.css` (design system: navy/gold, responsive, print)

## 2. Core Engine (pure browser JS — no Node, no Monnify)
- [x] `js/core.js` — store, seed data, utils, double-entry ledger, COA
- [x] `js/auth.js` — Google Identity + real TOTP (Web Crypto) + intrusion alarm
- [x] `js/notify.js` — Termii SMS + EmailJS alert engine

## 3. Banking Component (complete)
- [x] Accounts (10-digit), multi-currency sub-wallets
- [x] Transfers: internal / NIBSS-NUBAN / SWIFT-IBAN-SEPA
- [x] Full bank directories (CBN, NIP, MFB/PSB, correspondent banks)
- [x] Deposit + payment methods incl. Nova Bank card 5078860000000007476
- [x] Approvals queue (every inbound payment approved before credit)
- [x] Admin: freeze / credit / debit / create account / ledger view

## 4. Trading
- [x] MT4 / MT5 / Max terminal selector
- [x] Human-sense 6-second momentum robot (auto buy/sell, profit sweep, 24/7)
- [x] Manual / Auto / Robot modes, instant close, scheduled close
- [x] Trading API Integration Manager (all providers + add-more room)

## 5. Crypto + Mining
- [x] Wallet generate, folders, $100 admin credit per wallet
- [x] Send / receive / convert crypto↔cash↔bank↔wallet

## 6. Security Terminal
- [x] HD camera feed, snapshot, playback
- [x] Live map (Leaflet/OSM), device/OS/IP/network/geo
- [x] Voice read-out, zoom, live search, TOTP gate, intrusion alarm

## 7. Media & Search Window Manager
- [x] Draggable/resizable windows: TV, Radio, Movie Box, Calls, Search, AdSense

## 8. Pages
- [x] Master cover (Google + TOTP)
- [x] Module cover pages
- [x] Registration (KYC uploads, 5MB)
- [x] Customer dashboard
- [x] Administrator dashboard

## 9. PWA + Delivery
- [x] `manifest.json`, `sw.js`, `robots.txt`, `sitemap.xml`
- [x] `index.html` shell
- [x] Test in browser, deploy, deliver
