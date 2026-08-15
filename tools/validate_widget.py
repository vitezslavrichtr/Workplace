#!/usr/bin/env python3
"""
Offline validator for the App Volume Mixer iCUE widget.

The official `icuewidget validate` CLI is Windows-only, so this reimplements the
documented structural rules so the package can be checked on any platform:

  * required files and manifest fields
  * widget id format
  * <head> must be XML well-formed (iCUE parses it with a strict XML parser;
    a non-self-closed <meta>/<link> makes import fail with "Missing Title Element")
  * <title> present and localised, <link rel="icon"> present and resolvable
  * x-icue-groups valid JSON, non-empty, every referenced property declared
  * property `content` names unique and alphanumeric
  * every tr('...') key present in translation.json for every declared language
  * every referenced local asset exists (exact case)
  * index.html references icueEvents
  * no remote script/style/font references

Usage: python3 tools/validate_widget.py [widget-dir]
"""

import json
import os
import re
import sys
import xml.etree.ElementTree as ET

REQUIRED_MANIFEST_FIELDS = [
    "author", "id", "name", "description", "version", "preview_icon",
    "min_framework_version", "os", "supported_devices",
]
KNOWN_DEVICE_TYPES = {"dashboard_lcd", "pump_lcd", "keyboard_lcd"}
KNOWN_PROPERTY_TYPES = {
    "slider", "switch", "color", "combobox", "search-combobox", "tab-buttons",
    "textfield", "media-selector", "sensors-combobox", "sensors-factory",
}
VOID_ELEMENTS = [
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
]

errors = []
warnings = []


