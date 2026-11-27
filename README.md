# BunkMate OS — Safe Attendance & Squad Bunk Web App

A modern, Gen Z cyber-glass web application for **BunkMate**, built for **CSC203B: Software Development Fundamentals** by **Meet Amit Dharaiya (`25ETAI410081`)**.

## Features

- **Command Center Dashboard**: Animated radial attendance gauge, live Gen Z status vibe badges, one-tap Quick Check-In (`+Present`, `+Bunk`), individual subject tracking, streak counter, and a built-in **Bunk Excuse Engine**.
- **Can I Skip? / What-If Lab**: 100% exact integer arithmetic (zero-conducted safe, no floating-point rounding bugs) + interactive future-bunk & recovery sliders.
- **Smart Timetable & Holiday Calendar**: Weekly Mon–Sat class scheduler with real date counting that automatically excludes college holidays, faculty leaves, and cancelled classes.
- **Squad Bunk (Peer Collaboration)**: Generate privacy-safe invite links (sharing only safe-skip margins, never roll numbers or full histories) with View Only / Edit permissions, expiry controls, optimistic-lock versioning, and a Group Bunk Slot Finder.
- **Auto-Alerts & Live Verification Suite**: Real-time zero-buffer & below-75% warnings, simulated Email/SMS notification log, JSON/CSV export & restore, and an interactive in-browser test runner verifying all 17 core test cases (`TC01–TC17`, including the 496-pair brute-force proof) in `< 1 ms`.
- **Switchable Vibe Themes**: Cyber Violet, Acid Mint, and Sunset Neon.

## Tech Stack

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4**
- **Lucide React** icons

## Run Locally

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
```
