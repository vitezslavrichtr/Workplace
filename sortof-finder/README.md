# Sortof Finder

Photoshop skript, který po stisku klávesové zkratky otevře vyhledávací okno.
Napíšeš název vrstvy a skript ji v panelu Layers označí.

- **Nezáleží na velikosti písmen**: `fnatic`, `FNATIC` i `FnAtIc` najdou vrstvu `FNATIC`
- **Nezáleží ani na diakritice**: `muj tym` najde `Můj Tým`
- Prohledává i vrstvy **uvnitř skupin** a vedle výsledku ukáže, ve které skupině vrstva je
- Výsledky se filtrují **průběžně**, jak píšeš
- Najde i skryté vrstvy (a jejich viditelnost nemění)

## Instalace

1. Zkopíruj `Sortof Finder.jsx` do složky se skripty Photoshopu:
   - **Windows:** `C:\Program Files\Adobe\Adobe Photoshop 2025\Presets\Scripts\`
   - **macOS:** `/Applications/Adobe Photoshop 2025/Presets/Scripts/`

   (Místo `2025` doplň svoji verzi. Na Windows může být potřeba potvrdit práva administrátora.)
2. Restartuj Photoshop.
3. Skript se objeví v menu **File → Scripts → Sortof Finder...**

## Nastavení zkratky

1. **Edit → Keyboard Shortcuts...** (`Alt+Shift+Ctrl+K` / `Opt+Shift+Cmd+K`)
2. *Shortcuts For:* **Application Menus**
3. Rozbal **File** a sjeď dolů na **Scripts → Sortof Finder...**
4. Klikni do sloupce se zkratkou a stiskni zkratku, kterou chceš (třeba `Ctrl+Shift+F`)
5. Potvrď **OK**. Photoshop se může zeptat, jestli chceš uložit novou sadu zkratek.

## Ovládání

| Klávesa | Akce |
|---|---|
| psaní | filtruje vrstvy |
| `↑` / `↓` | pohyb ve výsledcích |
| `PageUp` / `PageDown` | skok o 10 výsledků |
| `Enter` | označí vybranou vrstvu a zavře okno |
| dvojklik | označí vrstvu |
| `Esc` | zavře okno bez změny |

Výsledky jsou seřazené takhle: nejdřív přesná shoda, pak názvy, které hledaným textem
začínají, a pak ty, které ho jen obsahují. Skupiny mají před názvem `[G]`.
