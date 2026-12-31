import { addDays, formatDate, inr } from "../../shared/format.ts";
import { RULES, type TONES } from "./config.ts";
import { count, notCovered, type Bill, type Buyer, type Firm, type Language, type State } from "./logic.ts";

export type Tone = (typeof TONES)[number];
type Texts = Record<"soon" | "Gentle" | "Clear" | "Firm" | "brokenGentle" | "brokenClear" | "brokenFirm" | "promised" | "problem" | "check" | "asked" | "law", string>;

/** Words in brackets are filled in by the app. */
const TEXTS: Record<Language, Texts> = {
  English: {
    soon: "Bill [BILL] for [AMOUNT] is due on [DUE]. Please tell us if you need anything from us before then.",
    Gentle: "A small reminder about bill [BILL]. [AMOUNT] was due on [DUE]. When can we expect the payment?",
    Clear: "Bill [BILL] for [AMOUNT] is now [LATE] past its due date of [DUE]. Please tell us today which date you will pay.",
    Firm: "Bill [BILL] is [LATE] overdue, and [AMOUNT] is still unpaid. Please pay the full amount by [DEADLINE], or call us today to settle this.",
    brokenGentle: "We had noted your payment for bill [BILL] by [PROMISED], but [AMOUNT] hasn't reached us yet. Could you check and tell us the new date?",
    brokenClear: "You had promised to pay bill [BILL] by [PROMISED]. [AMOUNT] is still unpaid. Please tell us today when you will pay.",
    brokenFirm: "Payment for bill [BILL] was promised by [PROMISED] and hasn't come. Please pay [AMOUNT] in full by [DEADLINE], or call us today to settle this.",
    promised: "Thank you. We have noted your payment for bill [BILL] by [PROMISED].",
    problem: "Thank you for telling us about the problem with bill [BILL]. We will check it and get back to you.",
    check: "Thank you. Please send us the payment reference (UTR) for bill [BILL], and we will check it with our bank.",
    asked: "Thank you for telling us. Please give us a date for the [AMOUNT] due on bill [BILL]. Two parts are also fine, with a date for each.",
    law: "We are a registered small business, so the law allows interest on payments after the due date.",
  },
  Hindi: {
    soon: "बिल [BILL] के [AMOUNT] का भुगतान [DUE] तक करना है। उससे पहले हमसे कुछ चाहिए हो तो कृपया बताएं।",
    Gentle: "बिल [BILL] के बारे में एक छोटा सा रिमाइंडर। [AMOUNT] का भुगतान [DUE] तक होना था। भुगतान कब तक हो पाएगा?",
    Clear: "बिल [BILL] के [AMOUNT] का भुगतान [DUE] तक होना था और अब [LATE] की देरी हो चुकी है। कृपया आज ही भुगतान की तारीख बताएं।",
    Firm: "बिल [BILL] के भुगतान में [LATE] की देरी हो चुकी है और [AMOUNT] अभी भी बाकी है। कृपया [DEADLINE] तक पूरा भुगतान करें, या आज ही हमसे फ़ोन पर बात करें।",
    brokenGentle: "हमने बिल [BILL] का भुगतान [PROMISED] तक नोट किया था, लेकिन [AMOUNT] अभी तक हमें नहीं मिला है। कृपया देखकर नई तारीख बताएं।",
    brokenClear: "आपने बिल [BILL] का भुगतान [PROMISED] तक करने को कहा था। [AMOUNT] अभी भी बाकी है। कृपया आज ही बताएं कि भुगतान कब होगा।",
    brokenFirm: "बिल [BILL] का भुगतान [PROMISED] तक करने का वादा था, लेकिन भुगतान नहीं आया। कृपया [DEADLINE] तक पूरे [AMOUNT] का भुगतान करें, या आज ही हमसे फ़ोन पर बात करें।",
    promised: "धन्यवाद। हमने बिल [BILL] का भुगतान [PROMISED] तक नोट कर लिया है।",
    problem: "बिल [BILL] की समस्या बताने के लिए धन्यवाद। हम इसे देखकर आपको बताएंगे।",
    check: "धन्यवाद। कृपया बिल [BILL] के भुगतान का रेफरेंस नंबर (UTR) भेजें, हम अपने बैंक में देख लेंगे।",
    asked: "बताने के लिए धन्यवाद। कृपया बिल [BILL] के बाकी [AMOUNT] के लिए एक तारीख बताएं। दो हिस्सों में भी चलेगा, बस दोनों की तारीख बता दें।",
    law: "हम एक पंजीकृत लघु उद्यम हैं, इसलिए कानून के अनुसार देय तारीख के बाद के भुगतान पर ब्याज लग सकता है।",
  },
  Bengali: {
    soon: "বিল [BILL]-এর [AMOUNT] পেমেন্টের শেষ তারিখ [DUE]। তার আগে আমাদের থেকে কিছু দরকার হলে জানাবেন।",
    Gentle: "বিল [BILL] নিয়ে ছোট্ট একটা রিমাইন্ডার। [AMOUNT] পেমেন্টের শেষ তারিখ ছিল [DUE]। পেমেন্ট কবে নাগাদ পেতে পারি?",
    Clear: "বিল [BILL]-এর [AMOUNT] পেমেন্টের শেষ তারিখ ছিল [DUE], এখন [LATE] দেরি হয়ে গেছে। দয়া করে আজই জানান কোন তারিখে পেমেন্ট করবেন।",
    Firm: "বিল [BILL]-এর পেমেন্টে [LATE] দেরি হয়েছে এবং [AMOUNT] এখনও বাকি। দয়া করে [DEADLINE]-এর মধ্যে পুরো টাকা মিটিয়ে দিন, অথবা আজই আমাদের ফোন করুন।",
    brokenGentle: "বিল [BILL]-এর পেমেন্ট [PROMISED]-এর মধ্যে আসবে বলে আমরা লিখে রেখেছিলাম, কিন্তু [AMOUNT] এখনও পাইনি। একটু দেখে নতুন তারিখটা জানাবেন?",
    brokenClear: "আপনি বলেছিলেন বিল [BILL]-এর পেমেন্ট [PROMISED]-এর মধ্যে করবেন। [AMOUNT] এখনও বাকি। কবে পেমেন্ট করবেন, দয়া করে আজই জানান।",
    brokenFirm: "বিল [BILL]-এর পেমেন্ট [PROMISED]-এর মধ্যে করার কথা ছিল, কিন্তু আসেনি। দয়া করে [DEADLINE]-এর মধ্যে পুরো [AMOUNT] মিটিয়ে দিন, অথবা আজই আমাদের ফোন করুন।",
    promised: "ধন্যবাদ। বিল [BILL]-এর পেমেন্ট [PROMISED]-এর মধ্যে পাব বলে লিখে রাখলাম।",
    problem: "বিল [BILL]-এর সমস্যাটা জানানোর জন্য ধন্যবাদ। আমরা দেখে আপনাকে জানাচ্ছি।",
    check: "ধন্যবাদ। দয়া করে বিল [BILL]-এর পেমেন্টের রেফারেন্স নম্বর (UTR) পাঠান, আমরা ব্যাঙ্কে মিলিয়ে নেব।",
    asked: "জানানোর জন্য ধন্যবাদ। বিল [BILL]-এর বাকি [AMOUNT]-এর জন্য দয়া করে একটা তারিখ দিন। দুই ভাগেও দিতে পারেন, দুটো তারিখই জানাবেন।",
    law: "আমরা একটি নথিভুক্ত ক্ষুদ্র ব্যবসা, তাই আইন অনুযায়ী শেষ তারিখের পরের পেমেন্টে সুদ ধরা যায়।",
  },
};

