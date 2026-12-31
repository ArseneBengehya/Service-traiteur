export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatMoney(amount: number | string, devise = "FC"): string {
  const numeric = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) return `0 ${devise}`;
  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
  return `${formatted} ${devise}`;
}

export function formatDateFr(date: Date | string, includeTime = false): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    : {
        day: "2-digit",
        month: "long",
        year: "numeric",
      };
  return new Intl.DateTimeFormat("fr-FR", options).format(d);
}

export function formatDateInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function sanitizePhoneForLink(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function sanitizeWhatsappNumber(number: string): string {
  return number.replace(/\D/g, "");
}

export function buildWhatsappUrl(
  numeroWhatsapp: string,
  message: string,
): string {
  const clean = sanitizeWhatsappNumber(numeroWhatsapp);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildTelUrl(telephone: string): string {
  return `tel:${sanitizePhoneForLink(telephone)}`;
}

export function buildSmsUrl(telephone: string, message?: string): string {
  const clean = sanitizePhoneForLink(telephone);
  return message ? `sms:${clean}?body=${encodeURIComponent(message)}` : `sms:${clean}`;
}

export function buildMailtoUrl(email: string, subject?: string, body?: string): string {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const qs = params.toString();
  return qs ? `mailto:${email}?${qs}` : `mailto:${email}`;
}

export function getInitials(prenom: string, nom: string): string {
  const first = prenom.trim().charAt(0).toUpperCase();
  const last = nom.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "ET";
}

export function normalizeDateUtcMidnight(dateInput: Date | string): Date {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
