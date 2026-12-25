# Golu Brothers Trading Company (गोलू ब्रदर्स ट्रेडिंग कंपनी)

Online building material storefront & installable mobile web app (PWA) for **Golu Brothers Trading Company**, Vill. & Post Urdauli, District Sitapur, Uttar Pradesh.

- **Live Website / App URL:** https://amitresearchscholar2025-cyber.github.io/golu-brothers-trading/

## Features / विशेषताएँ
- **Hindi & English Toggle (`EN | हिन्दी`)** across the entire site, catalog, calculator, checkout, invoices & admin panel
- **Building Materials Catalog:** TMT Sariya (`8mm / 10mm / 12mm / 16mm`), Cement (`PPC / OPC 43 / OPC 53`), Crushed Stone Gitti (`20mm / 10mm`), Red River Sand (Maurang), Fine Plaster Sand (Balu), Awwal Red Bricks, and Binding Wire
- **Live Daily Rate Ticker** synced instantly with the Admin Panel
- **Construction Material Calculator:** RCC Slab / Roof (छत ढलाई) and Brick Wall (ईंट की दीवार) estimators with one-click Add to Cart
- **Cart & Dual Payment Modes:** Cash on Delivery (COD) + Online / UPI (QR Code, Copy UPI ID, Open UPI App, UTR entry) + Direct WhatsApp Order
- **Private Order Tracking & Printable Invoice:** Customers must enter **both** their exact Order ID and registered 10-digit mobile number to view their order status or print/save their bill PDF (includes a Clear / Hide button for shared phones)
- **Shop Owner Admin Panel** (Demo PIN: `1234`): Update daily rates, stock status, add/delete products, manage order & payment statuses, and configure shop phone, WhatsApp number, UPI ID & delivery charges
- **Installable Mobile App (PWA):** Includes `manifest.json`, offline service worker (`sw.js`), app icons & mobile bottom navigation

## How to Install as a Phone App (फोन में ऐप कैसे बनाएं)
1. Open the live URL in **Chrome** on Android.
2. Tap **Install App** (or Chrome menu `⋮` → **Add to Home screen**).
3. To generate an Android `.apk` / Play Store `.aab` file, paste the live URL into [PWABuilder](https://www.pwabuilder.com/) → **Package for Stores → Android**.

## Customization / नोट
- Currently runs client-side with browser `localStorage` and demo contact values (`9876543210`, `golubrothers@upi`).
- Update your real phone, WhatsApp number, merchant UPI ID, and Admin PIN inside **Admin → Shop Settings**.
- To share live orders and rates across all customer phones, connect a cloud backend such as Firebase / Google Cloud Firestore.
