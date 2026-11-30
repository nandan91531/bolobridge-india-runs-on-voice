# BoloBridge - 2:30 YouTube Demo Video Script
**Target Duration:** ~2 minutes 30 seconds (under 3-minute hackathon limit)
**Live App:** https://bolobridge-india-runs-on-voice.vercel.app
**GitHub Repo:** https://github.com/nandan91531/bolobridge-india-runs-on-voice

---

## [0:00 - 0:25] Hook & The Real Problem
**On Screen:**
- Title card: **BoloBridge - Last-100m Voice Bridge for Food Delivery** (*Scaler x Wispr Flow: India Runs on Voice*)
- Problem visual: Migrant delivery rider outside an apartment gate in Bengaluru vs Kannada-speaking customer.

**Narration:**
> "Every night across Indian cities like Bengaluru, Chennai, and Hyderabad, millions of food delivery orders hit a wall in the final 100 metres. A migrant rider who speaks Hindi reaches the apartment road, but the customer or security guard speaks only Kannada, Tamil, or Telugu. Repeated phone calls fail, typing into translate apps on a scooter in traffic is unsafe, and both sides end up exposing personal phone numbers. That's why we built **BoloBridge** - a voice-first communication bridge so riders and customers can talk naturally in their own language."

---

## [0:25 - 0:55] Live Product Tour & Split Bridge Demo
**On Screen:**
- Live app at `https://bolobridge-india-runs-on-voice.vercel.app`
- Show language selector (`Hindi`, `Kannada`, `Tamil`, `Telugu`, `Malayalam`, `English`) + **Test Voice** button.
- Run the **Bengaluru: Hindi Rider <-> Kannada Customer** live scenario.
- Highlight the Rider message, Kannada translation + Romanized pronunciation, and Customer's Kannada reply translated back to Hindi.

**Narration:**
> "Here is BoloBridge running live. It supports six Indian languages out of the box - Hindi, Kannada, Tamil, Telugu, Malayalam, and English - with an extensible registry for more. Imagine a Hindi-speaking rider arriving outside a Bengaluru apartment. The rider taps Speak and says: *'Main gate par hoon, aap kahan hain?'* BoloBridge translates and speaks it aloud to the customer in Kannada. The customer replies in Kannada: *'Back gate hattira banni, Block B Flat 304'*, and the rider hears it back in Hindi. Every message shows both the translated script and Romanized pronunciation so anyone can verify what was communicated."

---

## [0:55 - 1:25] One-Tap Voice Shortcuts & Pinned Critical Details
**On Screen:**
- Show the **Pinned Verified Details Bar** at the top (`[Main gate]`, `[Back gate]`, `[Block B]`, `[Flat 304]`, `[OTP 4829]`).
- Click Rider **One-Tap Spoken Shortcuts** (*"Which gate should I use?"*, *"I'm outside."*, *"Please come downstairs."*).

**Narration:**
> "Notice the top bar: BoloBridge automatically extracts critical handoff details - Gate numbers, Tower or Block, Flat number, and 4-digit OTPs - and pins them at the top so nobody forgets them mid-delivery. For noisy streets or quick updates while riding, we built eight one-tap spoken shortcuts like *'I'm outside'*, *'Which gate should I use?'*, and *'Please come downstairs'* - one tap translates and speaks it in the customer's chosen language."

---

## [1:25 - 1:55] Traffic Noise Guardrail & Real-World Reliability
**On Screen:**
- Trigger **Traffic Noise: Low-Confidence Gate Confirmation** scenario (`"Bhaiya gate 3 ya 13 pe aana hai? Tower B?"`).
- Show the amber **Confirm Before Sending** banner where the speaker can edit or re-speak before sending.
- Show **High-Contrast Sunlight Mode** toggle and Keyboard/Text fallback.

**Narration:**
> "Real deliveries don't happen in a quiet studio. If street traffic noise lowers speech confidence or a number sounds ambiguous - like *'Gate 3 ya 13?'* - BoloBridge pauses and asks the speaker to confirm or edit before sending, instead of delivering a wrong gate number. It also includes a High-Contrast Sunlight Mode for outdoor visibility, plus instant text and shortcut fallbacks if microphone permissions are blocked or connectivity drops."

---

## [1:55 - 2:20] Two-Phone Privacy Bridge & Engineering Resilience
**On Screen:**
- Switch to **Rider View (`?room=4021&role=rider`)** and **Customer View (`?role=customer`)** side-by-side.
- Highlight `Private Bridge • No Phone # Shared` + role-isolated audio (`Auto-speaks Customer replies only` / `Auto-speaks Delivery Partner messages only`).
- Show quick architecture slide: 3-tier translation (Shortcuts -> Optional LLM/Web -> Offline Delivery NLU) + `docker compose up --build`.

**Narration:**
> "Privacy is built in: clicking Pair Phone creates a masked room link with zero phone numbers shared. Rider mode plays only the customer's replies, and Customer mode plays only the rider's messages in their selected language - even if they switch languages mid-chat. Under the hood, a three-tier translation pipeline combines instant shortcuts, free web translation, and an offline Indian delivery NLU fallback, so the app runs out-of-the-box via Docker with zero paid API keys."

---

## [2:20 - 2:32] Closing
**On Screen:**
- Final summary card with Live URL, GitHub URL, and `India Runs on Voice`.

**Narration:**
> "BoloBridge turns the hardest 100 metres of food delivery into a 20-second voice handoff - helping delivery partners across India work faster without language barriers. Thank you!"
