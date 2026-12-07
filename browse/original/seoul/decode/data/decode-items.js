/* Hand-authored decode-cards — v0, Identity & access cluster (8 cards).
 * No build pipeline yet: a handful of hand-authored cards don't need one. If
 * the count grows, move authoring to markdown+frontmatter and generate this
 * file (see ../../../korea-web-decoder/CONCEPT.md §6).
 *
 * `ac` accent: magenta = system/meta · red = blocker · green = fix ·
 * blue/purple = an auth method · orange = a timing constraint.
 * `confidence`: explicit (well-documented) | inferred.
 * `chain` (optional) renders the dependency diagram (hub only).
 * `steps` render "Your move" — {do:…} = directive, {if:…, then:…} = branch.
 * `sources` (optional) = [{label,url}] — links to verify time-sensitive bits
 * at the authoritative source. We link/disclaim/omit volatile facts; we never
 * ask the reader (or the owner) to be the live fact-checker.
 * Fact-checked 2026-05-24. */

window.DECODE_DATA = {
  items: [
    {
      id: "bonin-hub",
      glyph: "🔑",
      korean: "본인인증",
      title: "Why does every Korean site demand 본인인증?",
      layer: "the stack",
      ac: "#ca27b2",
      teaser: "It's not a login. It's the site asking a Korean phone carrier to vouch that this government ID is really you.",
      mechanism: "Korean services answer “are you really you?” by leaning on one thing: a phone number tied to your government ID (for you, your 외국인등록번호). When you bought a Korean SIM registered to your ARC, the carrier already proved your identity — so every bank, shop and government portal just piggybacks on that check instead of running its own. It's a whole trust layer built on the assumption that everyone was born into the resident-registration system. Nobody designed foreigners out on purpose; they just never designed you in.",
      chain: [
        { k: "외국인등록번호 (ARC)", g: "who you are, on file" },
        { k: "a SIM tied to your ARC", g: "the carrier vouches for you" },
        { k: "본인인증 / PASS", g: "the check almost every site runs" },
        { k: "everything else", g: "banking · 정부24 · checkout · fintech" }
      ],
      heuristic: "Read every 본인인증 / 본인확인 wall as the same question: “can a Korean carrier vouch this ID is you?” Almost everything downstream depends on it. Solve the identity layer once and most walls quietly fall over.",
      steps: [
        { if: "no ARC yet (first ~90 days)", then: "You're mostly locked out of this path — wait for the ARC, then start the chain. See the pre-ARC card." },
        { do: "Once you have the ARC, get a SIM registered to it (a postpaid 후불 line is the safe default)." },
        { do: "Fix problems top-down: if a step higher in the chain is missing, everything below it keeps failing." }
      ],
      contacts: "Seoul Global Center (English help desk) · Immigration Contact Center 1345 (press for English)",
      sources: [{ label: "gov.kr — services for foreigners", url: "https://www.gov.kr/portal/foreigner/en" }],
      related: ["The page rejects my foreign number", "Getting a SIM that passes"],
      lastVerified: "2026-05-24",
      confidence: "explicit"
    },
    {
      id: "pre-arc-window",
      glyph: "🆕",
      korean: "외국인등록 신청 중",
      title: "I don't have my ARC yet — what can I even do?",
      layer: "ARC",
      ac: "#f29028",
      teaser: "In the gap before your ARC arrives, most of the identity stack is simply closed — so plan around it, don't fight it.",
      mechanism: "Almost everything downstream needs your 외국인등록번호 (ARC): a SIM registered to it, a bank account, 본인인증 itself. You must apply within 90 days of arrival, and the physical card typically takes 2–4 weeks after that — but 6–8+ weeks at semester-start peaks (March, September). Until it lands you don't have that number, so the walls aren't “broken,” they're just not openable yet.",
      heuristic: "Before the ARC, assume the full stack is closed. Don't burn time fighting 본인인증 walls — do the things that don't need it, and queue the rest for when the card lands.",
      steps: [
        { do: "Apply within your first couple of weeks — at peak season (Mar/Sep) the card can take 6–8 weeks and run you past the 90-day mark. Book through Hi Korea." },
        { do: "Meanwhile lean on cash, a passport-registered prepaid SIM for calls/data, and foreign cards where they're taken at point of entry." },
        { if: "you need an online service urgently", then: "Check whether a passport-only path exists (rare) — most will simply require the ARC first." },
        { do: "Once the physical card arrives you can add a mobile ARC (launched 2025) — but it's just a digital ID, it doesn't unlock anything the physical card doesn't." }
      ],
      contacts: "Immigration Contact Center 1345 · Hi Korea (ARC applications)",
      sources: [
        { label: "Hi Korea (immigration / ARC)", url: "https://www.hikorea.go.kr" },
        { label: "gov.kr — services for foreigners", url: "https://www.gov.kr/portal/foreigner/en" }
      ],
      related: ["Why every site wants 본인인증", "Getting a SIM that passes"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "sim-that-passes",
      glyph: "📶",
      korean: "외국인 개통 (ARC)",
      title: "Getting a Korean SIM that actually passes 본인인증",
      layer: "SIM",
      ac: "#2da854",
      teaser: "Not all SIMs are equal: the line has to be registered to your ARC — a passport/tourist SIM won't pass.",
      mechanism: "본인인증 checks that a line is registered to you in the carrier database — specifically, to your ARC. A passport-registered tourist or prepaid SIM isn't, so it's fine for calls but fails identity verification. A line tied to your ARC is what the check looks for: a postpaid (후불) contract always qualifies, and an ARC-registered budget MVNO (알뜰폰) line usually does too — as long as that carrier supports foreigner 본인인증.",
      heuristic: "Registered only to a passport (tourist SIM)? It won't pass 본인인증 — full stop. Registered to your ARC — postpaid or a budget MVNO — it usually will; just confirm your MVNO supports foreigner verification first.",
      steps: [
        { do: "At the counter, bring your passport + ARC and ask for a line registered to your ARC (a postpaid 후불 line is the safe default)." },
        { if: "you want a cheaper budget MVNO (알뜰폰) line", then: "Fine — just confirm that carrier supports foreigner 본인인증 before committing; not all do." },
        { do: "Make the romanized name on the contract match your ARC exactly — mismatches break verification later." }
      ],
      contacts: "Major carriers' foreigner desks (SKT / KT / LG U+) · Seoul Global Center",
      related: ["Why every site wants 본인인증", "The page rejects my foreign number", "Verification fails and I can't tell why"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "foreign-number-rejected",
      glyph: "📵",
      korean: "휴대폰 본인인증",
      title: "The page rejects my foreign number at verification",
      layer: "본인인증",
      ac: "#c83737",
      teaser: "Your number isn't “wrong” — it just can't be checked against Korea's identity database, so it bounces.",
      mechanism: "The verification step (often a 휴대폰 본인인증 button) asks for a Korean carrier, your name, birthdate and number, then texts a code. A foreign number can't be cross-checked against the resident/ARC database behind the scenes, so it's refused — or it takes the number but fails when your name doesn't match the carrier's record exactly.",
      heuristic: "If a wall wants 휴대폰 인증, it wants a Korean line registered to your ID. A foreign SIM, a friend's phone, or a prepaid tourist SIM will almost always fail — don't keep retrying, fix the SIM.",
      steps: [
        { do: "Use a SIM registered to your ARC, in your own name, with the romanized name matching exactly." },
        { if: "휴대폰 인증 still won't go through", then: "Some services accept a certificate-based (인증서) check instead — see related." },
        { if: "your name looks mismatched across ARC / carrier / bank", then: "Fix the romanization — it's a common silent cause of failure." }
      ],
      contacts: "Your carrier's foreigner desk · Seoul Global Center · Immigration 1345",
      related: ["Why every site wants 본인인증", "Getting a SIM that passes", "It demands a certificate I don't have"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "pass-app",
      glyph: "📱",
      korean: "PASS 인증",
      title: "It wants the PASS app — what is that?",
      layer: "본인인증",
      ac: "#5b8def",
      teaser: "PASS is the carriers' identity app — a one-tap shortcut through 본인인증, not a separate hurdle.",
      mechanism: "PASS is an app from the three carriers (SKT / KT / LG U+) that holds your verified identity and answers 본인인증 prompts with a PIN or fingerprint, instead of you re-typing details and waiting for an SMS every time. Sites increasingly offer “PASS 인증” as the quick path. It works for foreigners — but only once your line is registered to your ARC (the same prerequisite as everything else).",
      heuristic: "PASS is a convenience layer over the 본인인증 you already need — not a new gate. If your SIM passes verification, PASS works; if it doesn't, PASS won't rescue you.",
      steps: [
        { do: "Install PASS (your carrier's app, or the unified one) and register with the line in your own name + ARC — a passport-only tourist SIM can't register." },
        { if: "registration is rejected", then: "The block is upstream — your SIM↔ARC link, not PASS. Fix that first → see the SIM card." },
        { do: "Then choose “PASS 인증” at verification walls for a one-tap pass instead of the SMS dance." }
      ],
      contacts: "Your carrier's foreigner desk (SKT / KT / LG U+) · Seoul Global Center",
      related: ["Why every site wants 본인인증", "The page rejects my foreign number"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "certificate",
      glyph: "📜",
      korean: "공동·금융인증서",
      title: "It demands a certificate (공동/금융인증서) I don't have",
      layer: "인증서",
      ac: "#7c4dd6",
      teaser: "A certificate is a signed credential you obtain once — Korea's answer to “prove it's really you” for banking and government.",
      mechanism: "Before passwords-everywhere, Korea verified high-stakes actions (bank transfers, taxes, gov filings) with a digital certificate — a file that proves your identity. It was the ActiveX-era 공인인증서; today it's the 공동인증서 / 금융인증서, issued through your bank app, PASS or KakaoCert. The 금융인증서 is cloud-stored and works across devices; the 공동인증서 is the older format — broader legacy-site support, but a more painful renewal. Either way it isn't a username/password you make up — it's a credential you get first, then use to sign actions.",
      heuristic: "If a site asks for an 인증서, you're doing a banking- or government-grade action. You can't improvise one on the spot — you fetch it from your bank or PASS, then come back.",
      steps: [
        { do: "Issue a 금융인증서 or 공동인증서 via your Korean bank's app or PASS — this needs a working 본인인증 first." },
        { if: "you have no Korean bank account yet", then: "You can't get one — open an account first (verify which banks admit foreigners on their own page → see related)." },
        { do: "Prefer the 금융인증서 — cloud-stored, device-agnostic, and simpler to renew than the older 공동인증서." }
      ],
      contacts: "Your bank's foreigner / English line · Seoul Global Center",
      related: ["Why every site wants 본인인증", "Will this service even let a foreigner in?"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "name-mismatch",
      glyph: "🔤",
      korean: "이름 불일치",
      title: "Verification fails and I can't tell why",
      layer: "본인인증",
      ac: "#c83737",
      teaser: "If your romanized name isn't identical across ARC, carrier and bank, 본인인증 fails silently.",
      mechanism: "Your identity is matched by exact string, not by “is this the same person.” A middle name dropped here, a space or hyphen there, a long name truncated to fit a character-limited field (often 20, sometimes fewer) — and the systems stop agreeing you're you. The failure is silent: the wall just says “verification failed,” never “your name has a space the bank's record doesn't.”",
      heuristic: "When verification fails for no obvious reason, suspect the name before anything else. Make ARC = carrier = bank, character for character.",
      steps: [
        { do: "Write down exactly how your name appears on your ARC — that's the canonical spelling everything else must match." },
        { do: "Opening a SIM or bank account, watch them type your name; insist on the identical form (spaces, hyphens, order)." },
        { if: "your name is longer than a field allows", then: "Ask how they truncated it, and reuse that exact truncation everywhere else." }
      ],
      contacts: "The branch that created the record (carrier/bank) · Seoul Global Center",
      related: ["The page rejects my foreign number", "Getting a SIM that passes"],
      lastVerified: "2026-05-24",
      confidence: "inferred"
    },
    {
      id: "will-it-let-you-in",
      glyph: "🏦",
      korean: "외국인 가입 가능?",
      title: "Will this service even let a foreigner in?",
      layer: "the stack",
      ac: "#ca27b2",
      teaser: "Before you fight a signup, learn to read whether it's open to you at all — then verify at the source, not from a list that goes stale.",
      mechanism: "Whether a given bank, app or shop admits foreigners shifts constantly — rules change, reforms land, some fintech adds a foreigner flow this quarter. So instead of trusting any fixed list (including this one), the durable skill is reading the signals a service gives off, then confirming on its own page.",
      heuristic: "Three tells: (1) is there a 외국인 / English signup path at all? (2) does it hinge on 본인인증 — i.e. need your Korean-SIM identity? (3) does a foreign card fail at the verification step, not just card entry? If all three are hostile, it isn't you doing it wrong — it isn't open yet.",
      steps: [
        { do: "Look for a 외국인 (foreigner) or English signup option — its presence is the single strongest tell." },
        { do: "Assume it needs 본인인증; if your SIM/ARC stack is solid, most general services are open to you — you're eligible far more often than you'd guess." },
        { if: "you need the answer for a specific service today", then: "Check that service's own foreigner / help page — that's the only current source. Don't trust a static list, ours included." }
      ],
      contacts: "The service's own English / foreigner support · Seoul Global Center",
      sources: [{ label: "gov.kr — services for foreigners", url: "https://www.gov.kr/portal/foreigner/en" }],
      related: ["Why every site wants 본인인증", "It demands a certificate I don't have"],
      lastVerified: "2026-05-24",
      confidence: "explicit"
    }
  ]
};
