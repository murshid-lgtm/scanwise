// QR content types: form fields, validation, and how each encodes.
export const QR_TYPES = ["url", "text", "wifi", "whatsapp", "email", "phone", "sms", "maps", "vcard", "bio", "card", "pdf", "review"] as const;
/** Types that open a page we host at /p/<slug>: always editable, never static. */
export const PAGE_TYPES = ["bio", "card", "pdf", "review"] as const;
export const isPageType = (t: string) => (PAGE_TYPES as readonly string[]).includes(t);
/** "menu" codes are made by the restaurant module (one per table), never from the generator. */
export type QrType = (typeof QR_TYPES)[number] | "menu";
export type QrData = Record<string, string | boolean | undefined>;

export type Field = {
  key: string;
  label: string;
  kind?: "text" | "textarea" | "url" | "tel" | "email" | "select" | "checkbox" | "password" | "file";
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  half?: boolean;
};

export type TypeDef = {
  type: QrType;
  label: string;
  short: string;
  blurb: string;
  slug: string; // landing page path segment
  canBeDynamic: boolean;
  /** Dynamic codes of these types redirect straight to a link; others open a one-button page. */
  redirects: boolean;
  /** a page we host: must be an editable code */
  page?: boolean;
  fields: Field[];
};

export const TYPES: Record<QrType, TypeDef> = {
  url: {
    type: "url", label: "Website", short: "Link", slug: "website", canBeDynamic: true, redirects: true,
    blurb: "Send people to any web page.",
    fields: [{ key: "url", label: "Destination URL", kind: "url", placeholder: "example.com/menu", hint: "http:// or https:// only. We add https:// if it's missing." }],
  },
  text: {
    type: "text", label: "Text", short: "Text", slug: "text", canBeDynamic: true, redirects: false,
    blurb: "Show a short message, code or note.",
    fields: [{ key: "text", label: "Text", kind: "textarea", placeholder: "Your message" }],
  },
  wifi: {
    type: "wifi", label: "Wi-Fi", short: "Wi-Fi", slug: "wifi", canBeDynamic: false, redirects: false,
    blurb: "Let guests join your network without typing.",
    fields: [
      { key: "ssid", label: "Network name (SSID)", placeholder: "Cafe-Guest" },
      { key: "security", label: "Security", kind: "select", options: [
        { value: "WPA", label: "WPA / WPA2 / WPA3" }, { value: "WEP", label: "WEP (old)" }, { value: "nopass", label: "None (open)" }] },
      { key: "password", label: "Password", kind: "password", optional: true, hint: "Phones show this to whoever scans, so keep it to a guest network." },
      { key: "hidden", label: "Hidden network (doesn't broadcast its name)", kind: "checkbox", optional: true },
    ],
  },
  whatsapp: {
    type: "whatsapp", label: "WhatsApp", short: "WhatsApp", slug: "whatsapp", canBeDynamic: true, redirects: true,
    blurb: "Open a chat with you, message ready to send.",
    fields: [
      { key: "phone", label: "WhatsApp number", kind: "tel", placeholder: "+966 50 123 4567", hint: "Start with the country code." },
      { key: "message", label: "Message to pre-fill", kind: "textarea", optional: true, placeholder: "Hi! I'd like to order…" },
    ],
  },
  email: {
    type: "email", label: "Email", short: "Email", slug: "email", canBeDynamic: true, redirects: false,
    blurb: "Start an email to you with the subject filled in.",
    fields: [
      { key: "to", label: "Send to", kind: "email", placeholder: "hello@yourshop.com" },
      { key: "subject", label: "Subject", optional: true },
      { key: "body", label: "Message", kind: "textarea", optional: true },
    ],
  },
  phone: {
    type: "phone", label: "Phone call", short: "Call", slug: "phone", canBeDynamic: true, redirects: false,
    blurb: "Call your number with one tap.",
    fields: [{ key: "phone", label: "Phone number", kind: "tel", placeholder: "+966 11 123 4567" }],
  },
  sms: {
    type: "sms", label: "SMS", short: "SMS", slug: "sms", canBeDynamic: true, redirects: false,
    blurb: "Open a text message to you, words included.",
    fields: [
      { key: "phone", label: "Phone number", kind: "tel", placeholder: "+966 50 123 4567" },
      { key: "message", label: "Message", kind: "textarea", optional: true },
    ],
  },
  maps: {
    type: "maps", label: "Location", short: "Map", slug: "google-maps", canBeDynamic: true, redirects: true,
    blurb: "Pin your place on Google Maps.",
    fields: [{ key: "query", label: "Address, place name or coordinates", placeholder: "Kingdom Centre, Riyadh  or  24.7114, 46.6744" }],
  },
  vcard: {
    type: "vcard", label: "Contact card", short: "vCard", slug: "vcard", canBeDynamic: true, redirects: false,
    blurb: "Save your details to a phone's contacts.",
    fields: [
      { key: "firstName", label: "First name", half: true, optional: true },
      { key: "lastName", label: "Last name", half: true, optional: true },
      { key: "org", label: "Company", half: true, optional: true },
      { key: "title", label: "Job title", half: true, optional: true },
      { key: "mobile", label: "Mobile", kind: "tel", half: true, optional: true },
      { key: "work", label: "Work phone", kind: "tel", half: true, optional: true },
      { key: "email", label: "Email", kind: "email", half: true, optional: true },
      { key: "website", label: "Website", kind: "url", half: true, optional: true },
      { key: "street", label: "Street", optional: true },
      { key: "city", label: "City", half: true, optional: true },
      { key: "region", label: "State / region", half: true, optional: true },
      { key: "postcode", label: "Postal code", half: true, optional: true },
      { key: "country", label: "Country", half: true, optional: true },
      { key: "note", label: "Note", kind: "textarea", optional: true },
    ],
  },
  bio: {
    type: "bio", label: "Link in bio", short: "Bio", slug: "link-in-bio", canBeDynamic: true, redirects: false, page: true,
    blurb: "A page with all your links: menu, Instagram, WhatsApp, delivery apps. No website needed.",
    fields: [
      { key: "title", label: "Title", placeholder: "Karak House" },
      { key: "about", label: "Short intro", kind: "textarea", optional: true, placeholder: "Karak, sandwiches and desserts in West Bay." },
      { key: "links", label: "Links, one per line: label | link", kind: "textarea", placeholder: "Our menu | karakhouse.qa/menu\nInstagram | instagram.com/karakhouse\nOrder on Talabat | talabat.com/qatar/karak-house" },
      { key: "whatsapp", label: "WhatsApp number", kind: "tel", optional: true, half: true, placeholder: "+974 5555 1234" },
      { key: "instagram", label: "Instagram username", optional: true, half: true, placeholder: "karakhouse" },
      { key: "color", label: "Page colour", kind: "select", options: [{ value: "#c8f031", label: "Lime" }, { value: "#18181b", label: "Black" }, { value: "#1d4ed8", label: "Blue" }, { value: "#047857", label: "Green" }, { value: "#b91c1c", label: "Red" }, { value: "#7c3aed", label: "Purple" }], optional: true },
    ],
  },
  card: {
    type: "card", label: "Business card", short: "Card", slug: "digital-business-card", canBeDynamic: true, redirects: false, page: true,
    blurb: "A digital business card: tap to call, WhatsApp, email or save the contact.",
    fields: [
      { key: "name", label: "Full name", half: true, placeholder: "Sara Al-Kuwari" },
      { key: "title", label: "Job title", half: true, optional: true, placeholder: "Sales manager" },
      { key: "company", label: "Company", half: true, optional: true },
      { key: "mobile", label: "Mobile", kind: "tel", half: true, optional: true, placeholder: "+974 5555 1234" },
      { key: "whatsapp", label: "WhatsApp", kind: "tel", half: true, optional: true },
      { key: "email", label: "Email", kind: "email", half: true, optional: true },
      { key: "website", label: "Website", kind: "url", half: true, optional: true },
      { key: "linkedin", label: "LinkedIn profile link", kind: "url", half: true, optional: true },
      { key: "address", label: "Address", optional: true, placeholder: "Tower 3, West Bay, Doha" },
      { key: "about", label: "About", kind: "textarea", optional: true },
    ],
  },
  pdf: {
    type: "pdf", label: "PDF", short: "PDF", slug: "pdf", canBeDynamic: true, redirects: false, page: true,
    blurb: "Opens a PDF: a menu, brochure, price list or catalogue. Replace the file any time.",
    fields: [
      { key: "title", label: "Title", placeholder: "Winter menu" },
      { key: "file", label: "PDF file", kind: "file", hint: "Up to 3 MB. Upload a new file later and the same code opens it." },
    ],
  },
  review: {
    type: "review", label: "Google review", short: "Review", slug: "google-review", canBeDynamic: true, redirects: false, page: true,
    blurb: "Asks for a star rating. Happy customers go to your Google review page; the rest tell you privately.",
    fields: [
      { key: "business", label: "Business name", placeholder: "Karak House" },
      { key: "googleUrl", label: "Your Google review link", kind: "url", placeholder: "g.page/r/…/review", hint: "In Google Business Profile: Ask for reviews → copy the link." },
      { key: "question", label: "Question", optional: true, placeholder: "How was your visit today?" },
    ],
  },
  menu: {
    type: "menu", label: "Tablewise table", short: "Table", slug: "restaurant-menu", canBeDynamic: true, redirects: true,
    blurb: "Opens a table's Tablewise menu so guests can order and pay.",
    fields: [],
  },
};

