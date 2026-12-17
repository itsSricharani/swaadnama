import json
import os
import re
import urllib.request
import uuid

from upload import reply, s3


def handler(event, context):
    try:
        body = json.loads(event.get("body") or "{}")
        key, lang = body["key"], body["lang"][:2]
    except (ValueError, KeyError, TypeError):
        return reply(400, {"error": "Invalid request"})
    if not re.fullmatch(r"uploads/[0-9a-f-]+\.webm", key) or lang not in ("hi", "bn", "mr", "te"):
        return reply(400, {"error": "Invalid request"})
    link = s3.generate_presigned_url(
        "get_object", Params={"Bucket": os.environ["BUCKET"], "Key": key}, ExpiresIn=300)
    edge = uuid.uuid4().hex
    fields = {"model": "whisper-large-v3", "language": lang, "url": link}
    form = "".join(
        f'--{edge}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'
        for n, v in fields.items()) + f"--{edge}--\r\n"
    request = urllib.request.Request(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        data=form.encode(),
        headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}",
                 "Content-Type": f"multipart/form-data; boundary={edge}",
                 "User-Agent": "swaadnama"})
    try:
        with urllib.request.urlopen(request, timeout=25) as res:
            return reply(200, {"text": json.load(res)["text"]})
    except OSError as error:
        print(error)
        return reply(502, {"error": "Transcription failed"})