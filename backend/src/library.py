import json
import os
import re
import time

import boto3
from boto3.dynamodb.conditions import Key

table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
OWNER = re.compile(r"[0-9a-f-]{36}")
ITEM_ID = re.compile(r"\d{10,25}")


def reply(status, body):
    return {"statusCode": status, "body": json.dumps(body, ensure_ascii=False)}


def handler(event, context):
    try:
        body = json.loads(event.get("body") or "{}")
        owner = str(body["owner"])
    except (ValueError, KeyError, TypeError):
        return reply(400, {"error": "Invalid request"})
    if not OWNER.fullmatch(owner):
        return reply(400, {"error": "Invalid request"})
    path = event.get("rawPath", "")

    if path.endswith("/save"):
        recipe = body.get("recipe")
        if not isinstance(recipe, dict) or len(json.dumps(recipe)) > 30000:
            return reply(400, {"error": "Invalid recipe"})
        item_id = str(time.time_ns())
        table.put_item(Item={
            "owner": owner,
            "id": item_id,
            "speaker": str(body.get("speaker", ""))[:60],
            "recipe": json.dumps(recipe, ensure_ascii=False),
        })
        return reply(200, {"id": item_id})

    if path.endswith("/list"):
        res = table.query(KeyConditionExpression=Key("owner").eq(owner), ScanIndexForward=False, Limit=40)
        items = [{"id": i["id"], "speaker": i.get("speaker", ""), "recipe": json.loads(i["recipe"])} for i in res["Items"]]
        return reply(200, {"items": items})

    if path.endswith("/delete"):
        item_id = str(body.get("id", ""))
        if not ITEM_ID.fullmatch(item_id):
            return reply(400, {"error": "Invalid request"})
        table.delete_item(Key={"owner": owner, "id": item_id})
        return reply(200, {"ok": True})

    return reply(404, {"error": "Not found"})