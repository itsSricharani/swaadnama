import json

import boto3

from norms import LIMITS

client = boto3.client("bedrock-runtime")
MODEL = "apac.amazon.nova-micro-v1:0"

PROMPT = f"""Convert a home cook's spoken recipe (Hindi, Bengali, Marathi, Telugu, Hinglish or English) into JSON.
Reply with ONLY JSON, in English:
{{"dish": str, "servings": int, "ingredients": [{{"name": str, "category": "salt|sugar|fat|spice|grain|other",
"original": str, "vague": bool, "best_guess": number, "min": number, "max": number,
"unit": "g|ml|piece", "confidence": "high|medium|low", "reason": str}}], "steps": [str]}}
"original" is the cook's exact quantity words. Do not invent ingredients. Assume 4 servings if unsaid.
Typical g or ml per serving: {json.dumps(LIMITS)}"""


def reply(status, body):
    return {"statusCode": status, "body": json.dumps(body, ensure_ascii=False)}


def clean(recipe):
    servings = max(1, min(int(recipe["servings"]), 50))
    recipe["servings"] = servings
    for item in recipe["ingredients"]:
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
        return reply(200, clean(recipe))
    except (ValueError, KeyError, TypeError):
        return reply(502, {"error": "Could not read the recipe, please retry"})