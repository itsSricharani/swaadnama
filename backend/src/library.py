import json
import os
import re
import time

import boto3
from upload import s3

from boto3.dynamodb.conditions import Key

table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
OWNER = re.compile(r"[0-9a-f-]{36}")
ITEM_ID = re.compile(r"\d{10,25}")
BUCKET = os.environ["BUCKET"]
AUDIO = re.compile(r"uploads/[0-9a-f-]{36}\.webm")


def link(key):
    if not key:
        return ""
    return s3.generate_presigned_url("get_object", Params={"Bucket": BUCKET, "Key": key}, ExpiresIn=3600)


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
        audio_key = ""
        source = str(body.get("audioKey", ""))
        if AUDIO.fullmatch(source):
            target = f"library/{owner}/{item_id}.webm"
            try:
                size = s3.head_object(Bucket=BUCKET, Key=source)["ContentLength"]
                if size <= 15_000_000:
                    s3.copy_object(Bucket=BUCKET, Key=target, CopySource={"Bucket": BUCKET, "Key": source})
                    audio_key = target
            except Exception as error:
                print(error)
        table.put_item(Item={
            "owner": owner,
            "id": item_id,
            "speaker": str(body.get("speaker", ""))[:60],
            "audio": audio_key,
            "recipe": json.dumps(recipe, ensure_ascii=False),
        })
        return reply(200, {"id": item_id})

    if path.endswith("/list"):
        res = table.query(KeyConditionExpression=Key("owner").eq(owner), ScanIndexForward=False, Limit=40)
        items = [{"id": i["id"], "speaker": i.get("speaker", ""), "recipe": json.loads(i["recipe"]), "audio": link(i.get("audio"))} for i in res["Items"]]
        return reply(200, {"items": items})

    if path.endswith("/delete"):
        item_id = str(body.get("id", ""))
        if not ITEM_ID.fullmatch(item_id):
            return reply(400, {"error": "Invalid request"})
        found = table.get_item(Key={"owner": owner, "id": item_id}).get("Item")
        if found and found.get("audio"):
            s3.delete_object(Bucket=BUCKET, Key=found["audio"])
        table.delete_item(Key={"owner": owner, "id": item_id})
        return reply(200, {"ok": True})

    return reply(404, {"error": "Not found"})