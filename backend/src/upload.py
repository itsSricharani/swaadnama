import json
import os
import uuid

import boto3
from botocore.config import Config

region = os.environ["AWS_REGION"]
s3 = boto3.client(
    "s3",
    region_name=region,
    endpoint_url=f"https://s3.{region}.amazonaws.com",
    config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
)
ALLOWED = {"mp3", "mp4", "m4a", "wav", "ogg", "webm", "flac", "amr"}


def reply(status, body):
    return {"statusCode": status, "body": json.dumps(body)}


def handler(event, context):
    try:
        ext = json.loads(event.get("body") or "{}").get("ext", "").lower()
    except (ValueError, AttributeError):
        return reply(400, {"error": "Invalid request"})
    if ext not in ALLOWED:
        return reply(400, {"error": "Unsupported audio type"})
    key = f"uploads/{uuid.uuid4()}.{ext}"
    url = s3.generate_presigned_url(
        "put_object",
        Params={"Bucket": os.environ["BUCKET"], "Key": key},
        ExpiresIn=300,
    )
    return reply(200, {"url": url, "key": key})