const HELLO: Record<Language, (name: string) => string> = {
  English: (name) => `Hello ${name},`,
  Hindi: (name) => `नमस्ते ${name} जी,`,
  Bengali: (name) => `নমস্কার ${name},`,
};
const DAYS: Record<Language, (n: number) => string> = { English: (n) => count(n, "day"), Hindi: (n) => `${n} दिन`, Bengali: (n) => `${n} দিন` };

export type Letter = { bill: Bill; buyer: Buyer; firm: Firm; state: State; from: string; today: string };

/** Fills in the bill's facts, or gives null when a needed one is missing. */
function fill(text: string, { bill, state, today }: Letter, language: Language): string | null {
  const facts: Record<string, string> = {
    BILL: bill.no, AMOUNT: inr(state.owed), DUE: state.due.on && formatDate(state.due.on), LATE: state.late > 0 ? DAYS[language](state.late) : "",
    PROMISED: state.promise ? formatDate(state.promise.by) : "", DEADLINE: formatDate(addDays(today, RULES.deadline)),
  };
  let missing = false;
  const filled = text.replace(/\[([A-Z]+)\]/g, (_, name: string) => {
    if (!facts[name]) missing = true;
    return facts[name] ?? "";
  });
  return missing ? null : filled;
}

const wrap = (letter: Letter, language: Language, body: string) => `${HELLO[language](letter.buyer.contact)}\n${body}\n${letter.from}`;

