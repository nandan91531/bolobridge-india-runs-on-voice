# BoloBridge — Last-100m Voice Bridge for Indian Food Delivery

Built for **Scaler × Wispr Flow: India Runs on Voice**.

BoloBridge removes the language barrier during the most frustrating part of food delivery in Indian cities — the last 100 metres outside apartments, gated communities, and tech parks. Delivery partners and customers can speak naturally in their own language and hear immediate, verified spoken translations in the other person's language, with zero typing and zero phone number exposure.

## Supported Languages (Extensible Registry)
- **Hindi** (`hi` / `hi-IN`) — including Hinglish & Bhojpuri-friendly code-mixed phrases
- **Kannada** (`kn` / `kn-IN`)
- **Tamil** (`ta` / `ta-IN`)
- **Telugu** (`te` / `te-IN`)
- **Malayalam** (`ml` / `ml-IN`)
- **English (India)** (`en` / `en-IN`)

Adding another Indian language (e.g., Marathi, Bengali, Gujarati, Odia, Punjabi) only requires appending a descriptor in `shared/languages.js` and adding phrase entries in `shared/shortcuts.js`.

## Key Features Implemented
- **Voice-First Bidirectional Conversation**: Tap-to-speak Web Speech recognition (`hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `ml-IN`, `en-IN`) paired with real-time WebSocket room sync and auto-spoken audio replies.
- **Traffic-Noise & Clarity Guardrails**:
  - Measures ambient mic noise floor via Web Audio API (`echoCancellation`, `noiseSuppression`, `autoGainControl`).
  - Strips speech disfluencies (`umm`, `actually`, stuttered words) and normalizes spoken numbers (`gate do` → `gate 2`).
  - Asks the speaker to **Confirm or Repeat** when speech confidence is low in loud traffic or when numbers look ambiguous (`Gate 3 ya 13?`), instead of blindly sending a wrong gate or OTP.
- **Pinned Delivery Details**: Automatically extracts and pins **Gate #, Tower/Block, Flat/Apt, Floor, Landmarks, and Delivery OTP** to the top context bar.
- **All 8 One-Tap Rider Voice Shortcuts** (+ 4 Customer quick replies) translated across all 6 languages with Romanized pronunciation.
- **3-Tier Resilient Translation Pipeline**:
  1. Instant Shortcut Phrasebook
  2. Optional LLM (`GEMINI_API_KEY`) or Live Entity-Locked Web Translation
  3. Offline Indian Delivery NLU + Compositional Translator (works even with zero internet or API keys)
- **Privacy by Design**: Ephemeral room codes (`ORD-4021`) and masked IDs (`Partner #R21 ↔ Customer #C40`) — no phone numbers are stored or displayed.
- **Graceful Fallbacks**: Keyboard/text fallback when mic permission is denied or unsupported, plus offline banner and audio playback fallback.

## Running with Docker (One Command)

No `.env` file or secret API keys are required — BoloBridge starts out-of-the-box with its built-in translation and offline Indian delivery NLU pipeline.

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Chrome or Edge.

- Copy `.env.example` to `.env` only if you want to set optional keys such as `GEMINI_API_KEY`.
- **Live Hosted Demo:** https://bolobridge-india-runs-on-voice.vercel.app

## Running Locally

```bash
npm install
npm run build
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge.
- Use **Split Bridge** to test Rider ↔ Customer side-by-side on one screen.
- Click **Pair Phone** (or open `http://localhost:3000/?room=4021&role=customer` in a second tab) to test two-device live voice sync.
- Optional: set `GEMINI_API_KEY` for LLM-powered nuanced code-mixed translations.

## Running Tests

```bash
npm test
```