/** Types people can make from the generator (table menu codes come from Restaurants). */
export const PUBLIC_TYPES = Object.values(TYPES).filter((t) => t.type !== "menu");
export const typeBySlug = (slug: string) => PUBLIC_TYPES.find((t) => t.slug === slug);

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const digits = (v: unknown) => s(v).replace(/[^\d+]/g, "");

/** Normalise a URL: add https:// if missing, reject non-http(s). Returns null if invalid. */
export function normaliseUrl(input: string): string | null {
  let v = input.trim();
  if (!v) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "https://" + v;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Returns an error message, or null if the data is complete enough to encode. */
export function validate(type: QrType, d: QrData): string | null {
  switch (type) {
    case "url":
      if (!s(d.url)) return "Enter a link.";
      return normaliseUrl(s(d.url)) ? null : "Use a web address starting with http:// or https://.";
    case "text":
      return s(d.text) ? null : "Enter some text.";
    case "wifi":
      if (!s(d.ssid)) return "Enter the network name.";
      if ((d.security ?? "WPA") !== "nopass" && !s(d.password)) return "Enter the password, or choose an open network.";
      return null;
    case "whatsapp":
    case "phone":
    case "sms": {
      const n = digits(d.phone).replace(/^\+/, "");
      if (!n) return "Enter a phone number.";
      return n.length < 6 || n.length > 15 ? "That number looks too short or too long." : null;
    }
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s(d.to)) ? null : "Enter a valid email address.";
    case "maps":
      return s(d.query) ? null : "Enter an address or coordinates.";
    case "vcard":
      return s(d.firstName) || s(d.lastName) || s(d.org) ? null : "Add at least a name or a company.";
    case "menu":
      return s(d.path) ? null : "This menu code has no table.";
    case "bio": {
      if (!s(d.title)) return "Give the page a title.";
      const bad = bioLinks(d).find((l) => !l.url);
      if (!bioLinks(d).length) return "Add at least one link, like: Our menu | yoursite.com/menu";
      return bad ? `Check this link: ${bad.label}` : null;
    }
    case "card":
      if (!s(d.name)) return "Enter a name.";
      return s(d.mobile) || s(d.email) || s(d.whatsapp) || s(d.website) ? null : "Add at least one way to reach you.";
    case "pdf":
      if (!s(d.title)) return "Give the PDF a title.";
      return s(d.file) || s(d.fileName) ? null : "Choose a PDF file.";
    case "review":
      if (!s(d.business)) return "Enter the business name.";
      return normaliseUrl(s(d.googleUrl)) ? null : "Paste your Google review link.";
  }
}

