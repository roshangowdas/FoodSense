# FoodSense — System & UI/UX Design Specification

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
</p>

## 1. Executive Summary & Design Vision
**FoodSense** is engineered as an ultra-modern, data-driven cyber-physical platform designed to optimize portioning and eliminate cafeteria food and water waste across higher-education dining facilities. The design architecture bridges physical hardware telemetry with an elegant, responsive web interface that serves two primary user categories:
1. **Students:** Requiring swift, frictionless, low-cognitive-load interactions to claim personalized meals and trigger automated water dispensing.
2. **Dining Hall Administrators & Chefs:** Requiring high-density, real-time analytics, demand forecasting charts, and bulk administrative controls.

---

## 2. Design Principles & Guidelines

* **Cyber-Physical Feedback:** Every physical hardware event (ESP32 pump start, pulse count increment, shutoff) has an immediate, unambiguous visual analog in the web UI.
* **Low-Latency Tactility:** Actions such as USN lookup and dispensing requests resolve with immediate optimistic state changes and interactive loaders.
* **Accessible & High-Contrast:** Color palettes satisfy WCAG 2.1 AA standards, ensuring legibility under bright cafeteria ambient lighting and varied screen displays.
* **Mobile-First & Touch-Friendly:** Touch targets for dispenser buttons exceed $48 \times 48\,\text{px}$ to accommodate students holding cafeteria trays or smartphones.

---

## 3. Design System & Tokens

### 3.1 Color Palette

| Token Name | Hex Code | Swatch | Intended Usage |
| :--- | :--- | :--- | :--- |
| `--color-primary-600` | `#059669` | 🟢 Emerald | Primary CTAs, active states, system health |
| `--color-primary-500` | `#10B981` | 🟢 Mint | Badges, positive deltas, water dispensed success |
| `--color-accent-blue` | `#2563EB` | 🔵 Royal Blue | IoT dispense trigger, flow sensor status, links |
| `--color-cyber-cyan` | `#06B6D4` | 🔷 Cyan | Active water telemetry, pulsing animations |
| `--color-background` | `#F8FAFC` | ⚪ Slate Light | Main portal background canvas |
| `--color-surface` | `#FFFFFF` | ⚪ White | Cards, modal panels, dropdown sheets |
| `--color-surface-dark`| `#0F172A` | ⬛ Slate Dark | Admin navigation bar, terminal code blocks |
| `--color-text-main` | `#1E293B` | 🔘 Deep Slate | Headings, primary body typography |
| `--color-text-muted` | `#64748B` | 🔘 Cool Grey | Secondary captions, timestamps, unit labels |
| `--color-warning` | `#F59E0B` | 🟠 Amber | Pending IoT jobs, high waste thresholds |
| `--color-danger` | `#EF4444` | 🔴 Rose | Emergency stop, pump watchdog cutoff, 404/500 errors |

### 3.2 Typography Hierarchy
FoodSense leverages the **Inter** system font stack with fallback to standard geometric sans-serifs:

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

* **Display Title (H1):** `font-weight: 800; font-size: 2.25rem (36px); line-height: 1.25;`
* **Section Heading (H2):** `font-weight: 700; font-size: 1.5rem (24px); line-height: 1.35;`
* **Card Title (H3):** `font-weight: 600; font-size: 1.125rem (18px); line-height: 1.4;`
* **Body Text (Regular):** `font-weight: 400; font-size: 0.9375rem (15px); line-height: 1.6;`
* **Data Monospace (Telemetry):** `font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 0.875rem (14px);`

### 3.3 Elevation & Surface Tokens
* **Card Elevation (Resting):** `box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05);`
* **Interactive Hover Elevation:** `box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.04);`
* **Active Modal Elevation:** `box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);`
* **Border Radius System:**
  * Small Badges: `4px` (`rounded-sm`)
  * Buttons & Inputs: `8px` (`rounded-md`)
  * Cards & Containers: `16px` (`rounded-2xl`)

---

## 4. UI/UX Journey Architecture

