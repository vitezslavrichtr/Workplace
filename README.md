# App Volume Mixer — iCUE widget pro XENEON EDGE

Hlasitostní mixér pro jednotlivé aplikace na displeji CORSAIR XENEON EDGE —
plus fadery pro jednotlivé panely (taby) v prohlížeči, takže každé okno může hrát
jinak nahlas.

![Vertikální fadery na XENEON EDGE L](docs/preview-large.png)

> **English:** see [README.en.md](README.en.md).

---

## Co je v repozitáři

| Složka | Co to je |
|--------|----------|
| `widget/` | Zdroj iCUE widgetu (HTML/CSS/JS) |
| `dist/AppVolumeMixer-Windows.zip` | **Vše v jednom — tohle si stáhni** |
| `dist/app-volume-mixer.icuewidget` | Samotný widget do iCUE |
| `installer/` | `START-HERE.bat` a spol. |
| `bridge/` | Mixer Bridge — doprovodná aplikace pro Windows |
| `extension/` | Rozšíření prohlížeče pro hlasitost jednotlivých tabů |
| `tools/` | Validátor widgetu a balicí skripty |

---

## Proč je potřeba doprovodná aplikace

Tohle není volitelný doplněk, je to jediná možná cesta — a je dobré vědět proč:

1. **iCUE widget je odstíněná HTML stránka.** Nemá přístup k Windows Core Audio
   API (`IAudioSessionManager2` / `ISimpleAudioVolume`), a žádný z oficiálních
   pluginů (Sensors, Media, Link, StreamDeck, FPS, DeviceAction) hlasitost
   aplikací nenabízí. Widget sám o sobě hlasitost aplikace změnit **nedokáže**.
2. **Windows nevidí jednotlivé taby prohlížeče.** Prohlížeč mixuje veškerý zvuk
   do jedné audio session — proto je ve Směšovači hlasitosti jen jedna položka
   „Mozilla Firefox“. Hlasitost jednoho tabu jde nastavit **jedině uvnitř
   prohlížeče**, tedy z rozšíření.

Proto jsou tři části, které spolu mluví přes lokální WebSocket:

```
   XENEON EDGE widget  ──ws──┐
                             ├──►  Mixer Bridge  ──►  WASAPI audio sessions
   rozšíření prohlížeče ──ws──┘     (bridge/)          (hlasitost aplikací)
                                          │
                                          └──► relay `tab:` příkazů zpět
                                               do rozšíření (hlasitost tabů)
```

Bridge poslouchá **jen na `127.0.0.1`** a odmítá připojení z webových origins,
takže náhodná stránka na internetu ti mixér neovládne.

---

## Instalace — jednou a hotovo

Stáhni **`dist/AppVolumeMixer-Windows.zip`**, rozbal a poklepej na
**`START-HERE.bat`**. Sám najde nebo doinstaluje Python, doplní knihovny,
**nainstaluje most na pozadí** a nabídne přidání widgetu do iCUE.

Pak už na to nesáhneš:

* most běží na pozadí **bez okna**
* startuje sám **při každém přihlášení** do Windows
* kdyby spadl, **sám se nahodí** (a navíc se každých 10 minut kontroluje,
  jestli běží)
* staženou složku můžeš smazat — soubory se zkopírují do
  `%LOCALAPPDATA%\AppVolumeMixer`

Zbývá jen v iCUE přetáhnout widget **App Volume Mixer** na XENEON EDGE.

Odinstalace: **`ODINSTALOVAT.bat`**.

### Proč naplánovaná úloha a ne služba Windows

Služba běží v Session 0, která má vlastní zvukový endpoint a **na zvukové
relace přihlášeného uživatele vůbec nevidí** — nastartovala by a hlásila
prázdný mixér. Naplánovaná úloha s `LogonType=InteractiveToken` běží uvnitř
tvojí relace, kde ty relace opravdu jsou, a nepotřebuje práva správce.

### Hlasitost jednotlivých panelů prohlížeče (nepovinné)

Bez tohohle kroku mixér normálně funguje, jen máš jeden posuvník pro celý
prohlížeč místo posuvníku pro každý panel.

Doplněk načti ze složky **`%LOCALAPPDATA%\AppVolumeMixer\extension`**, kam ho
instalátor zkopíroval — ne ze stažené složky. Prohlížeč si pamatuje, odkud ho
vzal, a smazáním stažené složky by přestal fungovat.

**Chrome / Edge:** `chrome://extensions` → zapni *Režim pro vývojáře* →
*Načíst rozbalené* → vyber tu složku. Přežije restart.