/** Which ready-made messages suit a bill now. "Reply" answers what the buyer said last. */
export function choices(state: State): ("Reply" | Tone)[] {
  if (["promised", "problem", "check", "soon", "early"].includes(state.kind)) return ["Reply"];
  return [...(state.asked ? (["Reply"] as const) : []), "Gentle", "Clear", ...(state.late >= RULES.firm || state.kind === "broken" ? (["Firm"] as const) : [])];
}

export function readyMade(letter: Letter, choice: "Reply" | Tone, language: Language): string {
  const { state, firm, bill } = letter;
  const texts = TEXTS[language];
  let body: string;
  if (choice === "Reply") body = texts[state.kind === "promised" || state.kind === "problem" || state.kind === "check" ? state.kind : state.asked ? "asked" : "soon"];
  else body = texts[state.kind === "broken" ? (`broken${choice}` as const) : choice];
  // A promise can be broken before the due date, or while no due date is running. Then the law has nothing to say yet.
  if (choice === "Firm" && state.late > 0 && !notCovered(firm, bill)) body += ` ${texts.law}`;
  return wrap(letter, language, fill(body, letter, language) ?? "");
}

// The AI is told not to write any of these. This catches it when it does.
const THREATS = /\b(legal|law|lawyer|advocate|court|police|notice|penalty|interest|blacklist|stop (the )?suppl|kanoon|vakil|adalat|byaj)|क़?ानून|वकील|अदालत|कोर्ट|पुलिस|नोटिस|ब्याज|जुर्माना|আইন|উকিল|আদালত|কোর্ট|পুলিশ|নোটিশ|সুদ|জরিমানা/iu;
const RECEIVED = /\b(have|has|we) (been )?(received|got)\b|payment received|mil gaya|मिल गया|मिल गई|मिल चुक|পেয়েছি|পেয়ে গেছি/iu;

const BILL: Record<Language, string> = { English: "Bill", Hindi: "बिल", Bengali: "বিল" };

/** The AI's wording with the bill added by the app, or null when it can't be trusted. */
export function suggested(letter: Letter, words: string, language: Language): string | null {
  const text = words.trim();
  if (!text || text.length > 400 || /\p{Nd}|[[\]{}<>₹]|https?:|www\./u.test(text) || THREATS.test(text) || RECEIVED.test(text)) return null;
  // Hindi or Bengali typed in English letters gets an English greeting.
  const script = /[ऀ-৿]/.test(text) ? language : "English";
  return wrap(letter, script, `${text}\n${BILL[script]} ${letter.bill.no}, ${inr(letter.state.owed)}`);
}
