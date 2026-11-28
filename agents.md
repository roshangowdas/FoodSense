# FoodSense — Autonomous & Reactive Agent Architecture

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

## 1. Overview & Multi-Agent Paradigm
**FoodSense** integrates a multi-agent architectural model comprising four specialized autonomous and reactive agents. These agents span cloud servers, backend microservices, edge embedded firmware, and testing daemon twins, collaborating continuously to eliminate cafeteria food and water waste.

---

## 2. Multi-Agent Topology & Communication Matrix

```mermaid
flowchart TD
    subgraph Cloud / Server Domain
        PA[🤖 Predictive Intelligence Agent<br/>FastAPI / Scikit-Learn]
        WS[🛡️ Safety & Concurrency Supervisor Agent<br/>Node.js / Express 5]
    end

    subgraph Physical Edge Domain
        EA[⚡ Edge Hardware Dispatcher Agent<br/>ESP32 DevKit V1 C++]
    end

    subgraph Testing & Simulation Domain
        SA[🧪 Virtual Twin Daemon Agent<br/>Python IoT Simulator]
    end

    PA <-->|Feature Inferences / Fallback| WS
    WS <-->|HTTP REST Polling / Status| EA
    WS <-->|Virtual Hardware Testing| SA
```

---

## 3. Comprehensive Agent Specifications

### 3.1 🤖 Agent 1: Predictive Intelligence Agent (`predictive-agent`)
* **Environment:** Python 3.10+, FastAPI microservice (`ml/` directory, Port `8000`).
* **Behavior Type:** Reactive Analytical Inference Agent.
* **Core Responsibilities:**
  * Analyzes student input vectors: University Seat Number (`USN`), Academic Department (`CS`, `IS`, `EC`, `DS`, `AIML`), Academic Year, Mess Type (`Vegetarian` / `Non-Vegetarian`), and Target Dish/Beverage.
  * Ingests pre-trained Scikit-Learn regression pipelines (`food_waste_model.joblib`).
  * Emits tailored portion weights (grams) and fluid volumes (millilitres) ensuring non-negative lower bounds ($q \ge 0$).
* **Autonomous Self-Healing Protocol:**
  * If the primary Scikit-Learn model fails to load or encounters out-of-vocabulary features, the agent autonomously drops back to a robust localized heuristic computed from `csvHelper.js` historical campus averages without halting the API gateway.

---

### 3.2 ⚡ Agent 2: Edge Hardware Dispatcher Agent (`esp32-dispatcher`)
* **Environment:** ESP32 DevKit V1 (Tensilica 240 MHz Dual-Core LX6), C++ Arduino Firmware (`iot/foodsense_dispenser.ino`).
* **Behavior Type:** Autonomous Edge Polling & Actuation Agent.
* **Core Responsibilities:**
  * Maintains an asynchronous polling loop query against `GET /api/dispense/pending` at an optimal $1.5\,\text{s}$ cadence.
  * Transitions through a deterministic Finite State Machine:
    $$\text{IDLE} \longrightarrow \text{FETCH\_JOB} \longrightarrow \text{RELAY\_ACTIVE} \longrightarrow \text{FLOW\_MONITOR} \longrightarrow \text{RELAY\_OFF} \longrightarrow \text{REPORT\_TELEMETRY}$$
  * Executes non-blocking Hardware Interrupt Service Routines (`pulseCounterISR`) on GPIO 4 to capture real-time Hall-effect turbine rotations.
  * Converts rotational pulses into exact volume units ($1\,\text{L} \approx 450\,\text{pulses}$).
  * Posts verified completion telemetry to `POST /api/dispense/complete`.
* **Autonomous Self-Healing Protocol:**
  * **Wi-Fi Auto-Rejoin:** Automatically tests connectivity and executes reconnect routines if signal is dropped, resuming pending jobs once reconnected.

---

### 3.3 🛡️ Agent 3: Safety & Concurrency Supervisor Agent (`watchdog-supervisor`)
* **Environment:** Node.js v20+ Gateway & ESP32 Watchdog Timer.
* **Behavior Type:** Proactive Policy & Safety Enforcement Agent.
* **Core Responsibilities:**
  * **Cyber Concurrency Guard:** Monitors incoming dispensing requests. Rejects duplicate submissions from the same student within a 30-second window with an `HTTP 409 Conflict`, neutralizing accidental button spamming.
  * **Physical Hardware Watchdog:** Implements an unbypasable $15000\,\text{ms}$ maximum runtime cutoff in the ESP32 firmware. If fluid flow is obstructed or the sensor fails to register pulses, the relay is immediately de-energized, preventing pump burnout and cafeteria counter flooding.
  * **Disaster Recovery Hook:** Exposes `POST /api/dispense/emergency-stop` to instantly cancel all pending queue jobs across the network.

---

### 3.4 🧪 Agent 4: Virtual Twin Daemon Agent (`iot-simulator-daemon`)
* **Environment:** Python 3.10+ Background Process (`iot/iot_simulator.py`).
* **Behavior Type:** Autonomous Digital Twin Simulator.
* **Core Responsibilities:**
  * Simulates physical ESP32 hardware behavior during offline development or continuous integration testing.
  * Mimics Hall-effect sensor frequency curves, voltage divider logic, and network latencies.
  * Supports automated multi-scenario test execution across all 5 campus departments (`CS`, `IS`, `EC`, `AIML`, `DS`) with real-time assertions.
  * Operates as an independent background daemon via `--daemon` mode to allow testing without physical hardware plugged into USB.

---

## 4. Agent Cooperation Life Cycle

```mermaid
sequenceDiagram
    autonumber
    participant UI as Student Web Portal
    participant Sup as 🛡️ Watchdog Supervisor
    participant Pred as 🤖 Predictive Agent
    participant Edge as ⚡ Edge Dispatcher

    UI->>Sup: Student enters USN & claims meal
    Sup->>Pred: Request portion prediction
    Pred-->>Sup: Returns recommended portion (172 mL Water)
    Sup-->>UI: Display recommended portions

    UI->>Sup: Click "Serve via IoT Dispenser"
    Note over Sup: Concurrency Guard: Lock USN for 30s
    Sup->>Sup: Queue job in MongoDB (status: "Pending")
    
    loop Every 1.5s Polling
        Edge->>Sup: GET /api/dispense/pending
        Sup-->>Edge: Deliver Job {id, targetQuantity: 172}
    end

    Note over Edge: Hardware Execution with 15s Watchdog
    Edge->>Edge: Relay ON -> Hall ISR pulses accumulate
    Edge->>Edge: Target reached (172 mL) -> Relay OFF
    Edge->>Sup: POST /api/dispense/complete {actual: 172.5 mL}
    Sup->>Sup: Mark Job "Completed" & Unlock USN
```
