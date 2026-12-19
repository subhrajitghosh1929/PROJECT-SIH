# 🚌 TransitMate

**Your smart daily commute companion for Kolkata.**

Built for Smart India Hackathon 2026 by a six-member team from IEM Kolkata.

---

## The Problem

Lakhs of people in Kolkata ride buses and the metro every day, and very little about it is predictable. Commuters don't know when the next bus will arrive or how crowded it will be. They also don't hear about delays until they're already stuck in one. Bus route information is scattered, and private buses have almost no digital presence.

## Our Solution

TransitMate brings the whole commute into one app. You enter a destination, and TransitMate compares routes, tracks your ride and shows how crowded it is. It also warns you about disruptions and learns your habits over time.

---

## Features

- **Smart Route Recommender:** compares routes by fastest, cheapest or least crowded
- **Live Tracking:** shows the vehicle's position, stops away and ETA on a map
- **Seat & Crowd Intelligence:** crowd levels for each coach and a bus seat layout
- **Delay & Disruption Alerts:** live and predictive alerts
- **Commute Habit Analyzer:** time, money spent and savings compared with taking a cab
- **Commuter Community:** riders report incidents and confirm them for each other
- **Kolkata Bus Explorer:** search WBTC, private and minibus routes, and find routes near you
- **Wallet & Ticketing:** mock top-up, seat booking and a digital ticket
- **Admin Console:** inject delays, set crowd levels and broadcast alerts for demos

## Tech Stack

React, Vite, Tailwind CSS, Node.js, Express, Socket.IO, JWT

---

## How to Run

You need [Node.js](https://nodejs.org) installed.

1. Download this repo (**Code → Download ZIP**), extract it and open the folder in VS Code.
2. Open the terminal in VS Code (`` Ctrl + ` ``) and run:

```bash
npm install
cd backend && npm install && cd ..
npm run dev:all
```

3. Open **http://localhost:5173** in your browser.

---

## Current Status

| Part | Status |
| :--- | :--- |
| UI, backend and login | ✅ Done |
| Kolkata bus routes and stops | ✅ Real open data |
| Fares and frequencies | ⚠️ Estimated |
| Live bus positions and crowd levels | 🧪 Simulated |
| Payments | 🧪 Mock |

## Roadmap

- [ ] Collect real stop timings by surveying bus routes in the field
- [ ] ML model for ETA prediction
- [ ] ML model for crowd prediction
- [ ] Replace the JSON store with a real database
- [ ] Real GPS data through a driver app or a transit authority partnership
- [ ] Driver mode, auto-rickshaw routes and in-app auto booking
- [ ] Android app

---

## Data Credit

Bus route data comes from the calcutta-transport project and OpenStreetMap contributors, and is licensed under ODbL 1.0. Fares and frequencies are estimates.

## Team

Sukanya Basu (Team Lead) · Subhrajit Ghosh · _add teammates_
