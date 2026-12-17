import re

NUMBERS = {"aadha": 0.5, "ek": 1, "dedh": 1.5, "do": 2, "dhai": 2.5,
           "teen": 3, "chaar": 4, "char": 4, "paanch": 5}

UNITS = {"kilo": (1000, "g"), "kg": (1000, "g"), "litre": (1000, "ml"), "liter": (1000, "ml"),
         "cup": (170, "ml"), "glass": (170, "ml"), "katori": (150, "ml"), "chamach": (5, "ml"),
         "mutthi": (30, "g"), "chutki": (0.5, "g"), "inch": (12, "g")}
EXACT = {"kilo", "kg", "litre", "liter"}

HINDI = {"आधा": "aadha", "एक": "ek", "डेढ़": "dedh", "दो": "do", "ढाई": "dhai",
         "तीन": "teen", "चार": "chaar", "पांच": "paanch", "पाँच": "paanch",
         "किलो": "kilo", "लीटर": "litre", "कप": "cup", "गिलास": "glass",
         "कटोरी": "katori", "चम्मच": "chamach", "मुट्ठी": "mutthi",
         "चुटकी": "chutki", "इंच": "inch", "बड़ा": "bada", "बड़े": "bade"}


def convert(item):
    phrase = str(item.get("original", "")).lower()
    for hindi, latin in HINDI.items():
        phrase = phrase.replace(hindi, latin)
    unit = next((u for u in UNITS if re.search(rf"\b{u}\b", phrase)), None)
    if not unit and item.get("unit") != "piece":
        return False
    words = re.findall(r"\d+(?:\.\d+)?|[a-z]+", phrase)
    nums = [NUMBERS[w] if w in NUMBERS else float(w) for w in words if w in NUMBERS or w[0].isdigit()]
    if not nums and not unit:
        return False
    size, out = UNITS.get(unit, (1, "piece"))
    if unit == "chamach" and re.search(r"\bbad[ae]\b", phrase):
        size = 15
    if unit in ("cup", "katori", "chamach") and item.get("category") in ("salt", "sugar", "spice", "grain"):
        size, out = size * 0.85, "g"
    low, high = min(nums or [1]) * size, max(nums or [1]) * size
    best = (low + high) / 2
    vague = low != high or (unit is not None and unit not in EXACT)
    if vague and low == high:
        low, high = best * 0.85, best * 1.15
    item.update(min=low, best_guess=best, max=high, unit=out, vague=vague,
                confidence="medium" if vague else "high",
                reason=f"Standard size for {unit}" if unit else "Counted from the cook's words")
    return True