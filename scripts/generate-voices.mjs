import fs from "node:fs";
import path from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

// Crisp, light, youthful, zero-boomy studio neural male voices (96kbps HD MP3, ZERO downward pitch shift):
// - Indonesian (`id`): id-ID-ArdiNeural speaking 100% fluent natural Indonesian (zero robotic English-letter hacks!)
// - English (`en`): en-US-AndrewMultilingualNeural (Microsoft flagship HD conversational young male voice)

const DIALOGUES = {
  birthday_intro: {
    id: "Hari ini dua puluh dua September, ulang tahun saya. Terima kasih sudah mampir.",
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
    id: "Sebentar ya, irfon saya ketinggalan di luar kamar. Saya ambil dulu.",
    en: "Give me a second, I left my earphones outside the room. Let me grab them.",
    mood: "normal",
  },
  earphone_back: {
    id: "Nah, sudah dapat irfonnya. Sekarang jauh lebih nyaman dengerin musik.",
    en: "Got my earphones. Much better listening to music like this.",
    mood: "happy",
  },
  phone_playstore: {
    id: "Kabar bagus, respons pengguna untuk proyek terbaru terus bertumbuh hari ini.",
    en: "Good news, user feedback and momentum on Game Reaper keep growing today.",
    mood: "happy",
  },
  phone_tiktok: {
    id: "Lumayan ramai juga interaksi dari teman-teman di media sosial hari ini.",
    en: "Great conversations coming in from everyone on TikTok today.",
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
    id: "Halo, selamat datang. Saya lagi menyelesaikan fitur baru untuk proyek terbaru.",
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
};

// Pure ZERO downward bass pitch shift! Light, bright, youthful natural register!
const MOOD_PROSODY = {
  id: {
    normal: { rate: "+4%", pitch: "+3Hz" },
    happy: { rate: "+6%", pitch: "+4Hz" },
    sleepy: { rate: "-2%", pitch: "+1Hz" },
    angry: { rate: "+7%", pitch: "+2Hz" },
  },
  en: {
    normal: { rate: "+2%", pitch: "+0Hz" },
    happy: { rate: "+4%", pitch: "+1Hz" },
    sleepy: { rate: "-4%", pitch: "+0Hz" },
    angry: { rate: "+5%", pitch: "+0Hz" },
  },
};

const VOICES = {
  id: "id-ID-ArdiNeural",
  en: "en-US-AndrewMultilingualNeural",
};

const FORCE_REBUILD = process.argv.includes("--force");

async function synthesizeClip(voiceName, text, prosody, outFile) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, {
        rate: prosody.rate,
        pitch: prosody.pitch,
      });

      await new Promise((resolve, reject) => {
        const chunks = [];
        audioStream.on("data", (chunk) => chunks.push(chunk));
        audioStream.on("end", () => {
          const buf = Buffer.concat(chunks);
          if (buf.length < 256) {
            reject(new Error(`Generated audio too small (${buf.length} bytes) for ${outFile}`));
            return;
          }
          fs.writeFileSync(outFile, buf);
          resolve();
        });
        audioStream.on("error", reject);
      });
      return;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastErr;
}

async function main() {
  for (const lang of ["id", "en"]) {
    const dir = path.resolve(process.cwd(), "public", "audio", "voice", lang);
    fs.mkdirSync(dir, { recursive: true });
    const voice = VOICES[lang];

    for (const [key, item] of Object.entries(DIALOGUES)) {
      const outFile = path.join(dir, `${key}.mp3`);
      if (!FORCE_REBUILD && fs.existsSync(outFile) && fs.statSync(outFile).size > 512) {
        continue;
      }
      const prosody = MOOD_PROSODY[lang][item.mood] ?? MOOD_PROSODY[lang].normal;
      process.stdout.write(`[${lang}/${voice}] ${key}.mp3 ... `);
      await synthesizeClip(voice, item[lang], prosody, outFile);
      const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
      console.log(`${sizeKb} KB`);
    }
  }
  console.log("All crisp studio neural male voice clips generated!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Voice generation failed:", err);
  process.exit(1);
});
