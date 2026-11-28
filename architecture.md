# FoodSense — Cyber-Physical System Architecture

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
</p>

<!-- 🧭 SIDE-BY-SIDE INTERACTIVE NAVIGATION TAB BAR -->
<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/📖_README-Overview-1E293B?style=for-the-badge&logo=readme&logoColor=white" alt="README" /></a>
  <a href="./prd.md"><img src="https://img.shields.io/badge/📋_PRD-Requirements-059669?style=for-the-badge&logo=googledocs&logoColor=white" alt="PRD" /></a>
  <a href="./design.md"><img src="https://img.shields.io/badge/🎨_Design-UI%2FUX-2563EB?style=for-the-badge&logo=figma&logoColor=white" alt="Design" /></a>
  <a href="./architecture.md"><img src="https://img.shields.io/badge/🌐_Architecture-5--Tier_CPS-7C3AED?style=for-the-badge&logo=diagramsdotnet&logoColor=white" alt="Architecture" /></a>
  <a href="./database.md"><img src="https://img.shields.io/badge/💾_Database-MongoDB-0D9488?style=for-the-badge&logo=mongodb&logoColor=white" alt="Database" /></a>
  <a href="./api.md"><img src="https://img.shields.io/badge/📡_API-REST_Reference-EA580C?style=for-the-badge&logo=postman&logoColor=white" alt="API" /></a>
  <a href="./agents.md"><img src="https://img.shields.io/badge/🤖_Agents-Autonomous_AI-DC2626?style=for-the-badge&logo=openai&logoColor=white" alt="Agents" /></a>
  <a href="./project%20implementation.md"><img src="https://img.shields.io/badge/💻_Implementation-Codebase-4F46E5?style=for-the-badge&logo=githubactions&logoColor=white" alt="Implementation" /></a>
  <a href="./setup%20and%20installation.md"><img src="https://img.shields.io/badge/🚀_Setup-Install_Guide-0284C7?style=for-the-badge&logo=gnubash&logoColor=white" alt="Setup" /></a>
  <a href="./authicantation%20&%20security.md"><img src="https://img.shields.io/badge/🛡️_Security-Auth_&_Isolation-D97706?style=for-the-badge&logo=auth0&logoColor=white" alt="Security" /></a>
  <a href="./integrations.md"><img src="https://img.shields.io/badge/🔌_Integrations-Hardware_Bridge-0891B2?style=for-the-badge&logo=espressif&logoColor=white" alt="Integrations" /></a>
  <a href="./iot%20connection.md"><img src="https://img.shields.io/badge/⚡_IoT_Hardware-3D_Wiring-E11D48?style=for-the-badge&logo=arduino&logoColor=white" alt="IoT Connection" /></a>
</p>

## 1. System Overview & Architectural Paradigm
**FoodSense** is architected as a distributed, decoupled Cyber-Physical System (CPS). The platform harmonizes modern web single-page applications, asynchronous API microservices, machine learning regression inference, and an edge microcontroller hardware loop.

By decoupling the high-frequency physical execution (millisecond Hall-sensor interrupt counting) from the web presentation and machine learning layers, FoodSense achieves low latency, high resilience, and zero interference between physical actuation and database transactions.

---

## 2. 5-Tier Cyber-Physical Topology

```mermaid
graph TD
    subgraph Tier 1: Client Presentation Layer
        A1[Student Web Portal<br/>React 19 + Vite]
        A2[Admin Operations Center<br/>Recharts Analytics]
    end

    subgraph Tier 2: Gateway & Core Orchestration Layer
        B1[Express 5 / Node.js API Gateway]
        B2[Dispense Job Queue Manager]
        B3[MockStore Resiliency Engine]
    end

    subgraph Tier 3: Predictive Intelligence Layer
        C1[FastAPI Python Microservice]
        C2[Scikit-Learn ML Model<br/>food_waste_model.joblib]
    end

    subgraph Tier 4: Edge IoT & Physical Actuation Layer
        D1[ESP32 DevKit V1<br/>FreeRTOS / C++]
        D2[1-Channel 5V Relay<br/>GPIO 26]
        D3[DC Water Submersible Pump]
        D4[YF-S201 Flow Sensor<br/>GPIO 4 ISR]
        D5[1kΩ / 2kΩ Voltage Divider]
    end

    subgraph Tier 5: Persistence & Telemetry Layer
        E1[(MongoDB Atlas Cloud M0)]
        E2[(Local Memory Cache)]
    end

    A1 -->|REST / JSON| B1
    A2 -->|REST / JSON| B1
    B1 -->|HTTP Proxy :8000| C1
    C1 --> C2
    B1 -->|Read / Write| E1
    B1 -.->|Failover Fallback| E2
    D1 -->|Poll GET /pending| B1
    D1 -->|Post POST /complete| B1
    D1 -->|Active-LOW Logic| D2
    D2 -->|12V / 5V DC Power| D3
    D3 -->|Fluid Stream| D4
    D4 -->|5V Pulse Output| D5
    D5 -->|3.3V Safe Logic| D1
```

---

## 3. Tier-by-Tier Architectural Breakdown

### 3.1 Tier 1: Client Presentation Tier
* **Technology:** React 19, Vite, Tailwind CSS, Lucide React, Recharts.
* **Responsibilities:**
  * Render responsive student self-service dashboards and executive analytics.
  * Poll dispensing statuses using an exponential backoff / ticker pattern ($1.5\,\text{s}$ interval during active jobs).
  * Prevent UI re-submission through client-side state locks while awaiting physical completion.