### 4.1 Student Portal Journey
```mermaid
flowchart LR
    A[Student Input USN] --> B{Valid USN?}
    B -- No --> C[Error Toast: USN Not Found]
    B -- Yes --> D[Load Profile & Daily Meal Plan]
    D --> E[View ML Portion Predictions]
    E --> F[Select Water Item]
    F --> G[Click 'Serve via IoT Dispenser']
    G --> H[UI enters Dispensing State with Live Loader]
    H --> I[ESP32 executes & completes job]
    I --> J[Success Modal: X mL Dispensed]
```

#### Key Screen States:
1. **Search Gateway:** Minimalist centered card with autofocus USN input field and quick sample USN suggestions (`1MS21CS001`, `1MS21IS042`).
2. **Dashboard Overview:** Two-column split layout on desktop:
   * *Left Column:* Student profile card (Department, Semester, Year, Diet Type) + ML-optimized meal breakdown.
   * *Right Column:* Closed-Loop Water Dispensing Console featuring a prominent target volume display ($172\,\text{mL}$ / $200\,\text{mL}$) and blue pulsating dispense button.
3. **Active Dispensing Feedback Modal:** When the job is in progress, the button disables, switching to a high-contrast pulsing progress badge: `"Dispensing 172 mL... Please keep cup under nozzle"`.

---

### 4.2 Admin Analytics Journey
```mermaid
flowchart TD
    Admin[Admin Login] --> Metrics[Executive KPI Cards]
    Metrics --> Charts[Recharts Analytics]
    Charts --> A1[Consumption vs Waste Daily Trend]
    Charts --> A2[Department-Level Waste Distribution]
    Charts --> A3[Meal Session Attendance Patterns]
    Metrics --> Controls[Operational Tools]
    Controls --> B1[Student Directory Table & Search]
    Controls --> B2[Bulk Student CSV Uploader]
    Controls --> B3[Emergency IoT Water Stop]
```

#### Executive KPI Cards:
1. **Total Portions Served Today:** Large numeric counter with day-over-day percentage change.
2. **Estimated Food Waste Prevented (kg):** Calculated dynamically against fixed uncalibrated portion baselines.
3. **Water Dispensed vs Saved (Litres):** Cumulative volume from `DispensingRecord` collections.
4. **Active Dining Hall Attendance:** Real-time headcount from student USN validations.

---

## 5. Component Library & Specifications

### 5.1 `PortionCard`
* **Purpose:** Displays an individual meal or beverage item, predicted weight/volume, and action triggers.
* **Attributes:**
  * `title`: string (e.g., "Steamed Rice", "Drinking Water")
  * `quantity`: number (e.g., 185.5)
  * `unit`: string ("g" or "mL")
  * `isIoT`: boolean (renders dispenser trigger button if `true`)
* **Behavior:** When `isIoT=true`, clicking triggers the modal confirmation and dispatches `POST /api/dispense/request`.

### 5.2 `IoTDispenserWidget`
* **Purpose:** Dedicated cyber-physical interface for direct drinking water control.
* **States:**
  * `IDLE`: Displays target volume, ready state badge (🟢 Ready).
  * `QUEUED`: Yellow spinner indicating job has been posted to MongoDB queue.
  * `DISPENSING`: Cyan pulsing ring with simulated milliliter progress bar.
  * `COMPLETED`: Green checkmark with actual volume reported by flow sensor.
  * `EMERGENCY_STOP`: Red alert banner with reset override button.

---

## 6. Physical Ergonomics & Dispensary Layout

In addition to software UI, the physical deployment environment of FoodSense adheres to strict industrial design guidelines:
1. **Nozzle Elevation:** Spout clearance is positioned $165\,\text{mm}$ above the drip tray to accommodate standard $250\,\text{mL}$ and $500\,\text{mL}$ student tumblers.
2. **Sensor Mounting Angle:** The YF-S201 flow sensor is mounted horizontally with fluid arrows pointing downstream to eliminate air pocket vortexes.
3. **LED Status Beacon:** A high-brightness bi-color LED on the dispenser housing mirrors the web state (Green = Ready, Blue = Dispensing, Red = Emergency Watchdog Triggered).
