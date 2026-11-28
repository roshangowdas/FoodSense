<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
</p>

<p align="center">
  <a href="#-interactive-quick-jump"><img src="https://img.shields.io/badge/Architecture-3D%20Microservices-blueviolet?style=for-the-badge&logo=databricks&logoColor=white" alt="Microservices"></a>
  <a href="#-machine-learning--predictive-core"><img src="https://img.shields.io/badge/ML%20Engine-Scikit--Learn%20%2B%20FastAPI-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="ML Engine"></a>
  <a href="#-hardware-schematics--esp32-circuit"><img src="https://img.shields.io/badge/IoT%20Hardware-ESP32%20%2B%20Flow%20Sensor-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="IoT Hardware"></a>
  <a href="#-full-stack-web-platform"><img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="Frontend"></a>
  <a href="#-database--data-persistence"><img src="https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB"></a>
</p>

<p align="center">
  <strong>FoodSense</strong> is an end-to-end Cyber-Physical Platform engineered to eliminate university mess & cafeteria food/water waste. By fusing historical consumption telemetry with real-time student dietary traits, the machine learning engine dynamically forecasts exact portion quantities and commands a closed-loop <strong>ESP32 automatic dispenser</strong> using interrupt-driven flow telemetry.
</p>

---

## 🧭 Interactive Quick Jump

<details open>
<summary><b>Click to Expand / Collapse Navigation Menu</b></summary>