### 3.2 Tier 2: Application Gateway & Orchestration Tier
* **Technology:** Node.js v20+, Express 5, Mongoose ODM.
* **Responsibilities:**
  * Routing and payload validation for students, predictions, meals, and dispensing jobs.
  * Job Queue Management: Maintains `pending`, `dispensing`, and `completed` states for IoT records.
  * Concurrency Throttling: Enforces a 30-second deduplication lock per USN to prevent double-dispensing.
  * Failover Automation: Automatically delegates to in-memory `mockStore` if MongoDB Atlas is unreachable.

### 3.3 Tier 3: Predictive Intelligence Microservice Tier
* **Technology:** Python 3.10+, FastAPI, Uvicorn, Scikit-Learn, Joblib, Pandas.
* **Port:** `8000` (bridged via Express controller).
* **Responsibilities:**
  * Evaluates feature vectors: `[Department, Year, Food_Item, Meal_Type, Student_Pref]`.
  * Computes regression predictions for portion size (grams for food, milliliters for beverages).
  * Enforces boundary constraints ($q \ge 0$, rounded to 2 decimal places).
  * Resiliency: In case of model failure or Python microservice crash, Express falls back to pre-indexed historical departmental consumption averages in `csvHelper.js`.

### 3.4 Tier 4: Edge IoT & Physical Actuation Tier
* **Technology:** ESP32 DevKit V1 (Tensilica Xtensa Dual-Core 32-bit LX6 @ 240 MHz), C++ Arduino framework.
* **Responsibilities:**
  * Connects to local 2.4 GHz cafeteria Wi-Fi network.
  * Background worker loop polls `/api/dispense/pending` every $1500\,\text{ms}$.
  * Hardware Interrupt Service Routine (`pulseCounterISR`) attached to GPIO 4 increments pulse counts with sub-microsecond latency.
  * Relay Actuation: GPIO 26 triggers the 5V optically-isolated relay, energizing the DC pump.
  * Safety Watchdog: Independent software watchdog forcibly cuts relay power if run time exceeds $15000\,\text{ms}$ or pulses exceed target calibration.
  * Completion Reporting: Calls `/api/dispense/complete` with real-time milliliter telemetry.

### 3.5 Tier 5: Data Persistence & Telemetry Tier
* **Technology:** MongoDB Atlas Cloud M0 Sandbox cluster.
* **Collections:**
  * `students`: Enrolled campus directory, academic branch, dietary preferences.
  * `dispensingrecords`: Complete audit trail of target vs. actual dispensed water, duration, status, and device ID.
  * `mealhistories`: Real-time consumption log of food portions claimed.
  * `predictions`: Machine learning inference archive.

---

## 4. End-to-End Sequence & State Machine

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Frontend as React 19 UI
    participant Backend as Express 5 Gateway
    participant ML as FastAPI Microservice
    participant DB as MongoDB Atlas
    participant ESP32 as ESP32 Hardware

    Student->>Frontend: Enter USN (e.g., 1MS21CS001)
    Frontend->>Backend: GET /api/students/1MS21CS001
    Backend->>DB: Query Student Document
    DB-->>Backend: Return Student Profile
    Backend->>ML: POST /predict (USN, Dept, Diet, Meal)
    ML-->>Backend: Return Predicted Portions (Rice: 185g, Water: 172mL)
    Backend-->>Frontend: Display Profile & Recommendations

    Student->>Frontend: Click "Serve via IoT Dispenser"
    Frontend->>Backend: POST /api/dispense/request {studentId, targetQuantity: 172}
    Backend->>DB: Save DispensingRecord (status: "pending")
    Backend-->>Frontend: Return 201 Created {recordId}
    Frontend->>Frontend: Switch to Polling Mode (every 1.5s)

    loop Every 1.5s Polling
        ESP32->>Backend: GET /api/dispense/pending
        Backend->>DB: Find oldest "pending" record
        DB-->>Backend: Return Job {recordId, targetQuantity: 172}
        Backend-->>ESP32: Return Job JSON
    end

    ESP32->>ESP32: Activate Relay (GPIO 26 LOW) -> Pump ON
    ESP32->>ESP32: Flow Sensor ISR pulses count volume on GPIO 4
    Note over ESP32: Volume >= 172 mL reached
    ESP32->>ESP32: Deactivate Relay (GPIO 26 HIGH) -> Pump OFF
    ESP32->>Backend: POST /api/dispense/complete {recordId, actualQuantity: 172.5}
    Backend->>DB: Update Record (status: "completed", actualQuantity: 172.5)
    Backend-->>ESP32: 200 OK

    Frontend->>Backend: GET /api/dispense/status/:id
    Backend-->>Frontend: Status: "completed", actual: 172.5 mL
    Frontend-->>Student: Display Success Modal & Audio Confirmation
```

---

## 5. Failure Modes & Resiliency Strategy

| Subsystem | Failure Scenario | Automated Recovery / Mitigation |
| :--- | :--- | :--- |
| **FastAPI ML Engine** | Process crash / port conflict | Express catches timeout ($< 800\,\text{ms}$) and falls back to `csvHelper.js` historical department averages. |
| **MongoDB Atlas** | ISP outage / connection drop | Express activates `mockStore` proxy, persisting state in memory without crashing client requests. |
| **Wi-Fi Connectivity** | Router reset / weak signal | ESP32 reconnection loop attempts rejoin every 5 seconds; pending jobs remain safely queued in MongoDB. |
| **Flow Sensor Clogging** | Zero pulses detected | 15-second hardware safety watchdog cuts relay power to prevent pump burnout and overflow. |
| **Duplicate Button Clicks** | Rapid student clicking | Backend returns `409 Conflict` if an active job was queued for that USN within 30 seconds. |
