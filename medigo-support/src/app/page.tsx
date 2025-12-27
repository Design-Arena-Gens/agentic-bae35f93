"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";

type Sender = "bot" | "user";

type Message = {
  id: string;
  sender: Sender;
  text: string;
};

type ConversationStep =
  | "medicine"
  | "store"
  | "prescription"
  | "location"
  | "landmark"
  | "complete";

type OrderDetails = {
  medicine?: string;
  store?: string;
  prescriptionUploaded?: boolean;
  prescriptionRequired?: boolean;
  location?: string;
  landmark?: string;
};

type ProcessResult = {
  responses: string[];
  order: OrderDetails;
  step: ConversationStep;
  showUpload: boolean;
};

const STORE_SUGGESTIONS = [
  "CityCare Pharmacy – Connaught Place (2 km)",
  "HealthFirst Medicos – Karol Bagh (3 km)",
  "GreenLeaf Chemists – Patel Nagar (2.5 km)",
];

const WELCOME_MESSAGE = `🙏 Hello & Namaste! Medigo Medical Delivery Express में आपका स्वागत है.
मैं आपकी मदद के लिए यहाँ हूँ。

You can order medicines and medical products easily —
📍 From your preferred local medical store  
🕒 Fast & safe delivery  
💊 100% genuine medicines  

Please बताइए, आपको कौन-सी medicine चाहिए?
और क्या आप बताना चाहेंगे कि medicine किस medical store से लेनी है?
If you’re not sure, I can suggest nearby medical stores.

अगर prescription है तो आप यहाँ upload कर सकते हैं.
Delivery या charges से जुड़ा कोई भी सवाल हो, बेहिचक पूछिए.

Medigo Medical Delivery Express – आपकी सेहत, हमारी ज़िम्मेदारी ❤️`;

const DELIVERY_RESPONSE =
  "Delivery usually 30-90 minutes me ho jaati hai, exact time location aur store ke distance par depend karta hai.";

const CHARGES_RESPONSE =
  "Delivery charges distance, selected medical store aur order value par depend karte hain. Rider dispatch se pehle exact cost confirm karega.";

const HUMAN_SUPPORT_RESPONSE =
  "Main abhi aapka request senior human support tak forward kar rahi hoon. Thoda sa wait kijiye, koi representative aapse directly connect karega.";

function createBotMessage(text: string): Message {
  return {
    id: `${Date.now()}-${Math.random()}`,
    sender: "bot",
    text,
  };
}

function createUserMessage(text: string): Message {
  return {
    id: `${Date.now()}-${Math.random()}`,
    sender: "user",
    text,
  };
}

