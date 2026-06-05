# Canvas Workspace — Vítězslav Richtr

Personal infinite canvas workspace s těmito funkcemi:

- **Infinite Canvas** — tldraw s kreslením, textem, sticky notes
- **Media insert** — PNG, JPG, GIF, SVG, MP4, WebM drag & drop i file picker
- **Voice Notes** — nahrávání hlasových poznámek přímo v prohlížeči
- **Time Tracker** — timer s pauzami, historie sessions
- **To-Do List** — úkoly s projekty, spouštění timeru z úkolu
- **Firefox Dashboard** — statistiky AMO (stažení, uživatelé, hodnocení) + 30denní grafy
- **GitHub** — přehled soukromých repozitářů + commit historie
- **PWA** — instalovatelné na desktop i mobil, offline canvas

## Spuštění

```bash
npm install
npm run dev
```

## Konfigurace

Zkopíruj `.env.example` do `.env.local` a vyplň hodnoty:

```
VITE_SUPABASE_URL=...     # pro sync napříč zařízeními
VITE_SUPABASE_ANON_KEY=...
```

GitHub token a Firefox slug nastavíš přímo v aplikaci (sekce Nastavení).
