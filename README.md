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
| `dist/app-volume-mixer.icuewidget` | **Hotový balíček k instalaci do iCUE** |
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

## Instalace

### 1) Widget do iCUE

1. Potřebuješ **iCUE 5.47** nebo novější.
2. Poklepej na `dist/app-volume-mixer.icuewidget`, nebo v iCUE otevři sekci
   widgetů, klikni na **+** nad seznamem a soubor vyber.
3. Přetáhni widget na XENEON EDGE.

### 2) Mixer Bridge (nutné — bez něj widget jen bliká „Connecting“)

Potřebuje **Python 3.9+** ([python.org](https://www.python.org/downloads/),
zaškrtni *Add python.exe to PATH*).

**Nejrychleji — jeden soubor:** stáhni `dist/mixer-bridge.pyz`, pak:

```bat
py -3 -m pip install pycaw comtypes psutil
py -3 mixer-bridge.pyz
```

**Z repozitáře:**

```bat
cd bridge
install.bat      :: nainstaluje pycaw + comtypes + psutil
run.bat          :: spustí bridge, okno nech otevřené
```

Volitelné balíčky (`pywin32`, `Pillow`) přidají do widgetu **skutečné ikony
aplikací** místo generovaných iniciál — `install.bat` se na ně zeptá.

Chceš to spouštět automaticky se systémem? Dej zástupce na `bridge/run-silent.vbs`
do složky `shell:startup` (Win+R → `shell:startup`). Spustí se bez okna konzole.

### 3) Rozšíření prohlížeče (volitelné — jen pro hlasitost tabů)

Bez rozšíření funguje mixér aplikací normálně; jen nebudeš mít fadery pro
jednotlivé taby.

**Chrome / Edge**
1. `chrome://extensions` → zapni **Režim pro vývojáře**
2. **Načíst rozbalené** → vyber složku `extension/`

**Firefox**
1. `about:debugging#/runtime/this-firefox`
2. **Načíst dočasný doplněk** → vyber `extension/manifest.json`
   *(dočasné doplňky se při restartu Firefoxu odeberou; pro trvalou instalaci je
   potřeba doplněk podepsat přes [addons.mozilla.org](https://addons.mozilla.org))*

Pokud změníš port, nastav ho i v možnostech rozšíření — ukazuje tam rovnou, jestli
se na bridge připojilo.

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
k Windows audiu nedostane. Ověř to jedním příkazem:

```bat
py -3 mixer-bridge.pyz --selftest
:: nebo z repozitáře:  cd bridge && selftest.bat
```

Self-test odpoví přesně, kde to vázne:

```
1. Python              → je nainstalovaný pycaw? vidí Core Audio?
2. Bridge port         → poslouchá vůbec něco na 127.0.0.1:51234?
3. WebSocket handshake → nebrání spojení kontrola originu?
4. Živá data           → co bridge reálně hlásí za zařízení a kanály
```

Nejčastější nálezy:

| Co self-test napíše | Co s tím |
|---------------------|----------|
| `nothing is listening` | Bridge neběží — spusť `run.bat` a nech okno otevřené |
| `pycaw is NOT installed` | Spusť `install.bat`, nebo `py -3 -m pip install pycaw comtypes psutil` |
| `Core Audio call failed` | Spusť bridge znovu; pokud to trvá, pošli výpis |
| Vše OK, ale widget pořád nejede | Zkontroluj, že **Bridge Port** ve widgetu sedí s portem bridge |

Widget po pár neúspěšných pokusech sám přepne z „Connecting“ na **Bridge
offline** s číslem pokusu a portem, takže je hned vidět, na co se dívá.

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
