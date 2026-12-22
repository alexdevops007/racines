import tailwindcss from "@tailwindcss/vite";
import process from "node:process";

export default defineNuxtConfig({
  telemetry: false,
  compatibilityDate: "2026-12-01",
  ssr: false,
  devtools: { enabled: false },
  css: ["~/assets/css/main.css"],
  app: {
    head: {
      title: "Racines — Notre maison de famille",
      htmlAttrs: { lang: "fr" },
      meta: [
        {
          name: "description",
          content:
            "Un espace privé pour transmettre notre histoire, découvrir nos liens et faire vivre la mémoire familiale.",
        },
        { name: "theme-color", content: "#272044" },
        { name: "robots", content: "noindex, nofollow" },
      ],
      link: [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
    },
  },
  runtimeConfig: {
    public: {
      apiBase: "/api",
      demoMode: process.env.NUXT_PUBLIC_DEMO_MODE === "true",
    },
  },
  nitro: {
    devProxy: {
      "/api": { target: "http://127.0.0.1:4000/api", changeOrigin: false },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    server: { allowedHosts: true },
  },
  typescript: { strict: true },
});
