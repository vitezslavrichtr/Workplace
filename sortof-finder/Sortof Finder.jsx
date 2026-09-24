#target photoshop
/*
<javascriptresource>
<name>Sortof Finder...</name>
<about>Sortof Finder - quickly find and select a layer by name.</about>
<enableinfo>true</enableinfo>
</javascriptresource>
*/

// Sortof Finder
// Search for a layer by name (case- and accent-insensitive) and select it.
// Install into Photoshop's Presets/Scripts folder, then assign a shortcut
// via Edit > Keyboard Shortcuts > Application Menus > File > Scripts.

app.bringToFront();

(function () {
    var MAX_RESULTS = 300;

    function sTID(s) { return stringIDToTypeID(s); }

    if (!app.documents.length) {
        alert("Sortof Finder: no document is open.");
        return;
    }

    // ---------------------------------------------------------------- text

    var ACCENTS = {
        "\u00e1": "a", "\u00e4": "a", "\u00e0": "a", "\u00e2": "a", "\u00e3": "a", "\u00e5": "a",
        "\u010d": "c", "\u00e7": "c", "\u0107": "c",
        "\u010f": "d",
        "\u00e9": "e", "\u011b": "e", "\u00eb": "e", "\u00e8": "e", "\u00ea": "e",
        "\u00ed": "i", "\u00ef": "i", "\u00ec": "i", "\u00ee": "i",
        "\u013e": "l", "\u013a": "l", "\u0142": "l",
        "\u0148": "n", "\u00f1": "n", "\u0144": "n",
        "\u00f3": "o", "\u00f6": "o", "\u00f2": "o", "\u00f4": "o", "\u00f5": "o", "\u00f8": "o",
        "\u0159": "r", "\u0155": "r",
        "\u0161": "s", "\u015b": "s", "\u00df": "ss",
        "\u0165": "t",
        "\u00fa": "u", "\u016f": "u", "\u00fc": "u", "\u00f9": "u", "\u00fb": "u",
        "\u00fd": "y", "\u00ff": "y",
        "\u017e": "z", "\u017a": "z", "\u017c": "z"
    };

    // Lowercase, strip accents and collapse whitespace so "FNATIC",
    // "fnatic" and "Fnatic" all match the same layer.
    function normalize(str) {
        var s = String(str).toLowerCase();
        var out = "";
        for (var i = 0; i < s.length; i++) {
            var ch = s.charAt(i);
            out += ACCENTS.hasOwnProperty(ch) ? ACCENTS[ch] : ch;
        }
        return out.replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
    }

    // --------------------------------------------------------------- layers

    function getLayerProperty(index, key) {
        var ref = new ActionReference();
        ref.putProperty(sTID("property"), sTID(key));
        ref.putIndex(sTID("layer"), index);
        return executeActionGet(ref);
    }

    function hasBackgroundLayer() {
        try {
            app.activeDocument.backgroundLayer;
            return true;
        } catch (e) {
            return false;
        }
    }

    // Collects every layer and group in the active document, in the same
    // top-to-bottom order as the Layers panel, using Action Manager for speed.
    function collectLayers() {
        var ref = new ActionReference();
        ref.putProperty(sTID("property"), sTID("numberOfLayers"));
        ref.putEnumerated(sTID("document"), sTID("ordinal"), sTID("targetEnum"));
        var count = executeActionGet(ref).getInteger(sTID("numberOfLayers"));
        var first = hasBackgroundLayer() ? 0 : 1;

        var layers = [];
        var groupStack = [];

        for (var i = count; i >= first; i--) {
            var section = typeIDToStringID(
                getLayerProperty(i, "layerSection").getEnumerationValue(sTID("layerSection"))
            );

            // Hidden marker that closes a group.
            if (section === "layerSectionEnd") {
                groupStack.pop();
                continue;
            }

            var name = getLayerProperty(i, "name").getString(sTID("name"));
            var id = getLayerProperty(i, "layerID").getInteger(sTID("layerID"));
            var isGroup = section === "layerSectionStart";

            layers.push({
                name: name,
                key: normalize(name),
                id: id,
                isGroup: isGroup,
                path: groupStack.join(" / ")
            });

            if (isGroup) groupStack.push(name);
        }
        return layers;
    }

    function selectLayerById(id) {
        var ref = new ActionReference();
        ref.putIdentifier(sTID("layer"), id);
        var desc = new ActionDescriptor();
        desc.putReference(sTID("null"), ref);
        desc.putBoolean(sTID("makeVisible"), false);
        executeAction(sTID("select"), desc, DialogModes.NO);
    }

    // --------------------------------------------------------------- search

    // Exact matches first, then prefix matches, then substring matches.
    // Within each tier, keep the Layers panel order.
    function search(layers, query) {
        var q = normalize(query);
        if (!q) return layers.slice(0, MAX_RESULTS);

        var exact = [], prefix = [], contains = [];
        for (var i = 0; i < layers.length; i++) {
            var pos = layers[i].key.indexOf(q);
            if (pos < 0) continue;
            if (layers[i].key === q) exact.push(layers[i]);
            else if (pos === 0) prefix.push(layers[i]);
            else contains.push(layers[i]);
        }
        return exact.concat(prefix, contains).slice(0, MAX_RESULTS);
    }

    // ------------------------------------------------------------------- UI

    var layers;
    try {
        layers = collectLayers();
    } catch (e) {
        alert("Sortof Finder: could not read layers.\n" + e);
        return;
    }

    var win = new Window("dialog", "Sortof Finder");
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 12;

    var input = win.add("edittext", undefined, "");
    input.preferredSize = [360, 24];
    input.helpTip = "Type a layer name (case doesn't matter)";

    var list = win.add("listbox", undefined, [], { multiselect: false });
    list.preferredSize = [360, 320];

    var status = win.add("statictext", undefined, "");
    status.alignment = ["fill", "top"];

    var buttons = win.add("group");
    buttons.alignment = ["right", "top"];
    var cancelBtn = buttons.add("button", undefined, "Cancel", { name: "cancel" });
    var okBtn = buttons.add("button", undefined, "Select", { name: "ok" });
    win.defaultElement = okBtn;
    win.cancelElement = cancelBtn;

    var results = [];

    function label(layer) {
        var text = (layer.isGroup ? "[G] " : "") + layer.name;
        if (layer.path) text += "      \u2014 " + layer.path;
        return text;
    }

    function refresh() {
        results = search(layers, input.text);
        list.removeAll();
        for (var i = 0; i < results.length; i++) {
            list.add("item", label(results[i]));
        }
        if (results.length) list.selection = 0;
        status.text = results.length
            ? results.length + (results.length === MAX_RESULTS ? "+" : "") + " match(es)"
            : "No layer found";
        okBtn.enabled = results.length > 0;
    }

    function moveSelection(delta) {
        if (!results.length) return;
        var idx = list.selection ? list.selection.index : 0;
        idx = Math.max(0, Math.min(results.length - 1, idx + delta));
        list.selection = idx;
    }

    input.onChanging = refresh;

    // Arrow keys in the search field move through the results.
    input.addEventListener("keydown", function (e) {
        if (e.keyName === "Down") { moveSelection(1); e.preventDefault(); }
        else if (e.keyName === "Up") { moveSelection(-1); e.preventDefault(); }
        else if (e.keyName === "PageDown") { moveSelection(10); e.preventDefault(); }
        else if (e.keyName === "PageUp") { moveSelection(-10); e.preventDefault(); }
    });

    list.onDoubleClick = function () { win.close(1); };

    win.onShow = function () { input.active = true; };

    refresh();

    if (win.show() !== 1 || !results.length) return;

    var chosen = results[list.selection ? list.selection.index : 0];
    try {
        selectLayerById(chosen.id);
    } catch (e) {
        alert("Sortof Finder: could not select \"" + chosen.name + "\".\n" + e);
    }
})();
