<p align="left"><img src="public/pwa-512x512.png" width="96" alt="Holy-Screen icon"></p>

# Orah — Daily Zmanim, Parsha & Personal Homescreen

A customizable Jewish daily homescreen and dashboard featuring live Halachic Zmanim with a solar horizon arc, local weather, weekly Parsha, daily Limud, and modular widgets. Built with React, TypeScript and Vite; installable as a PWA.

## Features

Modular widgets including:

- Zmanim (with proximity alerts), upcoming holidays and a mini calendar
- Weekly Parsha, Daf Yomi, Rambam daily, HaYom Yom, Chayenu daily and daily Tehillim
- Daily minyan, shiurim tracker, prayer direction and weather
- Sefaria reader, infographic view, language controls and a widget gallery
- Onboarding tutorial and settings

## Run

Requires Node.js. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` (used for Gemini AI calls).

```sh
npm install
npm run dev     # vite --port=3000 --host=0.0.0.0
npm run build   # vite build
npm run preview
```

**Mirrors:** [GitHub](https://github.com/testednation/Holy-Screen) · [GitLab](https://gitlab.com/ibay770/holy-screen) · [GitFlic](https://gitflic.ru/project/ibay770/holy-screen)