function processUserInput(
  rawInput: string,
  order: OrderDetails,
  step: ConversationStep,
  showUpload: boolean,
): ProcessResult {
  const input = rawInput.trim();
  const lower = input.toLowerCase();

  const responses: string[] = [];
  const updatedOrder: OrderDetails = { ...order };
  let nextStep: ConversationStep = step;
  let nextShowUpload = showUpload;

  const askedDelivery =
    lower.includes("delivery time") ||
    lower.includes("kitna time") ||
    lower.includes("time lagega") ||
    lower.includes("kab tak") ||
    lower.includes("time lag") ||
    lower.includes("jaldi") ||
    lower.includes("eta");

  const askedCharges =
    lower.includes("charge") ||
    lower.includes("delivery fee") ||
    lower.includes("kitna lagega") ||
    lower.includes("cost") ||
    lower.includes("fees");

  const wantsHuman =
    lower.includes("human") ||
    lower.includes("representative") ||
    lower.includes("agent") ||
    lower.includes("call me") ||
    lower.includes("phone pe") ||
    lower.includes("senior");

  if (wantsHuman) {
    responses.push(HUMAN_SUPPORT_RESPONSE);
    nextStep = "complete";
  }

  if (askedDelivery) {
    responses.push(DELIVERY_RESPONSE);
  }

  if (askedCharges) {
    responses.push(CHARGES_RESPONSE);
  }

  if (!input) {
    responses.push("Koi chhota sa message bhej dijiye, main turant madad karti hoon.");
    return {
      responses,
      order: updatedOrder,
      step: nextStep,
      showUpload: nextShowUpload,
    };
  }

  const thankful = lower.includes("thank");
  const greetings =
    lower.includes("hi") ||
    lower.includes("hello") ||
    lower.includes("namaste") ||
    lower.includes("hey") ||
    lower.includes("morning") ||
    lower.includes("afternoon");

  if (thankful) {
    responses.push("Bahut shukriya! Main hamesha help ke liye yahin hoon.");
  }

  if (greetings && step === "medicine") {
    responses.push("Namaste! Bas batayein, aapko kaunsi medicine chahiye?");
    return {
      responses,
      order: updatedOrder,
      step: nextStep,
      showUpload: nextShowUpload,
    };
  }

  const genericMedicinePhrases = [
    "i need medicine",
    "need medicine",
    "medicine chahiye",
    "dawa chahiye",
    "dawai chahiye",
    "mujhe medicine chahiye",
    "mujhe dawa chahiye",
    "medicine please",
    "dava chahiye",
  ];

  const wantsStoreSuggestions = [
    "any store",
    "any medical store",
    "koi bhi store",
    "koi bhi medical store",
    "koi bhi chemist",
    "nearest store",
    "nearby store",
    "not sure",
    "pata nahi",
    "dont know",
    "don't know",
  ].some((phrase) => lower.includes(phrase));

  const wantsPrescriptionInfo = lower.includes("prescription");

  switch (step) {
    case "medicine": {
      const isGeneric = genericMedicinePhrases.some((phrase) => lower === phrase);

      if (isGeneric || lower === "medicine") {
        responses.push("Kripya specific medicine ka naam share karein taaki main arrange karwa sakun.");
        nextStep = "medicine";
        break;
      }

      updatedOrder.medicine = input;
      responses.push(`Great! ${input} ke liye note kar liya hai.`);
      responses.push(
        "Ab batayein, medicine kis medical store se lena pasand karenge? Agar unsure hain to main nearby options suggest karti hoon.",
      );
      nextStep = "store";
      break;
    }
    case "store": {
      if (wantsStoreSuggestions) {
        responses.push(
          "Nearby medical stores yahaan hain:\n" + STORE_SUGGESTIONS.map((store) => `- ${store}`).join("\n"),
        );
        responses.push("Inme se koi theek lage to bataiye, warna apna preferred store ka naam share kar sakte hain.");
        nextStep = "store";
        break;
      }

      if (lower.includes("any")) {
        responses.push(
          "Koi baat nahi, main best rated nearby store se arrange karwa dungi. Agar aapka koi specific store ho to bas bata dijiye.",
        );
        responses.push(
          "Filhaal main CityCare Pharmacy se pickup plan kar rahi hoon. Kya is medicine ke liye prescription upload karenge?",
        );
        updatedOrder.store = "Best nearby store (proposed)";
        nextShowUpload = true;
        nextStep = "prescription";
        break;
      }

      updatedOrder.store = input;
      responses.push(`${input} se pickup arrange kar lenge.`);
      responses.push(
        "Agar is medicine ke liye prescription hai to please niche upload karein. Nahi hai to 'nahi' likh kar bata dijiye.",
      );
      nextShowUpload = true;
      nextStep = "prescription";
      break;
    }
    case "prescription": {
      if (wantsPrescriptionInfo && !lower.includes("upload")) {
        responses.push(
          "Prescription upload karne ke liye niche file selector use karein. Agar OTC medicine hai to 'nahi' likh kar confirm kar sakte hain.",
        );
        nextStep = "prescription";
        nextShowUpload = true;
        break;
      }

      const negative =
        lower.includes("no") ||
        lower.includes("nahi") ||
        lower.includes("nahin") ||
        lower.includes("not needed") ||
        lower.includes("otc") ||
        lower.includes("without");

      const positive =
        lower.includes("upload") ||
        lower.includes("attached") ||
        lower.includes("sent") ||
        lower.includes("shared") ||
        lower.includes("haan") ||
        lower.includes("yes");

      if (positive && !updatedOrder.prescriptionUploaded) {
        responses.push(
          "Theek hai, niche file upload option me prescription attach kar dijiye. Upload karte hi mujhe update mil jayega.",
        );
        nextShowUpload = true;
        nextStep = "prescription";
        break;
      }

      if (negative) {
        updatedOrder.prescriptionRequired = false;
        responses.push("Noted, is order ke liye prescription ki zaroorat nahi hai.");
        responses.push("Ab delivery ka location aur area share karein, please.");
        nextShowUpload = false;
        nextStep = "location";
        break;
      }

      responses.push(
        "Receipt ke liye ya to prescription upload karein ya agar zaroorat nahi hai to 'nahi' likh kar confirm kar dijiye.",
      );
      nextShowUpload = true;
      nextStep = "prescription";
      break;
    }
    case "location": {
      updatedOrder.location = input;
      responses.push("Shukriya! Landmark bhi bata dijiye taaki rider aasani se pahunch sake.");
      nextStep = "landmark";
      break;
    }
    case "landmark": {
      updatedOrder.landmark = input;
      const medicineLabel = updatedOrder.medicine ?? "medicine";
      const storeLabel = updatedOrder.store ?? "selected store";
      responses.push(
        `${medicineLabel} ko ${storeLabel} se arrange karne ki taiyari shuru kar di hai. Delivery address lock ho gaya hai.`,
      );
      responses.push(DELIVERY_RESPONSE);
      responses.push(CHARGES_RESPONSE);
      responses.push("Kisi bhi waqt aur madad chahiye ho to bataiye, main yahin hoon. ❤️");
      nextStep = "complete";
      break;
    }
    case "complete": {
      responses.push("Main help ke liye available hoon. Agar aur kuch chahiye ho to bas keh dijiye.");
      break;
    }
    default: {
      responses.push("Main help ke liye ready hoon. Batayein kaunsi medicine chahiye?");
      nextStep = "medicine";
    }
  }

  return {
    responses,
    order: updatedOrder,
    step: nextStep,
    showUpload: nextShowUpload,
  };
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>(() => [createBotMessage(WELCOME_MESSAGE)]);
  const [input, setInput] = useState("");
  const [order, setOrder] = useState<OrderDetails>({});
  const [step, setStep] = useState<ConversationStep>("medicine");
  const [showUpload, setShowUpload] = useState(false);
  const [prescriptionFileName, setPrescriptionFileName] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const placeholder = useMemo(() => {
    switch (step) {
      case "medicine":
        return "Medicine ka naam...";
      case "store":
        return "Preferred medical store...";
      case "prescription":
        return "Prescription status (upload / nahi)...";
      case "location":
        return "Delivery location (area, city)...";
      case "landmark":
        return "Nearby landmark (gate, shop, floor)...";
      default:
        return "Apna message likhiye...";
    }
  }, [step]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = createUserMessage(trimmed);
    const result = processUserInput(trimmed, order, step, showUpload);

    setOrder(result.order);
    setStep(result.step);
    setShowUpload(result.showUpload);
    setInput("");

    const botMessages = result.responses.map((text) => createBotMessage(text));

    setMessages((prev) => [...prev, userMessage, ...botMessages]);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setPrescriptionFileName(file.name);
    setOrder((prev) => ({ ...prev, prescriptionUploaded: true }));
    setStep("location");
    setShowUpload(false);

    const acknowledgement = createBotMessage(
      `Dhanyavaad! ${file.name} receive ho gayi hai. Ab delivery location share karein, please.`,
    );

    setMessages((prev) => [...prev, acknowledgement]);

    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-100 py-10 font-sans text-slate-900">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 sm:px-8">
        <header className="rounded-3xl bg-gradient-to-r from-sky-500 via-sky-600 to-sky-700 p-6 shadow-xl text-white">
          <h1 className="text-2xl font-semibold">Medigo Medical Delivery Express Support</h1>
          <p className="mt-2 text-sm text-slate-100">
            Friendly Hinglish support for medicine delivery. No medical advice — sirf order aur delivery guidance.
          </p>
        </header>
        <main className="flex h-[75vh] flex-col rounded-3xl bg-white shadow-xl sm:h-[720px]">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <p className="text-lg font-semibold text-slate-800">Care Specialist: Neha (Medigo)</p>
              <p className="text-xs text-slate-500">We deliver from trusted local medical stores. Prescription data stays private.</p>
            </div>
          </div>
          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.sender === "bot"
                      ? "self-start rounded-2xl bg-sky-50 px-5 py-3 text-sm leading-relaxed text-slate-800 shadow-sm"
                      : "self-end rounded-2xl bg-slate-900 px-5 py-3 text-sm leading-relaxed text-white shadow-sm"
                  }
                >
                  {message.text.split("\n").map((line, index) => (
                    <p key={`${message.id}-${index}`} className="whitespace-pre-wrap">
                      {line}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {showUpload && (
            <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-sm text-slate-700">
              <p className="font-medium">Prescription Upload (PDF ya clear photo)</p>
              <label className="mt-2 flex w-full cursor-pointer flex-col items-start gap-2 rounded-xl border border-dashed border-sky-400 bg-white px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="text-slate-600">File choose karne ke baad main turant confirm kar dungi.</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <span className="rounded-full bg-sky-500 px-3 py-1 text-xs font-semibold text-white">Select File</span>
              </label>
              {prescriptionFileName && (
                <p className="mt-2 text-xs text-slate-500">Selected: {prescriptionFileName}</p>
              )}
              <p className="mt-2 text-xs text-slate-400">
                NOTE: Hum kabhi bhi medical advice nahi dete. Prescription sirf delivery verification ke liye hai.
              </p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="border-t border-slate-200 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={placeholder}
                className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
              <button
                type="submit"
                className="h-12 rounded-2xl bg-sky-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-200"
              >
                Send
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Medigo support bas delivery aur order assistance deta hai. Kisi bhi medical salah ke liye doctor se consult karein.
            </p>
          </form>
        </main>
      </div>
    </div>
  );
}
