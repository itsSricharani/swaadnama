import json
import re
import boto3
from norms import LIMITS
from measures import convert

client = boto3.client("bedrock-runtime")
MODEL = "apac.amazon.nova-lite-v1:0"

PROMPT = f"""Convert a home cook's spoken recipe (Hindi, Bengali, Marathi, Telugu, Hinglish or English) into JSON.
Reply with ONLY JSON. Write dish, ingredient names, reasons and steps in ENGLISH; only "original" keeps the cook's words.
{{"dish": str, "servings": int, "servings_said": bool,"ingredients": [{{"name": str, "category": "salt|sugar|fat|spice|grain|vegetable|other",
"original": str, "vague": bool, "best_guess": number, "min": number, "max": number,
"unit": "g|ml|piece", "confidence": "high|medium|low", "reason": str}}], "steps": [str]}}
"original" is the cook's exact quantity words. Set "vague" to true for any quantity that is not an exact measure.
Never invent ingredients or steps. Spoons, bowls and pans are measures or tools, not ingredients.
Glossary: badaam=almonds, kaju=cashews, kishmish=raisins, kaddukas=grate, bhoonna=saute,
"ek chamach aur ghee"=one more spoon of ghee. 1 cup = 170 ml,1 katori=150 ml, 1 glass=250 ml, 1 chamach=5 ml,
1 mutthi=30 g.
chai patti=black tea leaves (category spice), koot=crush (not grate), sardiyan=winter.
List each ingredient once, adding up repeated amounts.
If servings are unsaid, estimate them from the main ingredient (about 150 to 200 g of vegetable,
or 60 to 80 g of dry grain, per serving).
Typical g or ml per serving: {json.dumps(LIMITS)}"""


def reply(status, body):
    return {"statusCode": status, "body": json.dumps(body, ensure_ascii=False)}

SAID = re.compile(r"(\d+)\s*(log|logon|people|persons|servings)", re.I)
def estimate_servings(recipe, text):
    said = SAID.search(text)
    if said:
        return int(said[1])
    main = [
        i for i in recipe["ingredients"]
        if i.get("unit") == "g" and i.get("category") in ("grain", "vegetable", "other")
    ]
    liquid = sum(
        float(i["best_guess"]) for i in recipe["ingredients"]
        if i.get("unit") == "ml" and re.search("water|milk", i.get("name", ""), re.I)
    )
    if liquid and all(float(i["best_guess"]) < 100 for i in main):
        return max(1, round(liquid / 150))
    
    if not main:
        return int(recipe["servings"])
    top = max(main, key=lambda i: float(i["best_guess"]))
    per_serving = 70 if top["category"] == "grain" else 175
    return round(float(top["best_guess"]) / per_serving)


def clean(recipe,text):
    servings = max(1, min(estimate_servings(recipe,text), 50))
    recipe["servings"] = servings
    for item in recipe["ingredients"]:
        if convert(item):
            continue
        low, best, high = sorted(float(item[k]) for k in ("min", "best_guess", "max"))
        limit = LIMITS.get(item.get("category"))
        if item.get("vague") and limit and item.get("unit") in ("g", "ml"):
            floor, cap = limit[0] * servings, limit[1] * servings
            fixed = [max(floor, min(v, cap)) for v in (low, best, high)]
            if fixed != [low, best, high]:
                item["confidence"] = "low"
            low, best, high = fixed
        item.update(min=low, best_guess=best, max=high)
    return recipe


def handler(event, context):
    try:
        text = json.loads(event.get("body") or "{}")["text"].strip()
    except (ValueError, KeyError, TypeError, AttributeError):
        return reply(400, {"error": "Send some text"})
    if not 10 <= len(text) <= 4000:
        return reply(400, {"error": "Text must be 10 to 4000 characters"})
    result = client.converse(
        modelId=MODEL,
        system=[{"text": PROMPT}],
        messages=[{"role": "user", "content": [{"text": text}]}],
        inferenceConfig={"maxTokens": 2500, "temperature": 0.1},
    )
    output = result["output"]["message"]["content"][0]["text"]
    try:
        recipe = json.loads(output[output.index("{"): output.rindex("}") + 1])
        return reply(200, clean(recipe,text))
    except (ValueError, KeyError, TypeError):
        return reply(502, {"error": "Could not read the recipe, please retry"})