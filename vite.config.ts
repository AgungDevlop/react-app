import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { resolve } from "path";
import fs from "fs";

const baseURL = "https://www.agungwandev.com";

const pages = [
  {
    path: "",
    title: "AgungDev — Web & Android Developer",
    desc: "Portofolio Agung Putra (AgungDev) — Web & Android Developer dari Bali. Pengembang Game Reaper (com.gamereaper.id), platform web, dan kamar 3D interaktif.",
  },
  {
    path: "contact",
    title: "Kontak | AgungDev",
    desc: "Hubungi AgungDev melalui email, Instagram, atau TikTok @agungjsx untuk kolaborasi proyek.",
  },
  {
    path: "skills",
    title: "Keahlian | AgungDev",
    desc: "Daftar keahlian teknis AgungDev di bidang Web, Android, Kotlin, TypeScript, React, dan Three.js.",
  },
  {
    path: "hobbies",
    title: "Hobi | AgungDev",
    desc: "Aktivitas dan minat AgungDev di luar pemrograman: eksperimen web, musik Lofi, gim kompetitif, dan calisthenics.",
  },
  {
    path: "projects",
    title: "Proyek | AgungDev",
    desc: "Daftar proyek rilis AgungDev: Game Reaper (com.gamereaper.id), Sub For Unlock, Viplay, Neon Magisk, dan utilitas Android.",
  },
  {
    path: "education",
    title: "Pendidikan | AgungDev",
    desc: "Riwayat akademik AgungDev di INSTIKI Teknologi Informasi, Bali.",
  },
  {
    path: "testimonials",
    title: "Testimoni | AgungDev",
    desc: "Ulasan klien dan kolaborator tentang hasil kerja bersama AgungDev.",
  },
  {
    path: "room",
    title: "Jelajahi Kamar 3D | AgungDev",
    desc: "Jelajahi kamar 3D interaktif milik AgungDev secara 360 derajat dengan jadwal WITA, monitor Windows 11, dan kontrol lampu.",
  },
  {
    path: "privacy",
    title: "Kebijakan Privasi | AgungDev",
    desc: "Kebijakan privasi dan pengelolaan data pengunjung di situs AgungDev.",
  },
];

function applySeoToHtml(template: string, title: string, desc: string, fullURL: string): string {
  const safeTitle = title.replace(/&/g, "&amp;");
  const safeDesc = desc.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${fullURL}" />`)
    .replace(/<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${fullURL}" />`)
    .replace(/<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="twitter:url"[\s\S]*?\/>/, `<meta name="twitter:url" content="${fullURL}" />`)
    .replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, `<meta name="twitter:description" content="${safeDesc}" />`);
}

export default defineConfig({
  base: "/",
  build: {
    target: "es2020",
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom", "react-helmet-async"],
          "vendor-three": ["three", "@react-three/fiber", "@react-three/drei"],
          "vendor-icons": [
            "@fortawesome/fontawesome-svg-core",
            "@fortawesome/react-fontawesome",
            "@fortawesome/free-solid-svg-icons",
            "@fortawesome/free-brands-svg-icons",
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ["**/*.{js,css,html,ico,svg,jpg,jpeg,webp,json,ttf}"],
        globIgnores: [
          "1772761792621.png",
          "komang-sayang/**",
          "uticans/**",
          "audio/**",
        ],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [
          /^\/sitemap\.xml$/,
          /^\/robots\.txt$/,
          /^\/ads\.txt$/,
          /^\/audio\//,
          /^\/.*\/index\.html$/,
        ],
      },
      manifest: {
        name: "AgungDev Portfolio",
        short_name: "AgungDev",
        description: "AgungDev — Web & Android Developer Portfolio",
        theme_color: "#03050a",
        background_color: "#03050a",
        display: "standalone",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icons/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },
    }),
    {
      name: "static-site-generator",
      closeBundle: async () => {
        const outDir = resolve(__dirname, "dist");
        if (!fs.existsSync(outDir)) return;

        const template = fs.readFileSync(resolve(outDir, "index.html"), "utf-8");
        const today = new Date().toISOString().split("T")[0];

        pages.forEach((page) => {
          const fullURL = page.path ? `${baseURL}/${page.path}` : `${baseURL}/`;
          const html = applySeoToHtml(template, page.title, page.desc, fullURL);

          if (page.path === "") {
            fs.writeFileSync(resolve(outDir, "index.html"), html);
            fs.writeFileSync(resolve(outDir, "404.html"), html);
          } else {
            const routeDir = resolve(outDir, page.path);
            if (!fs.existsSync(routeDir)) fs.mkdirSync(routeDir, { recursive: true });
            fs.writeFileSync(resolve(routeDir, "index.html"), html);
          }
        });

        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) => `  <url>
    <loc>${page.path ? `${baseURL}/${page.path}` : `${baseURL}/`}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.path === "" ? "daily" : "weekly"}</changefreq>
    <priority>${page.path === "" ? "1.0" : page.path === "room" || page.path === "projects" ? "0.9" : "0.8"}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

        fs.writeFileSync(resolve(outDir, "sitemap.xml"), sitemap);
        fs.writeFileSync(
          resolve(outDir, "robots.txt"),
          `User-agent: *\nAllow: /\nSitemap: ${baseURL}/sitemap.xml\n`
        );
      },
    },
  ],
  server: {
    host: true,
    watch: {
      ignored: ["**/Avatar/**", "**/*.mp4"],
    },
  },
});
