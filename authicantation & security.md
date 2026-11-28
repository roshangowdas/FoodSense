# FoodSense — Authentication, Authorization & Security Architecture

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

## 1. Security Philosophy & Multi-Domain Threat Model
**FoodSense** is a Cyber-Physical System (CPS). Consequently, its security architecture spans two distinct, equally critical domains:
1. **The Cyber Domain:** Web browsers, REST API endpoints, machine learning pipelines, and cloud databases (securing against unauthorized data exfiltration, secret leakage, and request tampering).
2. **The Physical Domain:** High-current DC water pumps, 5V relays, microcontrollers, and fluid lines (securing against motor electrical spikes, over-dispensing floods, and hardware component degradation).

---

## 2. Threat Vector Matrix & Mitigations

| Threat Vector | Attack / Failure Surface | Impact Level | FoodSense Mitigation Strategy |
| :--- | :--- | :---: | :--- |
| **Credential Leakage** | GitHub commits exposing `.env` | **CRITICAL** | Git ignore rules (`**/.env`), pre-commit verification, sanitized `.env.example` templates. |
| **Dispenser Flooding** | Sensor jam or continuous click | **CRITICAL** | 15s firmware watchdog timer cutoff + 30s backend deduplication rate-limiter. |
| **ESP32 Silicon Burnout** | 5V pulse into 3.3V GPIO | **HIGH** | Passive $1\,\text{k}\Omega / 2\,\text{k}\Omega$ voltage divider stepping 5V down to safe 3.3V logic. |
| **Back-EMF Spikes** | DC motor inductive kickback | **HIGH** | Optocoupled 1-channel relay module with built-in flyback protection diode. |
| **Student Impersonation** | Arbitrary USN parameter tampering | **MEDIUM** | Strict regex pattern validation against registered university roll directory. |
| **NoSQL Injection** | Malicious JSON query objects | **MEDIUM** | Mongoose strict schema casting and input type sanitization. |

---

## 3. Cyber Authentication & Access Control

### 3.1 Student Identification Gateway
* Student access requires valid identification via the University Seat Number (`USN`).
* Standard format adheres to university nomenclature:
  ```regex
  ^1[A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$
  ```
  *(Example: `1MS21CS001` — Ramiah Institute of Technology, 2021 Batch, CS Dept, Roll 001).*
* Lookups sanitize and uppercase all inputs before querying the MongoDB cluster, preventing case-mismatch denial-of-service and NoSQL operator injection (`$gt`, `$ne`).

### 3.2 Role-Based Access Control (RBAC)
The platform defines two user roles:
* **Student Role:**
  * Read access: Own profile, today's meal schedule, and recommended portion predictions.
  * Write access: Request water dispensing (`POST /api/dispense/request`) and claim meal portions (`POST /api/meals/claim`).
* **Admin / Manager Role:**
  * Full access: Administrative executive dashboard, aggregated waste KPIs, student directory management, bulk CSV uploads, and physical emergency stop.

---

## 4. API & Concurrency Protection

### 4.1 30-Second Concurrency & Anti-Spam Guard
In a fast-paced cafeteria line, students may repeatedly press the dispenser trigger. To prevent race conditions or overflowing cups:
1. When a dispensing job is created, the backend checks for any existing job for that USN in the preceding 30 seconds.
2. If an active job exists, the server rejects the request with `HTTP 409 Conflict`:
   ```json
   {
     "success": false,
     "message": "A dispensing job for this USN is already pending or was recently queued. Please wait."
   }
   ```
3. The React frontend simultaneously applies a local button lock and displays a progress spinner to prevent client-side double dispatching.

### 4.2 Cross-Origin Resource Sharing (CORS)
Express enforces strict CORS policies, restricting API interactions to whitelisted host origins and standard REST methods (`GET`, `POST`, `PUT`, `DELETE`).

---

## 5. Secret Isolation & Zero-Exposure Policy

To ensure that production MongoDB credentials, database passwords, and internal API keys are never exposed on public repositories (such as GitHub):

1. **Strict Root `.gitignore` Rules:**
   ```gitignore
   # Ignore all environment files anywhere in the tree
   **/.env
   **/.env.*
   !**/.env.example
   
   # Ignore build artifacts & dependencies
   node_modules/
   dist/
   ml/venv/
   ```
2. **Git Tracking Verification:**
   Before any push, file exclusion can be verified via:
   ```bash
   git check-ignore -v backend/.env
   # Output: backend/.gitignore:20:**/.env    backend/.env
   ```
3. **Public Repository Templates:**
   Only sanitized files (`backend/.env.example`, `frontend/.env.example`) containing dummy placeholders are tracked in git.

---

## 6. Physical Edge & Electrical Safety Architecture

```
[5V Flow Sensor] ──(5V Pulse)──> [1 kΩ Resistor] ──┬──(3.3V Logic)──> [ESP32 GPIO 4]
                                                   │
                                            [2 kΩ Resistor]
                                                   │
                                                [GND Rail]
```

### 6.1 Logic Level Translation (Voltage Divider)
* **The Problem:** The YF-S201 Water Flow Sensor operates at 5V $V_{CC}$ and outputs 5V TTL square-wave pulses. The ESP32 microcontroller logic is strictly 3.3V tolerant; exposing GPIO 4 to 5V will permanently degrade the silicon.
* **The Solution:** A passive resistive voltage divider:
  $$V_{\text{out}} = V_{\text{in}} \times \left( \frac{R_2}{R_1 + R_2} \right) = 5.0\,\text{V} \times \left( \frac{2000\,\Omega}{1000\,\Omega + 2000\,\Omega} \right) = 3.33\,\text{V}$$
  This safely matches the ESP32 input thresholds without signal distortion.

### 6.2 Inductive Kickback & Galvanic Isolation
* **Inductive Spikes:** DC water pumps are inductive loads. When switched off, the collapsing magnetic field creates a high-voltage back-EMF spike that can reset or destroy microcontrollers on the same power bus.
* **Mitigation:**
  * The 1-Channel 5V Relay module incorporates an optocoupler that electrically isolates the ESP32 logic from the high-current circuit.
  * A reverse-biased flyback diode absorbs transient inductive spikes.
  * Separate power domains: The pump is powered from an external DC battery/adapter, sharing only a reference ground.

### 6.3 15-Second Hard Safety Watchdog
* If the fluid tube becomes blocked, the container runs dry, or the flow sensor impeller stalls, the pulse counter will stop incrementing.
* The ESP32 firmware enforces an internal safety watchdog timer ($15000\,\text{ms}$). Once 15 seconds elapse from relay activation, the pump is forcibly de-energized, regardless of whether the target volume was registered.

### 6.4 Software Emergency Stop (`/api/dispense/emergency-stop`)
An administrator can trigger an instantaneous software shutdown from the dashboard, cancelling all active queue items and instructing the dispenser to shut down.
