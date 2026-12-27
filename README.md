<p align="center">
  <img src="docs/cover.jpg" alt="CareBeat: overnight ECG patch, software that reads every beat, and a doctor who sees only what matters" />
</p>

<h1 align="center">CareBeat</h1>

<p align="center">
  An overnight ECG patch with a doctor in the loop,<br />
  for people recovering at home after a heart attack.
</p>

<p align="center">
  <a href="https://youtu.be/gMbcAs_KBG8"><b>Watch the demo (1:41)</b></a> · Wellness Vault · Open Innovation · Team Fables
</p>

---

## The problem

It's 3:26 at night. Someone's dadi, just home after a heart attack, is asleep. Her heart starts racing, keeps going for three minutes and settles down on its own. In the morning she says she slept fine. Nobody ever finds out.

After a heart attack you see your doctor for a few minutes every few weeks. At night, nobody is checking. A Holter monitor usually comes off after a day or two, and a smartwatch only takes a short ECG when you ask it to.

## How CareBeat works

1. **Record.** CarePatch, our ECG patch design, goes on the chest before bed and comes off in the morning.
2. **Find.** The night is compared with that person's own earlier nights, and the moments that look different are flagged.
3. **Review.** The doctor sees only those moments, each with a 10-second ECG strip, and writes a short note.
4. **Tell.** The note reaches the patient's phone, next to a simple report in Hindi or English.

So instead of 6.5 hours of ECG, the doctor looks at 10 seconds.

<p align="center">
  <img src="docs/doctor-review.jpg" alt="The app: a flagged fast heart rate at 3:26 am, the doctor's note, and the note in the patient's report" width="820" />
</p>

## CarePatch

<p align="center">
  <img src="docs/carepatch.jpg" alt="Exploded 3D view of the CarePatch design" width="640" />
</p>

A small stick-on patch designed around an **AD8232** ECG chip and an **ESP32**, with three electrodes and a battery for one full night. The patch is reused and only the electrodes are replaced. We estimate a prototype at about **₹2,500**. The picture is a 3D model of our design.

## Where it stands today

| Part                                        | Status                             |
| ------------------------------------------- | ---------------------------------- |
| App, night reports, doctor review, Call 112 | Working                            |
| Overnight ECG recordings                    | Simulated for now                  |
| CarePatch hardware                          | Designed and costed, not built yet |

Next, we want to build a bench version of the patch and test it with an ECG simulator.

CareBeat supports recovery. **It does not diagnose, predict or prevent heart attacks, and it is not a live alarm.** The night is reviewed after it syncs in the morning.

An earlier version of CareBeat won 1st place out of 117 teams at a hackathon in October 2026.

## In this repository

| Folder    | What it is                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------ |
| `app/`    | The Android and web app: heart report, doctor view with ECG strips, reviews, Get Help, voice assistant |
| `server/` | API for accounts, profile, voice assistant, reminders, check-ins, hospitals and SOS                    |

```mermaid
flowchart LR
  Patch["CarePatch (design)"] -. overnight ECG .-> App
  App["CareBeat app"] --> Doctor["Doctor view"]
  Doctor -->|note| App
  App -->|HTTPS| API["CareBeat API"]
  App -. checked on the phone .-> Help["Get Help · Call 112"]
  API --> Voice["Sarvam speech"]
  API --> LLM["Gemini or Groq"]
  API --> DB[("PostgreSQL + Valkey")]
```

## Tech stack

React Native (Expo), TypeScript, Expo Router, Reanimated, react-native-svg, i18next, zustand · Node, Express, Prisma, PostgreSQL, Valkey, Zod · Gemini, Groq, Sarvam AI

## Safety and privacy

- The software only points at moments. The decision always stays with the doctor.
- Get Help never waits for the AI, the network or GPS.
- The AI never starts, stops or changes a medicine.
- Contact phone numbers are encrypted, and voice recordings and conversations are not stored.

## Acknowledgements

Speech by [Sarvam AI](https://www.sarvam.ai/). Hospital data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Built with [Expo](https://expo.dev).

© 2026 Team Fables. All rights reserved.