* [⚡ **3D Interactive IoT Hardware & Connection Guide (Wiring & Physics)**](iot%20connection.md)
* [📋 **Product Requirements Document (PRD)**](prd.md)
* [🎨 **System & UI/UX Design Specification**](design.md)
* [🌐 **Cyber-Physical Architecture Guide**](architecture.md)
* [💾 **Database Schema & Data Dictionary**](database.md)
* [📡 **Unified REST API Reference**](api.md)
* [🤖 **Autonomous & Reactive Agent Architecture**](agents.md)
* [💻 **Technical Project Implementation Guide**](project%20implementation.md)
* [🚀 **Setup & Installation Walkthrough**](setup%20and%20installation.md)
* [🛡️ **Authentication & Security Architecture**](authicantation%20&%20security.md)
* [🔌 **System & Hardware Integrations Guide**](integrations.md)
* [🌐 3D Cyber-Physical Architecture](#-3d-cyber-physical-architecture)
* [⚡ End-to-End Sequence & State Machine](#-end-to-end-sequence--state-machine)
* [🔌 Hardware Schematics & ESP32 Circuit](#-hardware-schematics--esp32-circuit)
* [🤖 Machine Learning & Predictive Core](#-machine-learning--predictive-core)
* [💻 Full-Stack Web Platform](#-full-stack-web-platform)
* [📡 Unified REST API Reference](#-unified-rest-api-reference)
* [💾 Database & Data Persistence](#-database--data-persistence)
* [🕹️ IoT Hardware Simulator (No Hardware Needed)](#-iot-hardware-simulator)
* [🚀 1-Click Launch & Setup Guide](#-1-click-launch--setup-guide)
* [🛡️ Security, .gitignore & GitHub Deployment](#-security-gitignore--github-deployment)

</details>

---

## 🌐 3D Cyber-Physical Architecture

FoodSense adopts a multi-tier microservice architecture where high-level machine learning models interface seamlessly with low-level microcontrollers and cloud data stores:

```
  +=============================================================================+
  |                   TIER 1: CLIENT PRESENTATION LAYER                         |
  |   React 19 + Vite  |  Tailwind / Modern CSS  |  Recharts Analytics Hub      |
  |     - Student Portal (USN Authentication & Dynamic Session Selection)       |
  |     - Admin Dashboard (Live Consumption, Waste Analytics & Student CRUD)    |
  +======================================+======================================+
                                         |  HTTPS / REST APIs (JSON)
                                         v
  +=============================================================================+
  |                   TIER 2: BACKEND ORCHESTRATION GATEWAY                     |
  |                 Node.js (v18+) + Express.js 5.0 (Port 5000)                 |
  |   - Auth / USN Validation Gateway        - Safe Dispense Job Queue          |
  |   - Historical Fallback Engine           - Standalone MockStore In-Memory   |
  +===================+==================================+======================+
                      |                                  |
    Internal HTTP     |                                  |  Mongoose ODM (BSON)
    (Port 8000)       v                                  v
  +==============================+     +========================================+
  |  TIER 3: INTELLIGENCE CORE   |     |   TIER 4: DATA PERSISTENCE LAYER       |
  | Python 3.10+ FastAPI Micro   |     | MongoDB Atlas / Community Edition      |
  |  - Scikit-Learn Pipeline     |     |   - Student Profiles (500 Students)    |
  |  - OneHotEncoder Categories  |     |   - DispensingRecord (Hardware Telemetry)|
  |  - Consumption Regressor     |     |   - MealHistory & Daily Waste Logs     |
  +==============================+     +========================================+
                      ^
                      |  Wi-Fi 802.11 b/g/n (REST HTTP / LAN)
                      v
  +=============================================================================+
  |               TIER 5: PHYSICAL CYBER-PHYSICAL DISPENSER                     |
  |                         ESP32 DevKit V1                                     |
  |  - GPIO 26: 1-Channel 5V Relay Module (Controls DC Submersible Pump)        |
  |  - GPIO 04: YF-S201 Hall-Effect Flow Sensor (RISING Interrupts via Divider) |
  |  - Safety Watchdog: 15s Cutoff Timer & 500 mL Safety Ceiling                |
  +=============================================================================+
```

---

## ⚡ End-to-End Sequence & State Machine

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Portal as React Student Portal (:5173)
    participant Backend as Node.js Express API (:5000)
    participant ML as FastAPI ML Core (:8000)
    participant ESP32 as ESP32 Water Dispenser
    participant DB as MongoDB Atlas

    Student->>Portal: 1. Enter USN (e.g., 1NC23CS001)
    Portal->>Backend: GET /api/students/1NC23CS001
    Backend->>DB: Query Student Profile
    DB-->>Backend: Return Department, Batch, Dietary Traits
    Backend-->>Portal: Student Profile Authenticated

    Student->>Portal: 2. Selects Meal Session & Item ("Water")
    Portal->>Backend: POST /api/predict { usn, mealType, foodItem: "Water" }
    Backend->>ML: POST /predict (Normalized Student Traits)
    ML-->>Backend: predictedQuantity = 171.87 mL
    Backend-->>Portal: Target: 172 mL (ML Recommended)

    Student->>Portal: 3. Clicks "Serve via IoT Device"
    Portal->>Backend: POST /api/dispense/request { targetQuantity: 172 }
    Backend->>DB: Create DispensingRecord (status: Pending)
    Backend-->>Portal: { dispensingId, status: "Pending" }
    Portal->>Portal: Show "Connecting to Water Dispenser..."

    ESP32->>Backend: GET /api/dispense/pending (Polls every 1.5s)
    Backend-->>ESP32: { hasJob: true, targetQuantity: 172 mL }

    rect rgb(238, 245, 255)
        note over ESP32: Closed-Loop Dispensing Execution
        ESP32->>ESP32: Energize Relay (GPIO 26 -> HIGH) -> Pump Starts
        Portal->>Portal: Show "Dispensing Water (Target: 172 mL)..."
        loop Hardware Interrupt Pulse Counting
            ESP32->>ESP32: YF-S201 Hall Sensor pulses on GPIO 4
            ESP32->>ESP32: volume = (pulses * 1000) / 450.0
        end
        ESP32->>ESP32: Target Reached (171.8 mL) -> De-energize Relay (GPIO 26 -> LOW)
    end

    ESP32->>Backend: POST /api/dispense/complete { actualQuantity: 171.8, status: "Completed" }
    Backend->>DB: Update DispensingRecord (status: Completed)
    Backend->>DB: Create MealHistory (quantityConsumed: 171.8 mL)
    Backend-->>ESP32: 200 OK

    Portal->>Backend: GET /api/dispense/status/:id
    Backend-->>Portal: { status: "Completed", actualQuantity: 171.8 mL }
    Portal->>Portal: Banner: "Dispensed 171.8 mL successfully via IoT Device!"
```

---

## 🔌 Hardware Schematics & ESP32 Circuit

```
                             +-------------------+
                             |   ESP32 DevKit    |
                             +-------------------+
                               |     |     |   |
                               |     |     |   +---- GND (Common Ground)
                               |     |     |
              GPIO 26 ---------+     |     +-------- GPIO 4 (Interrupt)
                 |                   |                  |
                 v (Signal)          v (5V / VIN)       v (Signal via Divider)
         +---------------+    +--------------+    +-----------------------+
         | Relay Module  |    | 5V Power Rail|    | Voltage Divider       |
         | VCC  GND  IN  |    +--------------+    |  Yellow Wire          |
         +---------------+                        |      |                |
           |     |    |                           |      v                |
           |     |    +-- From GPIO 26            |   [ 1k Ohm ]          |
           |     +------- To ESP32 GND            |      |                |
           +------------- To ESP32 VIN/5V         |      +---> ESP32 GPIO 4
                                                  |      |                |
   RELAY SWITCH TERMINALS                         |   [ 2k Ohm ]          |
   ======================                         |      |                |
   Relay COM  <--- (+) Wire of External DC Power  |      v                |
   Relay NO   ---> (+) Red Wire of Water Pump     |   ESP32 GND           |
                                                  +-----------------------+
   Pump (-) Black Wire ---> (-) Wire of External DC Power
   External DC Power (-) Wire ---> ESP32 GND  <== CRITICAL COMMON GROUND!
```

### Pin Assignment Table

| Peripheral | Peripheral Pin | ESP32 GPIO | Description / Safety Notes |
| :--- | :--- | :--- | :--- |
| **Relay Module** | `IN` | **GPIO 26** | Safe digital output. Low at boot. Switches pump power. |
| **Relay Module** | `VCC` | **VIN / 5V** | 5V Coil power supply. |
| **Relay Module** | `GND` | **GND** | Common system ground. |
| **YF-S201 Flow Sensor** | `Red (VCC)` | **VIN / 5V** | 5V supply (Hall sensor requires 4.5V–12V). |
| **YF-S201 Flow Sensor** | `Black (GND)` | **GND** | Common ground reference. |
| **YF-S201 Flow Sensor** | `Yellow (Signal)` | **GPIO 4** *(via divider)* | **Must pass through 5V $\rightarrow$ 3.3V divider!** |
| **Status LED** | Onboard | **GPIO 2** | Flashes during connection, solid during dispensing. |

> [!WARNING]
> **Voltage Divider Circuit (Mandatory):** The YF-S201 outputs 5V pulses. Directly connecting 5V to the ESP32 GPIO will damage the microcontroller. Connect Yellow wire $\rightarrow$ $1\,\text{k}\Omega$ resistor $\rightarrow$ GPIO 4 $\rightarrow$ $2\,\text{k}\Omega$ resistor $\rightarrow$ GND ($5\text{V} \times \frac{2}{1+2} = 3.33\text{V}$).

> [!CAUTION]
> **Independent Power Supply:** Never power the water pump from the ESP32. Pumps generate high inrush current and inductive voltage spikes. Use a separate 5V or 12V DC power adapter with its negative wire joined to ESP32 GND (Common Ground).

### Flow Sensor Calibration Formula
The standard nominal factor for the YF-S201 is **450 pulses per litre** (~4.5 pulses per 10 mL):

$$\text{Volume (mL)} = \frac{\text{pulseCount} \times 1000.0}{\text{PULSES\_PER\_LITRE}}$$

To calibrate for your physical tubing and water pressure:
1. Dispense 200 mL into a graduated cylinder.
2. Read `finalPulses` from the Serial Monitor.
3. Compute: $\text{PULSES\_PER\_LITRE} = \frac{\text{finalPulses} \times 1000}{V_{\text{measured}}}$.
4. Update `float PULSES_PER_LITRE` in [`iot/foodsense_dispenser.ino`](file:///d:/FoodSence/FoodSense/iot/foodsense_dispenser.ino).

---

## 🤖 Machine Learning & Predictive Core

The intelligence layer predicts student consumption to dynamically eliminate excess food preparation and water waste:

```
Raw Student Record
├── Department (e.g., "CS", "IS", "EC")
├── Batch Year (e.g., 2023)
├── Food Preference (e.g., "Veg", "Non-Veg")
├── Target Date (e.g., "2026-11-28")
├── Meal Session (e.g., "Morning", "Afternoon", "Night")
└── Food / Beverage Item (e.g., "Water", "Lemon Rice")
                  │
                  ▼
   One-Hot Encoding & Feature Normalization (encoder.joblib)
                  │
                  ▼
  Trained Scikit-Learn Regression Pipeline (consumption_model.joblib)
                  │
                  ▼
  Guaranteed Non-Negative Predicted Portion: 171.87 mL / g
```

<details>
<summary><b>View Sample ML API Request & Response (Click to Expand)</b></summary>

**Direct Microservice Endpoint:** `POST http://127.0.0.1:8000/predict`

```json
// Request Body
{
  "Department": "CS",
  "Batch_Year": 2023,
  "Food_Preference": "Veg",
  "Date": "2026-11-28",
  "Meal": "Morning",
  "Food": "Water"
}

// Response Body
{
  "predictedQuantity": 171.87
}
```

</details>

---

## 💻 Full-Stack Web Platform

The web UI is divided into two tailored experiences:

### 1. Student Portal (`/student`)
* **USN Verification:** Instant student authentication against 500 pre-loaded student profiles.
* **Meal Session Browser:** Dynamically fetches breakfast, lunch, and dinner menus.
* **ML Target Display:** Real-time calculation of optimal portions in **mL** (for water) or **grams** (for food).
* **1-Click IoT Dispense:** Dispatches closed-loop dispensing commands to the ESP32 with progress spinners and actual flow-meter verification.

### 2. Admin Analytics Dashboard (`/admin`)
* **Executive KPIs:** Live metrics for **Total Students**, **Today's Meals**, **Food/Liquid Served (kg/L)**, and **Waste (kg/L)**.
* **Dynamic Recharts:** Daily consumption bar charts, multi-day waste trends, and attendance tracking.
* **Student Directory:** Full CRUD student management with search, filter, and CSV bulk import.

---

## 📡 Unified REST API Reference

<details open>
<summary><b>Click to View Complete API Endpoints</b></summary>

| Endpoint | Method | Role | Request Payload | Response |
| :--- | :---: | :--- | :--- | :--- |
| `/api/students/:usn` | `GET` | Validate Student USN | *None* | `200 OK` + Student Profile JSON |
| `/api/predict` | `POST` | ML Prediction Gateway | `{"usn": "1NC23CS001", "mealType": "Morning", "foodItem": "Water"}` | `{"success": true, "data": {"predictedQuantity": 172.0}}` |
| `/api/dispense/request` | `POST` | Queue Dispense Job | `{"usn": "1NC23CS001", "targetQuantity": 172, "foodItem": "Water"}` | `{"success": true, "dispensingId": "disp_...", "status": "Pending"}` |
| `/api/dispense/pending` | `GET` | ESP32 Job Polling | *None* | `{"hasJob": true, "job": {"targetQuantity": 172, ...}}` |
| `/api/dispense/complete` | `POST` | Hardware Measurement Sync | `{"dispensingId": "...", "actualQuantity": 171.8, "status": "Completed"}` | `{"success": true, "message": "Updated DispensingRecord & MealHistory"}` |
| `/api/dispense/status/:id` | `GET` | Live Transaction Monitor | *None* | `{"data": {"status": "Completed", "actualQuantity": 171.8}}` |
| `/api/meals` | `POST` | Commit Meal Record | `{"usn": "...", "mealType": "...", "foodItem": "...", "quantity": 172}` | `201 Created` |
| `/api/admin/dashboard-stats`| `GET` | Live Aggregated KPIs | *None* | `{"kpis": {...}, "charts": {...}}` |

</details>

---

## 💾 Database & Data Persistence

FoodSense uses MongoDB Mongoose models configured with fallbacks for both production Atlas clusters and in-memory mock modes:

* **`Student`:** Stores `usn`, `firstName`, `lastName`, `department`, `academicYear`, `messType`, and `status`.
* **`DispensingRecord`:** Dedicated hardware audit ledger storing `usn`, `foodItem`, `targetQuantity`, `actualQuantity`, `status` (`Pending`, `Completed`, `Failed`), and `timestamp`.
* **`MealHistory`:** Historical consumption repository storing `quantityConsumed` (from flow sensor), `wasteQuantity`, and `attendance`.
* **`Prediction`:** Audit log of all inferences generated by the ML pipeline.

---

## 🕹️ IoT Hardware Simulator

Don't have physical hardware wired up yet? You can test the entire pipeline end-to-end on your PC:

```powershell
# Navigate to IoT directory
cd d:\FoodSence\FoodSense\iot

# Mode 1: Run Full 9-Scenario Automated Integration Test Suite
python iot_simulator.py

# Mode 2: Run Real-Time Virtual ESP32 Listener (Listens to React UI clicks!)
python iot_simulator.py --daemon
```

When running in daemon mode, opening the Student Portal at [http://localhost:5173/student](http://localhost:5173/student) and clicking **"Serve via IoT Device"** will trigger the virtual ESP32 to energize its virtual pump, stream simulated flow pulses, stop at the exact target, and sync with MongoDB in real-time!

---

## 🚀 1-Click Launch & Setup Guide

### Prerequisites
* **Node.js** (v18+)
* **Python** (v3.10+)
* **Arduino IDE** (only if flashing physical ESP32)

### 1-Click Launch (Recommended)
Simply double-click the included Windows batch script:
```text
d:\FoodSence\FoodSense\start_all.bat
```
*(Or in PowerShell: `.\start_all.ps1`)*

This script boots all three microservices in independent terminals:
* 🧠 **Python ML Service:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
* ⚙️ **Node.js Express Backend:** [http://localhost:5000/api](http://localhost:5000/api)
* 🎨 **React Vite Frontend:** [http://localhost:5173](http://localhost:5173)

---

## 🛡️ Security, .gitignore & GitHub Deployment

The repository includes a production-grade [`.gitignore`](file:///d:/FoodSence/FoodSense/.gitignore) that shields sensitive credentials and excludes massive build artifacts:
* **Secrets Protected:** `backend/.env` (containing real MongoDB Atlas database connection strings and passwords) is strictly ignored. The repository tracks [`backend/.env.example`](file:///d:/FoodSence/FoodSense/backend/.env.example) instead.
* **Heavy Binaries Ignored:** `node_modules/` and Python `venv/` are excluded to keep pushes lightweight and fast.

### Push to Your GitHub Account in 4 Steps:
```powershell
cd d:\FoodSence\FoodSense

# 1. Initialize Git repository
git init

# 2. Stage all files (sensitive .env and venv are safely ignored)
git add .

# 3. Create your initial commit
git commit -m "feat: complete FoodSense platform with ESP32 automatic water dispenser"

# 4. Link to your GitHub repository and push
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/FoodSense.git
git push -u origin main
```

---

<p align="center">
  <sub>Built with ❤️ for sustainable campus dining and automated resource conservation.</sub>
</p>
