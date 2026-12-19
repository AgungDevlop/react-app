import type { VoiceMood } from "./voiceEngine";

export interface RoomDialogueEntry {
  id: string;
  en: string;
  mood: VoiceMood;
}

/**
 * Natural, composed, in-character dialogue for AgungDev (ID & EN).
 * Matches 1:1 with 96kbps studio neural male clips in `public/audio/voice/{id,en}/<key>.mp3`.
 */
export const ROOM_DIALOGUES = {
  birthday_intro: {
    id: "Hari ini 22 September, ulang tahun saya. Terima kasih sudah mampir.",
    en: "Today is September 22, my birthday. Thanks for dropping by.",
    mood: "happy",
  },
  birthday_click: {
    id: "Terima kasih atas kunjungannya. Semoga karya dan langkah ke depan makin berarti.",
    en: "Appreciate the visit. Hoping the work ahead grows even more meaningful.",
    mood: "happy",
  },
  lofi_on: {
    id: "Musik santai sudah menyala. Suasana begini paling enak buat cari inspirasi.",
    en: "Chill music is on. This kind of atmosphere is the best for finding inspiration.",
    mood: "happy",
  },
  lofi_off: {
    id: "Musiknya saya matikan dulu, sesekali kerja dalam suasana tenang itu nyaman.",
    en: "Turning the music off for a bit. Sometimes working in quiet focus feels great.",
    mood: "normal",
  },
  earphone_outside: {
    id: "Sebentar ya, earphone saya ketinggalan di luar kamar. Saya ambil dulu.",
    en: "Give me a second, I left my earphones outside the room. Let me grab them.",
    mood: "normal",
  },
  earphone_back: {
    id: "Nah, sudah dapat earphonenya. Sekarang jauh lebih nyaman dengerin musik.",
    en: "Got my earphones. Much better listening to music like this.",
    mood: "happy",
  },
  phone_playstore: {
    id: "Kabar bagus, respons pengguna untuk Game Reaper terus bertumbuh hari ini.",
    en: "Good news, user feedback and momentum on Game Reaper keep growing today.",
    mood: "happy",
  },
  phone_tiktok: {
    id: "Lumayan ramai juga interaksi dari teman-teman di TikTok @agungjsx hari ini.",
    en: "Great conversations coming in from everyone on TikTok @agungjsx today.",
    mood: "happy",
  },
  phone_github: {
    id: "Semua catatan pengembangan hari ini berjalan lancar dan sesuai rencana.",
    en: "Today's development progress is moving smoothly right on schedule.",
    mood: "normal",
  },
  plant_water: {
    id: "Terima kasih, tanaman hijau kecil begini bikin suasana kamar terasa lebih segar.",
    en: "Thanks, having a bit of greenery makes the whole room feel fresher.",
    mood: "happy",
  },
  switch_lights_on: {
    id: "Lampu sudah nyala, waktunya mulai aktivitas lagi.",
    en: "Lights are on, time to get moving again.",
    mood: "normal",
  },
  switch_sleep_lamp: {
    id: "Cahaya hangat begini paling nyaman sebelum istirahat malam.",
    en: "Warm dim light like this is the most comfortable before turning in.",
    mood: "sleepy",
  },
  seated_coding: {
    id: "Kembali ke meja kerja. Waktunya lanjut fokus menyelesaikan target hari ini.",
    en: "Back at the desk. Time to lock in and finish today's goals.",
    mood: "normal",
  },
  seated_eating: {
    id: "Sarapan dulu sebelum mulai bekerja, biar fokus tetap terjaga.",
    en: "Having breakfast first before starting work so focus stays sharp.",
    mood: "happy",
  },
  good_night: {
    id: "Selamat malam, sampai jumpa di lain waktu.",
    en: "Good night, see you another time.",
    mood: "sleepy",
  },
  cmd_wake_eat: {
    id: "Selamat pagi. Saya nyalakan lampu dulu, lalu lanjut sarapan.",
    en: "Good morning. Switching on the lights first, then grabbing breakfast.",
    mood: "sleepy",
  },
  cmd_wake_code: {
    id: "Baik, saya bangun dan nyalakan lampu dulu sebelum mulai bekerja.",
    en: "Alright, getting up and turning on the lights before starting work.",
    mood: "sleepy",
  },
  cmd_sleep: {
    id: "Hari yang produktif. Saya redupkan lampu dulu sebelum beristirahat.",
    en: "Productive day. Dimming the lights before getting some rest.",
    mood: "sleepy",
  },
  cmd_eat_now: {
    id: "Istirahat sebentar buat sarapan, energi penting sebelum mulai bekerja.",
    en: "Taking a quick break for breakfast, good energy matters before deep work.",
    mood: "happy",
  },
  cmd_code_now: {
    id: "Siap, waktunya kembali fokus ke meja kerja.",
    en: "Ready, time to focus back on the workstation.",
    mood: "normal",
  },
  cmd_stretch: {
    id: "Peregangan sebentar setelah duduk lama di depan layar, biar badan tetap bugar.",
    en: "Quick stretch after hours at the screen to keep posture fresh.",
    mood: "happy",
  },
  cmd_phone: {
    id: "Lagi cek pesan dan respons terbaru di ponsel sebentar.",
    en: "Checking a few recent messages and updates on my phone.",
    mood: "happy",
  },
  chair_spin_1: {
    id: "Santai, sudut pandang dari sini memang enak buat melihat suasana kamar.",
    en: "Nice angle from here, good way to take in the whole studio.",
    mood: "happy",
  },
  chair_spin_2: {
    id: "Cukup ya putarannya, saya mau kembali fokus ke pekerjaan.",
    en: "Alright, that is enough spinning — ready to get back to work.",
    mood: "angry",
  },
  chair_spin_back: {
    id: "Posisi sudah pas lagi menghadap meja, lanjut bekerja.",
    en: "Back facing the desk again, ready to continue.",
    mood: "normal",
  },
  door_open: {
    id: "Silakan masuk, santai saja melihat suasana ruang kerja saya.",
    en: "Come on in, feel free to take a look around the workspace.",
    mood: "happy",
  },
  door_close: {
    id: "Pintunya saya tutup lagi biar suasana kerja tetap nyaman.",
    en: "Closing the door again to keep the room calm and focused.",
    mood: "normal",
  },
  pc_rgb: {
    id: "Warna baru pencahayaan komputernya bikin suasana meja kerja terasa lebih hidup.",
    en: "That new desktop lighting palette gives the setup a clean fresh vibe.",
    mood: "happy",
  },
  sleep_disturb_1: {
    id: "Sudah larut malam di Bali, waktunya istirahat dulu.",
    en: "It is late night in Bali already, time to get some rest.",
    mood: "sleepy",
  },
  sleep_disturb_2: {
    id: "Saya butuh tidur yang cukup biar besok bisa kerja lebih maksimal.",
    en: "Need a solid night of sleep so tomorrow stays sharp.",
    mood: "angry",
  },
  sleep_disturb_3: {
    id: "Baiklah, saya bangun sekarang. Sekalian lanjutkan beberapa ide proyek.",
    en: "Alright, I am up now. Might as well build out a few new ideas.",
    mood: "angry",
  },
  eat_disturb_1: {
    id: "Selamat pagi, lagi sarapan dulu sebelum mulai aktivitas hari ini.",
    en: "Good morning, having breakfast before kicking off today's work.",
    mood: "happy",
  },
  eat_disturb_2: {
    id: "Sebentar ya, saya habiskan sarapan ini dulu.",
    en: "Give me just a moment to finish breakfast.",
    mood: "normal",
  },
  eat_disturb_3: {
    id: "Biar saya selesaikan sarapan dengan tenang dulu, setelah ini kita lanjut.",
    en: "Let me finish eating in peace for a minute, then we can continue.",
    mood: "angry",
  },
  code_disturb_1: {
    id: "Halo, selamat datang. Saya lagi menyelesaikan fitur baru untuk Game Reaper.",
    en: "Hello, welcome in. I am finishing up a new feature for Game Reaper.",
    mood: "normal",
  },
  code_disturb_2: {
    id: "Sebentar ya, saya selesaikan dulu bagian kode yang satu ini supaya tetap rapi.",
    en: "Just a second, wrapping up this module cleanly before switching gears.",
    mood: "angry",
  },
  code_disturb_3: {
    id: "Meja kerja dan komputernya boleh dicoba kapan saja, santai saja di sini.",
    en: "You are welcome to check out the workstation anytime, make yourself at home.",
    mood: "normal",
  },
} as const satisfies Record<string, RoomDialogueEntry>;

export type RoomDialogueKey = keyof typeof ROOM_DIALOGUES;
