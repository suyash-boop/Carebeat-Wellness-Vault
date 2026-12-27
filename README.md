<p align="center">
  <img src="app/assets/brand/carebeat-logo.png" alt="CareBeat" width="140" />
</p>

<h1 align="center">CareBeat</h1>

<p align="center">
  The voice companion that turns heart recovery into a daily habit, in Hindi and English.
</p>

<p align="center">
  Wellness Vault · Open Innovation · Team Fables
</p>

---

## The problem

After a heart attack, recovery depends on small things done every day: taking medicines on time, resting well, noticing how you feel and asking for help early. The hospital gives the advice once. At home, patients are often left to manage it alone, with apps that are mostly in English and full of numbers.

## What CareBeat does

- **Voice companion.** Speak in Hindi, English or Hinglish. Answers use the patient's own medicines and their doctor's instructions, and are read aloud.
- **Daily check-in.** "How do you feel today?" in one tap.
- **Medicine reminders.** The assistant can suggest a reminder; nothing is saved until the patient confirms it.
- **Overnight heart report.** A simple morning view of the night, with a week and 15-day view.
- **Doctor view.** The doctor looks at the flagged moments and sends a note back to the patient.
- **Get Help.** Call 112, call family, or open WhatsApp with an SOS message ready.
- **Emergency first.** Phrases like "chest pain" or "सीने में दर्द" skip the AI and open Get Help, even offline.
- **Nearby hospitals** from OpenStreetMap, with directions.

CareBeat supports recovery. **It does not diagnose, predict or prevent heart attacks.**

## Where it stands today

The app, voice assistant, check-ins, reminders, SOS and doctor view work today. Overnight recordings are simulated for now: CarePatch, our overnight ECG patch, is a proposed hardware design.

CareBeat won 1st place out of 117 teams at an earlier hackathon in October 2026.

## In this repository

| Folder    | What it is                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------- |
| `app/`    | The mobile and web app: Expo, React Native, TypeScript                                                   |
| `server/` | API for accounts, profile, voice assistant, reminders, check-ins, hospitals and SOS: Express, TypeScript |

```mermaid
flowchart LR
  App["CareBeat app"] -->|HTTPS| API["CareBeat API"]
  App -. emergency check on the phone .-> Help["Get Help · Call 112"]
  API --> Gate["Emergency gate"] --> LLM["Gemini or Groq"]
  API --> Voice["Sarvam speech"]
  API --> Maps["OpenStreetMap"]
  API --> DB[("PostgreSQL + Valkey")]
```

## Tech stack

React Native (Expo), TypeScript, Expo Router, Reanimated, i18next, zustand · Node, Express, Prisma, PostgreSQL, Valkey, Zod · Gemini, Groq, Sarvam AI

## Safety and privacy

- Emergency handling never waits for the AI, the network or GPS.
- The AI never starts, stops or changes a medicine.
- Contact phone numbers are encrypted, and voice recordings and conversations are not stored.
- Each install gets a random device token; the server keeps only its hash.

## Acknowledgements

Speech by [Sarvam AI](https://www.sarvam.ai/). Hospital data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Built with [Expo](https://expo.dev).

© 2026 Team Fables. All rights reserved.
