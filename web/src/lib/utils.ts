export const STORAGE_KEY = "barberia_el_corte_v1";
export const START_HOUR = 9;
export const END_HOUR = 20;
export const SLOT_MIN = 30;
export const SLOT_H = 48;

export const uid = (p: string) => p + Math.random().toString(36).slice(2, 8);

export const fmtMoney = (n: number) => "$" + Number(n).toLocaleString("es-CO");

export const fmtDateLong = (dateStr: string) => {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
};

export const fmtDateShort = (dateStr: string) => {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short" });
};

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export const BOGOTA_TZ = "America/Bogota";
export const TUTORIAL_URL = "https://youtu.be/AZzxJQzMz8A";

/** Fecha (YYYY-MM-DD) y minutos desde medianoche actuales en hora de Colombia. */
export function bogotaNow(now: Date = new Date()): { fecha: string; minutos: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BOGOTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    fecha: `${part("year")}-${part("month")}-${part("day")}`,
    minutos: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

/** Porcentaje de ocupación diaria según citas y barberos activos (09:00–20:00, bloques de 30 min). */
export function occupancyPct(citasCount: number, activeBarberos: number): number {
  const slots = (END_HOUR - START_HOUR) * (60 / SLOT_MIN) * activeBarberos;
  if (slots <= 0) return 0;
  return Math.min(100, Math.round((citasCount / slots) * 100));
}

export const initials = (name: string) =>
  name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/**
 * Devuelve blanco o negro según el contraste WCAG con el color de fondo dado
 * (hex de 3/6 dígitos o primer hex de un gradiente) para iniciales de avatar.
 */
export function contrastTextColor(background: string): "#ffffff" | "#000000" {
  const match = background.match(/#([0-9a-f]{3}|[0-9a-f]{6})\b/i);
  if (!match) return "#ffffff";
  const hex = match[1].length === 3 ? match[1].split("").map((c) => c + c).join("") : match[1];
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  const contrastWhite = 1.05 / (luminance + 0.05);
  const contrastBlack = (luminance + 0.05) / 0.05;
  return contrastWhite >= contrastBlack ? "#ffffff" : "#000000";
}

export function byId<T extends { id: string }>(arr: T[], id: string | null | undefined) {
  return arr.find((x) => x.id === id);
}

export const todayStr = () => new Date().toISOString().split("T")[0];

export function hasOverlap(
  citas: { id: string; barberoId: string; fecha: string; hora: string; horaFin: string; estado: string }[],
  barberoId: string,
  fecha: string,
  horaInicio: string,
  horaFin: string,
  excludeId: string | null = null
) {
  const start = toMin(horaInicio);
  const end = toMin(horaFin);
  return citas.some((c) => {
    if (c.id === excludeId) return false;
    if (c.barberoId !== barberoId) return false;
    if (c.fecha !== fecha) return false;
    if (["cancelada", "no_show"].includes(c.estado)) return false;
    const s = toMin(c.hora);
    const e = toMin(c.horaFin);
    return start < e && end > s;
  });
}

export const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === "string" ? e : "Error inesperado";