const wifiEsc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");
const vEsc = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export function whatsappLink(d: QrData) {
  const n = digits(d.phone).replace(/^\+/, "");
  const m = s(d.message);
  return `https://wa.me/${n}${m ? `?text=${encodeURIComponent(m)}` : ""}`;
}
export function mapsLink(d: QrData) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s(d.query))}`;
}
export function mailtoLink(d: QrData) {
  const q = new URLSearchParams();
  if (s(d.subject)) q.set("subject", s(d.subject));
  if (s(d.body)) q.set("body", s(d.body));
  const qs = q.toString().replace(/\+/g, "%20");
  return `mailto:${s(d.to)}${qs ? "?" + qs : ""}`;
}
export function smsLink(d: QrData) {
  const m = s(d.message);
  return `sms:${digits(d.phone)}${m ? `?body=${encodeURIComponent(m)}` : ""}`;
}

export function vcardText(d: QrData) {
  const L = ["BEGIN:VCARD", "VERSION:3.0"];
  const fn = [s(d.firstName), s(d.lastName)].filter(Boolean).join(" ") || s(d.org);
  L.push(`N:${vEsc(s(d.lastName))};${vEsc(s(d.firstName))};;;`, `FN:${vEsc(fn)}`);
  if (s(d.org)) L.push(`ORG:${vEsc(s(d.org))}`);
  if (s(d.title)) L.push(`TITLE:${vEsc(s(d.title))}`);
  if (s(d.mobile)) L.push(`TEL;TYPE=CELL:${digits(d.mobile)}`);
  if (s(d.work)) L.push(`TEL;TYPE=WORK:${digits(d.work)}`);
  if (s(d.email)) L.push(`EMAIL:${s(d.email)}`);
  if (s(d.website)) L.push(`URL:${normaliseUrl(s(d.website)) ?? s(d.website)}`);
  if (s(d.street) || s(d.city) || s(d.region) || s(d.postcode) || s(d.country))
    L.push(`ADR;TYPE=WORK:;;${vEsc(s(d.street))};${vEsc(s(d.city))};${vEsc(s(d.region))};${vEsc(s(d.postcode))};${vEsc(s(d.country))}`);
  if (s(d.note)) L.push(`NOTE:${vEsc(s(d.note))}`);
  L.push("END:VCARD");
  return L.join("\r\n");
}

/** "Label | link" lines from a link-in-bio page. */
export function bioLinks(d: QrData) {
  return s(d.links).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20).map((l) => {
    const i = l.lastIndexOf("|");
    const label = (i > 0 ? l.slice(0, i) : l).trim().slice(0, 60);
    const url = normaliseUrl(i > 0 ? l.slice(i + 1) : l);
    return { label: label || url || "", url };
  });
}

/** What a static code holds: the content itself, read by the phone with no server involved. */
export function staticPayload(type: QrType, d: QrData): string {
  switch (type) {
    case "url": return normaliseUrl(s(d.url)) ?? "";
    case "text": return s(d.text);
    case "wifi": {
      const sec = (d.security as string) || "WPA";
      return `WIFI:T:${sec};S:${wifiEsc(s(d.ssid))};${sec !== "nopass" ? `P:${wifiEsc(s(d.password))};` : ""}${d.hidden ? "H:true;" : ""};`;
    }
    case "whatsapp": return whatsappLink(d);
    case "email": return mailtoLink(d);
    case "phone": return `tel:${digits(d.phone)}`;
    case "sms": return `SMSTO:${digits(d.phone)}:${s(d.message)}`;
    case "maps": return mapsLink(d);
    case "vcard": return vcardText(d);
    case "menu": return s(d.path);
    default: return "";
  }
}

/** Where a dynamic code's short link sends a scanner (for the redirecting types). */
export function redirectTarget(type: QrType, d: QrData): string | null {
  if (type === "url") return normaliseUrl(s(d.url));
  if (type === "whatsapp") return whatsappLink(d);
  if (type === "maps") return mapsLink(d);
  return null;
}

/** One-line summary for lists. */
export function summary(type: QrType, d: QrData): string {
  switch (type) {
    case "url": return normaliseUrl(s(d.url)) ?? s(d.url);
    case "text": return s(d.text).slice(0, 80);
    case "wifi": return s(d.ssid);
    case "whatsapp": case "phone": case "sms": return digits(d.phone);
    case "email": return s(d.to);
    case "maps": return s(d.query);
    case "vcard": return [s(d.firstName), s(d.lastName)].filter(Boolean).join(" ") || s(d.org);
    case "menu": return s(d.label) || "Table menu";
    case "bio": return `${s(d.title)} · ${bioLinks(d).length} links`;
    case "card": return [s(d.name), s(d.company)].filter(Boolean).join(", ");
    case "pdf": return `${s(d.title)}${s(d.fileName) ? ` · ${s(d.fileName)}` : ""}`;
    case "review": return s(d.business);
  }
}

export function defaultData(type: QrType): QrData {
  return type === "wifi" ? { security: "WPA" } : type === "bio" ? { color: "#c8f031" } : {};
}
