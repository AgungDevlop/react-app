import type { AppLang } from "../../context/LanguageContext";
import type { RestingActivity, ScheduleOverride } from "./types";

export interface WitaTimeInfo {
  hour: number;
  minute: number;
  day: number;
  month: number; // 1-12
  formattedTime: string;
  formattedDate: string;
  isBirthday: boolean;
  defaultActivity: RestingActivity;
  periodLabel: string;
}

/**
 * Reads live Bali WITA (Asia/Makassar, UTC+8) date & time and maps it to AgungDev's daily routine:
 * - 22:00 - 05:59 WITA: Sleeping in bed under quilted duvet
 * - 06:00 - 09:59 WITA: Morning breakfast (steamed rice + boiled eggs)
 * - 10:00 - 21:59 WITA: Coding at the workstation
 * - 22 September: Birthday mode
 */
export function getWitaScheduleInfo(
  override: ScheduleOverride = "auto",
  lang: AppLang = "id"
): WitaTimeInfo {
  const now = new Date();
  let hour = 14;
  let minute = 0;
  let day = 1;
  let month = 1;

  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Makassar",
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    hour = get("hour") % 24;
    minute = get("minute");
    day = get("day");
    month = get("month");
  } catch {
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const wita = new Date(utcMs + 8 * 3600000);
    hour = wita.getHours();
    minute = wita.getMinutes();
    day = wita.getDate();
    month = wita.getMonth() + 1;
  }

  let isBirthday = month === 9 && day === 22;

  if (override === "morning") {
    hour = 7;
    minute = 30;
  } else if (override === "day") {
    hour = 14;
    minute = 15;
  } else if (override === "night") {
    hour = 23;
    minute = 10;
  } else if (override === "birthday") {
    hour = 15;
    minute = 0;
    day = 22;
    month = 9;
    isBirthday = true;
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const formattedTime = `${pad(hour)}:${pad(minute)} WITA`;
  const monthNamesId = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const monthNamesEn = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthNames = lang === "en" ? monthNamesEn : monthNamesId;
  const formattedDate = `${day} ${monthNames[Math.max(0, Math.min(11, month - 1))]}`;

  let defaultActivity: RestingActivity;
  let periodLabel: string;

  if (hour >= 22 || hour < 6) {
    defaultActivity = "sleeping";
    periodLabel = lang === "en" ? "Night · Sleeping" : "Malam · Tidur";
  } else if (hour >= 6 && hour < 10) {
    defaultActivity = "eating";
    periodLabel = lang === "en" ? "Morning · Breakfast" : "Pagi · Sarapan";
  } else {
    defaultActivity = "coding";
    if (lang === "en") {
      periodLabel = hour < 15 ? "Day · Coding" : "Afternoon · Coding";
    } else {
      periodLabel = hour < 15 ? "Siang · Ngoding" : "Sore · Ngoding";
    }
  }

  if (isBirthday) {
    periodLabel = lang === "en" ? "Sep 22 · Birthday!" : "22 Sep · Ulang Tahun!";
  }

  return {
    hour,
    minute,
    day,
    month,
    formattedTime,
    formattedDate,
    isBirthday,
    defaultActivity,
    periodLabel,
  };
}
