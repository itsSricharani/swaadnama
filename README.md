# Swaadnama: family recipes, in real measurements

> Record a family member cooking and get back a recipe anyone can follow, with their *thoda sa* and *mutthi bhar* turned into real grams and millilitres, and their voice saved alongside.

**Live app:** [https://swaadnama-ag9egr.amplify.app/] 
**Demo video:** [yet-to-be-added] 
 **Built for:** AWS × WeMakeDevs Winter Hacks (Dec 17–20, 2026)

## The problem
Families gather for Lohri, Pongal, Sankranti and Christmas and want the dish a grandparent makes by heart. But the recipe exists only in speech: *"thoda sa namak", "ek mutthi kaju", "andaaz se cheeni."* When that person is gone, the recipe is gone. The hard part is that the same words mean different amounts in different dishes: a little water is about 60 ml in tea for two and about 200 ml in a sabzi for four.

## What it does
1. Enter the speaker's name and language (Hindi/Hinglish, Bengali, Marathi or Telugu).
2. **Speak** (a voice-reactive orb with live subtitles in Chrome) or **paste** text.
3. The recording is saved to S3 and transcribed. The text stays editable so misheard words can be fixed.
4. **Make recipe** turns it into a structured recipe: dish, servings, ingredients and steps, in English.
5. Every vague quantity becomes a best guess, a range and a reason, for example "thoda sa ghee → ~30 g (20–40 g)". Low-confidence guesses are flagged *check this one by taste*.
6. The recipe opens on its own page with a servings slider that rescales everything, plus Share and Print.
7. Each recipe, and its recording, is saved automatically to a **library** shown as books on shelves. Opening a book plays the voice at the top.

## How "thoda sa" becomes grams
The language model is not the only source of numbers:
- `backend/src/measures.py`: a fixed table for household units (katori, glass, chamach, mutthi, chutki, inch), including common Devanagari words.
- `backend/src/norms.py`: sane per-serving limits for salt, sugar, fat, spices and grains. Estimates outside the limit are clamped and marked low confidence.
- Servings are computed in code from the main ingredient when the speaker doesn't say.
- The prompt is dish-aware and includes a Hindi kitchen glossary.

## Architecture
```mermaid
flowchart LR
  U[Browser: site on Amplify] -->|/upload-url| L1[Lambda: upload]
  L1 --> S3[(S3 bucket)]
  U -->|presigned PUT| S3
  U -->|/transcribe| L2[Lambda: transcribe]
  L2 -->|presigned GET| W[Whisper large-v3 via Groq]
  U -->|/recipe| L3[Lambda: extract]
  L3 --> BR[Amazon Bedrock: Nova Lite]
  U -->|/library/*| L4[Lambda: library]
  L4 --> DB[(DynamoDB)]
  L4 --> S3
```
All backend resources are in `ap-southeast-2` and defined in one SAM template.

## How AWS is used
| Service | Role |
|---|---|
| AWS Amplify Hosting | Hosts the website; redeploys on every push to `main` |
| Amazon API Gateway (HTTP API) | Public API for four routes' worth of functions, throttled to 5 req/s (burst 10) |
| AWS Lambda (Python 3.14) | Four functions: upload URLs, transcription, recipe extraction, library |
| Amazon S3 | Browser uploads through presigned URLs. `uploads/` expires after 1 day; `library/` keeps recordings of saved recipes until the recipe is removed. The bucket is private. |
| Amazon Bedrock (Nova Lite, Converse API) | Turns the transcript into structured JSON with estimates, ranges and reasons |
| Amazon DynamoDB (on-demand) | Stores saved recipes per browser ID |
| AWS CloudFormation / IAM | Stack management and least-privilege roles per function |

**AWS open source:** AWS SAM CLI (build and deploy) and the AWS SDK for Python, boto3.

## Tech stack
Plain HTML, CSS and JavaScript (no framework), Python 3.14, AWS SAM.

## Project structure
```
backend/
  template.yaml        # all AWS resources
  src/                 # upload.py, transcribe.py, extract.py, library.py, measures.py, norms.py
frontend/
  index.html           # kolam intro and scroll landing page
  app.html             # recipe studio (speak or paste)
  recipe.html          # finished recipe
  library.html         # shelves of saved recipes
  *.css, *.js, images/, fonts/
amplify.yml            # static-site hosting config
```

## Run it yourself
Requires an AWS account, the AWS CLI and SAM CLI, and a free Groq API key.
```bash
cd backend
sam build
sam deploy --guided --parameter-overrides GroqKey=YOUR_KEY   # region ap-southeast-2
```
Copy the `ApiUrl` output into the `API` constant at the top of `frontend/app.js` and `frontend/lib.js`, then serve locally:
```bash
python -m http.server 8000 --directory frontend
```
No secrets are stored in the repo; the Groq key is passed at deploy time as a `NoEcho` parameter.

## Honest limits
- **Amazon Transcribe is not used.** My AWS account sits under an organisation service control policy that denies it. Audio still goes through S3 and Lambda, and Lambda calls Whisper large-v3 through the Groq API. Live subtitles use the browser's speech recognition, which works in Chrome only.
- **Accuracy varies by language.** Hindi and Hinglish are strongest, Telugu is weaker. The editable transcript exists for this reason.
- **No login.** Each browser gets a random private ID, so the library is per browser and does not follow you across devices.
- **Estimates are guides, not lab measurements.** Uncertain ones are flagged.
- The API is public but throttled.

## Credits and licences
- Whisper large-v3 (OpenAI, MIT) via the Groq API
- boto3 and AWS SAM CLI (Apache-2.0)
- Fonts: Ananda Neptouch (check licence before redistribution), Mukta and Tiro Devanagari Hindi (SIL OFL 1.1)
- Kitchen image and logo: generated by google gemini.

## AI tools used
All system architecture, feature scoping, UI/UX direction, and testing workflows were authored by me. I leveraged Claude (Anthropic) as a development accelerator for drafting modular code blocks, which I individually tested, refined, and committed.

## Timeline
Built solo between Dec 17 and Dec 20, 2026; the commit history reflects the work as it happened.