def fail(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def read(path):
    with open(path, "r", encoding="utf-8") as fh:
        return fh.read()


def check_manifest(root):
    path = os.path.join(root, "manifest.json")
    if not os.path.isfile(path):
        fail("manifest.json is missing")
        return None
    try:
        manifest = json.loads(read(path))
    except ValueError as exc:
        fail("manifest.json is not valid JSON: %s" % exc)
        return None

    for field in REQUIRED_MANIFEST_FIELDS:
        if field not in manifest:
            fail("manifest.json is missing required field '%s'" % field)

    widget_id = manifest.get("id", "")
    if not re.match(r"^[a-z0-9.-]+$", widget_id):
        fail("manifest id %r must contain only lowercase a-z, 0-9, '-' and '.'" % widget_id)
    if widget_id.count(".") < 2:
        warn("manifest id %r is not reverse-DNS shaped (com.author.widget)" % widget_id)

    if not re.match(r"^\d+\.\d+\.\d+$", str(manifest.get("version", ""))):
        fail("manifest version %r must be semver major.minor.patch" % manifest.get("version"))

    if "min_app_version" not in manifest:
        warn("manifest.json has no min_app_version (the specification lists it as required)")

    os_list = manifest.get("os")
    if not isinstance(os_list, list) or not os_list:
        fail("manifest 'os' must be a non-empty array of objects")
    else:
        for entry in os_list:
            if not isinstance(entry, dict) or "platform" not in entry:
                fail("every manifest 'os' entry needs a 'platform' property")

    devices = manifest.get("supported_devices")
    if not isinstance(devices, list) or not devices:
        fail("manifest 'supported_devices' must be a non-empty array")
    else:
        for entry in devices:
            if not isinstance(entry, dict):
                fail("every supported_devices entry must be an object")
                continue
            if entry.get("type") not in KNOWN_DEVICE_TYPES:
                fail("unknown supported_devices type %r" % entry.get("type"))

    icon = manifest.get("preview_icon")
    if icon and not os.path.isfile(os.path.join(root, icon)):
        fail("manifest preview_icon %r does not exist" % icon)

    return manifest


def extract_head(html):
    match = re.search(r"<head\b[^>]*>(.*?)</head>", html, re.S | re.I)
    if not match:
        fail("index.html has no <head> section")
        return None
    return match.group(1)


def check_head_is_xml(head):
    """iCUE parses the head with a strict XML parser on import."""
    for tag in VOID_ELEMENTS:
        for m in re.finditer(r"<%s\b[^>]*>" % tag, head, re.I):
            if not m.group(0).rstrip().endswith("/>"):
                fail("<%s> in <head> is not self-closed -- iCUE's XML parser will "
                     "reject the widget with \"Missing Title Element\": %s"
                     % (tag, m.group(0)[:90]))

    # Script/style bodies are CDATA in HTML but not in XML; blank them out so the
    # XML check only judges the tag structure iCUE's parser walks.
    stripped = re.sub(r"<script\b[^>]*>.*?</script>", "", head, flags=re.S | re.I)
    stripped = re.sub(r"<style\b[^>]*>.*?</style>", "", stripped, flags=re.S | re.I)
    stripped = re.sub(r"<!--.*?-->", "", stripped, flags=re.S)
    try:
        ET.fromstring("<head>%s</head>" % stripped)
    except ET.ParseError as exc:
        fail("<head> is not XML well-formed: %s" % exc)


def parse_properties(head):
    props = []
    for m in re.finditer(r"<meta\b[^>]*name=[\"']x-icue-property[\"'][^>]*>", head, re.I):
        tag = m.group(0)
        attrs = dict(re.findall(r"([a-zA-Z-]+)\s*=\s*\"([^\"]*)\"", tag))
        props.append(attrs)
    return props


def check_properties(props):
    seen = set()
    for attrs in props:
        name = attrs.get("content", "")
        if not name:
            fail("an x-icue-property meta tag has no 'content' name")
            continue
        if not re.match(r"^[A-Za-z0-9]+$", name):
            fail("property name %r must be alphanumeric only (A-Z a-z 0-9)" % name)
        if name in seen:
            fail("duplicate property name %r" % name)
        seen.add(name)

        ptype = attrs.get("data-type")
        if ptype not in KNOWN_PROPERTY_TYPES:
            fail("property %r has unknown data-type %r" % (name, ptype))

        label = attrs.get("data-label", "")
        if "&" in label and "&amp;" not in label:
            fail("property %r label contains a raw '&'" % name)

        if ptype == "slider":
            for required in ("data-min", "data-max"):
                if required not in attrs:
                    warn("slider %r has no %s" % (name, required))
    return seen


def check_groups(head, declared):
    m = re.search(
        r"<script[^>]*id=[\"']x-icue-groups[\"'][^>]*>(.*?)</script>", head, re.S | re.I)
    if not m:
        warn("no x-icue-groups block; every property lands in the default panel")
        return []
    try:
        groups = json.loads(m.group(1))
    except ValueError as exc:
        fail("x-icue-groups is not valid JSON: %s" % exc)
        return []

    grouped = []
    for group in groups:
        if not isinstance(group, dict):
            fail("every x-icue-groups entry must be an object")
            continue
        if not group.get("title"):
            fail("an x-icue-groups entry has no title")
        members = group.get("properties")
        if not isinstance(members, list) or not members:
            fail("group %r must list at least one property" % group.get("title"))
            continue
        for name in members:
            if name not in declared:
                fail("group %r references undeclared property %r"
                     % (group.get("title"), name))
            grouped.append(name)

    for name in declared:
        if name not in grouped:
            warn("property %r is not in any group" % name)
    return groups


def check_personalization_order(groups):
    """Personalization must be the last group, in the documented order."""
    order = ["textColor", "accentColor", "backgroundColor", "backgroundMedia",
             "bgBrightness", "glassBlur", "transparency"]
    for index, group in enumerate(groups):
        members = group.get("properties", [])
        present = [p for p in members if p in order]
        if not present:
            continue
        if index != len(groups) - 1:
            fail("the personalization group must be the last group in x-icue-groups")
        expected = [p for p in order if p in present]
        if present != expected:
            fail("personalization properties are out of order: %s (expected %s)"
                 % (present, expected))


def check_title_and_icon(root, head):
    title = re.search(r"<title>(.*?)</title>", head, re.S | re.I)
    if not title:
        fail("index.html has no <title> element")
    elif not title.group(1).strip().startswith("tr("):
        fail("<title> must use tr('...') -- iCUE evaluates it and plain text "
             "renders as {} in the settings panel")

    icon = re.search(r"<link\b[^>]*rel=[\"']icon[\"'][^>]*>", head, re.I)
    if not icon:
        fail("index.html has no <link rel=\"icon\" />")
    else:
        href = re.search(r"href=[\"']([^\"']+)[\"']", icon.group(0))
        if href and not os.path.isfile(os.path.join(root, href.group(1))):
            fail("widget icon %r does not exist" % href.group(1))


def check_local_assets(root, html):
    for attr in re.findall(r"(?:src|href)=[\"']([^\"']+)[\"']", html):
        if attr.startswith(("http://", "https://", "data:", "#", "//")):
            if not attr.startswith("data:"):
                fail("remote asset reference is not allowed in a widget: %s" % attr)
            continue
        rel = attr.split("?")[0].split("#")[0]
        if not rel:
            continue
        if not os.path.isfile(os.path.join(root, rel)):
            fail("referenced asset %r does not exist (paths are case-sensitive)" % rel)


def check_translations(root, html):
    keys = set(re.findall(r"tr\(\s*'((?:[^'\\]|\\.)*)'\s*\)", html))
    keys |= set(re.findall(r'tr\(\s*"((?:[^"\\]|\\.)*)"\s*\)', html))
    keys = {k.replace("\\'", "'") for k in keys}

    path = os.path.join(root, "translation.json")
    if not os.path.isfile(path):
        if keys:
            fail("index.html uses tr() but translation.json is missing")
        return
    try:
        table = json.loads(read(path))
    except ValueError as exc:
        fail("translation.json is not valid JSON: %s" % exc)
        return

    if "en" not in table:
        fail("translation.json must contain the required 'en' language")

    for lang, block in table.items():
        strings = block.get("translation", {})
        missing = sorted(k for k in keys if k not in strings)
        if missing:
            fail("translation.json[%s] is missing %d key(s): %s"
                 % (lang, len(missing), ", ".join(repr(m)[:60] for m in missing[:5])))
    return keys


def check_scripts(root, html):
    if not re.search(r"\bicueEvents\s*=", html):
        js = ""
        for src in re.findall(r"<script[^>]*src=[\"']([^\"']+)[\"']", html):
            path = os.path.join(root, src)
            if os.path.isfile(path):
                js += read(path)
        if not re.search(r"\bicueEvents\s*=", js):
            fail("neither index.html nor its scripts reference icueEvents -- "
                 "iCUE's import validator rejects this")
        elif re.search(r"\b(var|let|const)\s+icueEvents\s*=", js):
            fail("icueEvents must be a bare assignment; var/let/const keeps it "
                 "local in iCUE's sandboxed context and breaks the event bridge")


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else "widget"
    root = os.path.abspath(root)
    if not os.path.isdir(root):
        print("not a directory: %s" % root)
        return 2

    index = os.path.join(root, "index.html")
    if not os.path.isfile(index):
        fail("index.html is missing")
        print_report(root)
        return 1

    html = read(index)
    check_manifest(root)
    head = extract_head(html)
    if head is not None:
        check_head_is_xml(head)
        declared = check_properties(parse_properties(head))
        groups = check_groups(head, declared)
        check_personalization_order(groups)
        check_title_and_icon(root, head)
    check_local_assets(root, html)
    check_translations(root, html)
    check_scripts(root, html)

    return print_report(root)


def print_report(root):
    print("Validating %s" % root)
    for w in warnings:
        print("  WARN  %s" % w)
    for e in errors:
        print("  FAIL  %s" % e)
    if errors:
        print("\n%d error(s), %d warning(s)" % (len(errors), len(warnings)))
        return 1
    print("\nOK - %d warning(s), no errors" % len(warnings))
    return 0


if __name__ == "__main__":
    sys.exit(main())