**Firefox:** `about:debugging` → *Tento Firefox* → *Načíst dočasný doplněk* →
vyber `manifest.json`. Firefox nepodepsaný doplněk natrvalo nenainstaluje, takže
tohle musíš po každém restartu zopakovat.

---

## Instalace ručně (pro ty, kdo chtějí vědět co se děje)

Potřebuje **Python 3.9+** ([python.org](https://www.python.org/downloads/),
zaškrtni *Add python.exe to PATH*).

```bat
py -3 -m pip install pycaw comtypes psutil
py -3 mixer-bridge.pyz
```

Nebo z repozitáře: `cd bridge`, `install.bat`, `run.bat`.

Volitelné balíčky (`pywin32`, `Pillow`) přidají do widgetu **skutečné ikony
aplikací** místo generovaných iniciál.

---

## Nastavení widgetu (panel v iCUE)

| Volba | Co dělá | Výchozí |
|-------|---------|---------|
| **Bridge Port** | Port, na kterém poslouchá Mixer Bridge | `51234` |
| **Show** | Zobrazit vše / jen aplikace / jen prohlížeč | Vše |
| **Layout** | Automaticky / svislé fadery / vodorovné řádky | Automaticky |
| **Group Windows By App** | Zapnuto = jeden fader na aplikaci (jako Směšovač Windows). Vypnuto = **jeden fader na každou audio session**, takže aplikace s více proudy dostanou samostatné fadery | Zapnuto |
| **Show Output Device** | Hlavní fader výstupního zařízení v záhlaví | Zapnuto |
| **Show System Sounds** | Zobrazit položku Systémové zvuky | Zapnuto |
| **Hide Silent Apps** | Skrýt aplikace, které zrovna nehrají | Vypnuto |
| **Show Level Meters** | Živý indikátor úrovně uvnitř faderu | Zapnuto |
| **Browser Tab Boost** | Strop faderu u tabů — nad 100 % se přidává zesílení přes WebAudio | `100 %` |

Personalizace: **Text Color**, **Accent Color**, **Background Color**,
**Background Transparency**. Na XENEON EDGE se u barev objeví přepínač
**Custom Style**; když ho vypneš, použijí se výchozí barvy zařízení.

### „Aby každé okno šlo dát nahlas jinak“

Máš na to dvě cesty a dají se kombinovat:

* **Taby prohlížeče** — s nainstalovaným rozšířením dostane každý znějící tab
  vlastní fader, popsaný doménou a číslem okna (`youtube.com · Window 2`).
* **Ostatní aplikace** — vypni **Group Windows By App**. Widget pak ukáže každou
  audio session zvlášť (`PID 1234`). Blíž k „jednotlivým oknům“ se z úrovně
  Windows dostat nedá: systém eviduje zvuk per session, ne per okno.

---

## Ovládání

* **Táhni** po faderu — nastavíš hlasitost (funguje dotykem i myší).
* **Ťukni** na ikonu reproduktoru — ztlumíš/obnovíš.
* Seznam se dá **rolovat** prstem, když se kanály nevejdou.

Widget zvládá stavy: připojování, bridge neběží, nic nehraje, běžný provoz.
Když bridge spadne, poslední známý mix zůstane na obrazovce se štítkem
*Bridge offline* a widget se sám znovu připojí.

---

## Řešení problémů

### Widget píše „Connecting to Mixer Bridge“ a nic se neděje

V drtivé většině případů **neběží bridge**. Widget je jen zobrazovadlo — sám se
k Windows audiu nedostane. Ověř to:

Poklepej na **`ZKONTROLUJ-CO-je-spatne.bat`** ve stejné složce.
(Z příkazové řádky: `py -3 mixer-bridge.pyz --selftest`.)

Self-test odpoví přesně, kde to vázne:

```
1. Python              → je nainstalovaný pycaw? vidí Core Audio?
2. Automatic startup   → je úloha na pozadí nainstalovaná a běží?
3. Bridge port         → poslouchá vůbec něco na 127.0.0.1:51234?
4. WebSocket handshake → nebrání spojení kontrola originu?
5. Živá data           → co bridge reálně hlásí za zařízení a kanály
```

Nejčastější nálezy:

| Co self-test napíše | Co s tím |
|---------------------|----------|
| `background task: NOT installed` | Spusť `START-HERE.bat` — instalaci klidně zopakuje |
| `nothing is listening` | Most neběží — spusť `START-HERE.bat` znovu |
| `pycaw is NOT installed` | Spusť `START-HERE.bat` ještě jednou — doinstaluje to sám |
| `Core Audio call failed` | Spusť bridge znovu; pokud to trvá, pošli výpis |
| Vše OK, ale widget pořád nejede | Zkontroluj, že **Bridge Port** ve widgetu sedí s portem bridge |

Self-test hlásí i stav úlohy na pozadí, takže je vidět, jestli je vůbec
nainstalovaná a běží.

Widget po pár neúspěšných pokusech sám přepne z „Connecting“ na **Bridge
offline** s číslem pokusu a portem, takže je hned vidět, na co se dívá.

### Widget ukazuje aplikace, které vůbec nemám (Spotify, Discord…)

Když se nahoře objeví oranžový pruh **„Demo data — these are not your real
apps“**, běží most v ukázkovém režimu — čte simulovaná data, ne tvoje skutečné
audio. Znamená to, že se nepodařilo nastartovat Core Audio.

Zavři okno mostu a spusť **`START-HERE.bat`** znovu. Nově ti rovnou napíše
velkým písmem, co chybí, a v takovém případě se **vůbec nespustí** — dřív místo
toho potichu naskočila simulace, což vypadalo, že všechno funguje.

Přesnou příčinu ukáže `ZKONTROLUJ-CO-je-spatne.bat`: vypíše každou potřebnou
knihovnu zvlášť, takže je vidět, která přesně chybí.

### Bridge běží, ale widget se nepřipojí

Pusť bridge s `--verbose` — u každého spojení vypíše origin, který přišel.
Pokud uvidíš řádek `refused a connection from remote web origin`, spusť ho
dočasně s `--allow-web-origins` a napiš mi, jaký origin tam byl; doplním ho do
seznamu povolených.

---

## Vývoj

```bash
python3 tools/validate_widget.py widget    # kontrola struktury, meta tagů, překladů
./tools/package.sh                         # → dist/app-volume-mixer.icuewidget
python3 bridge/mixer_bridge.py --mock      # simulovaný mixér, funguje i mimo Windows
```

Widget se dá otevřít přímo v prohlížeči (`widget/index.html`) — mimo iCUE si po
chvilce načte ukázková data, takže jde ladit rozvržení bez zařízení.

Na Windows s nainstalovaným oficiálním
[iCUE Widget CLI](https://www.corsair.com/downloads) použij `tools/package.ps1`,
který zavolá `icuewidget validate` a `icuewidget package`.

### Testované rozlišení

Widget je responzivní přes všechny sloty XENEON EDGE — S/M/L/XL, na šířku i na
výšku (840×344, 696×416, 840×696, 696×840, 1688×696, 696×1688, 2536×696,
696×2536). Široké sloty dostanou svislé fadery, vysoké vodorovné řádky.

---

## Protokol bridge

WebSocket, JSON, `ws://127.0.0.1:51234/`.

**Klient → bridge**

```jsonc
{"type":"hello","role":"widget"|"extension","version":1}
{"type":"config","groupByApp":true,"meters":true,"maxBoost":1.0}
{"type":"set","id":"app:firefox.exe","volume":0.5,"muted":false}
{"type":"tabs","tabs":[{"id":"42","title":"…","favicon":"data:…","volume":1,"muted":false,"audible":true}]}
```

**Bridge → klient**

```jsonc
// plný stav: při připojení a při každé změně struktury
{"type":"state","device":{"name":"…","volume":0.62,"muted":false,"peak":0.3},
 "channels":[{"id":"app:firefox.exe","kind":"app","name":"Mozilla Firefox",
              "sub":"firefox.exe","icon":null,"isSystem":false,
              "volume":0.9,"muted":false,"active":true,"peak":0.66}]}

// běžný tik: jen čísla, [volume, muted, active, peak]
{"type":"levels","device":{…},"c":{"app:firefox.exe":[0.9,0,1,0.66]}}

// příkaz přeposlaný rozšíření
{"type":"set","id":"tab:42","volume":0.3,"muted":false}
```

---

## Známá omezení

* **Jen Windows.** Core Audio session API existuje jen tam; na jiném systému
  bridge spadne zpět na simulovaný mixér.
* **Hlasitost tabu nad 100 %** používá WebAudio. U médií z cizí domény bez CORS
  hlaviček to nejde použít, takže se takový tab zastropuje na 100 %.
* **Stránky, které přehrávají čistě přes WebAudio** (některé hry) nemají
  `<video>`/`<audio>` element, takže je fader tabu neovlivní — použij fader
  celé aplikace prohlížeče.
* **Firefox** načtený přes `about:debugging` je dočasný a po restartu zmizí.
* Widget dělá jediné síťové spojení, a to na `127.0.0.1`. Favicony inlinuje
  rozšíření jako `data:` URI, aby widget sám nikam ven nechodil.

---

## Licence

MIT
