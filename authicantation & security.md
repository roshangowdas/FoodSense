# FoodSense — Authentication, Authorization & Security Architecture

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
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
