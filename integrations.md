# FoodSense — System & Hardware Integrations Guide

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
</p>

## 1. Integration Landscape & Interconnect Matrix
**FoodSense** connects diverse software tiers, physical hardware controllers, fluid sensors, and machine learning models into a unified cyber-physical ecosystem.

```mermaid
flowchart LR
    FE[React 19 Frontend<br/>Vite :5173] <-->|Axios REST / JSON| BE[Express 5 Gateway<br/>Node.js :5000]
    BE <-->|HTTP Proxy / Local IPC| ML[FastAPI ML Service<br/>Python :8000]
    BE <-->|Mongoose Driver| DB[(MongoDB Atlas M0)]
    BE <-->|802.11 b/g/n Wi-Fi HTTP| ESP[ESP32 DevKit V1<br/>Tensilica LX6]
    ESP <-->|Optocoupled Active-LOW| REL[1-Channel Relay]
    REL <-->|DC Switched Bus| PUMP[DC Water Pump]
    PUMP -.->|Fluid Flow| SENS[YF-S201 Flow Sensor]
    SENS -->|5V Pulse Train| DIV[1kΩ / 2kΩ Divider]
    DIV -->|3.3V Logic Pulses| ESP
```

---

## 2. Subsystem Integrations

### 2.1 Web Frontend $\longleftrightarrow$ Backend API Gateway
* **Protocol:** HTTP/1.1 REST
* **Encoding:** JSON (`application/json`)
* **Transport:** Axios client with global interceptors for logging and error parsing.
* **Polling Loop:**
  * When a student requests water, the frontend triggers `POST /api/dispense/request`.
  * The frontend initiates an active polling ticker invoking `GET /api/dispense/status/:id` every $1500\,\text{ms}$.
  * Once the status changes from `Pending` to `Completed`, the ticker clears, and the UI reveals the confirmation badge.

### 2.2 Backend Gateway $\longleftrightarrow$ FastAPI ML Engine
* **Protocol:** HTTP REST
* **Port Binding:** Localhost `8000` (FastAPI) $\longleftrightarrow$ Localhost `5000` (Express).
* **Payload Transmission:** Express constructs an inference vector containing `[department, academicYear, mealType, messType, items]`.
* **Graceful Degradation:**
  * If the Python microservice is offline or exceeds an $800\,\text{ms}$ timeout, Express catches the error and executes a fallback heuristic using pre-indexed departmental consumption tables in `csvHelper.js`.
  * The student receives recommended portions without experiencing an API crash.

### 2.3 Backend Gateway $\longleftrightarrow$ MongoDB Atlas Cloud Store
* **Driver:** Mongoose ODM v8
* **Connection Lifecycle:**
  * `backend/config/db.js` initializes the TLS-encrypted MongoDB Atlas cluster connection.
  * Auto-reconnect listeners monitor connection drops.
  * In-Memory Fallback: If cloud connectivity is blocked, `mockStore.js` seamlessly acts as an in-memory data store for testing and offline demonstrations.

### 2.4 Backend Gateway $\longleftrightarrow$ ESP32 DevKit V1 Edge Firmware
* **Transport:** 2.4 GHz IEEE 802.11 b/g/n Wi-Fi.
* **Architecture:** Asynchronous Long-Polling / FIFO Queue Consumer.
* **Polling Endpoint:** `GET /api/dispense/pending`
  * The ESP32 requests pending work every $1.5\,\text{s}$.
  * The server queries `DispensingRecord` for the oldest document with `status: 'Pending'`.
  * If a job exists, it returns `{ success: true, job: { _id, targetQuantity } }`.
* **Telemetry Callback Endpoint:** `POST /api/dispense/complete`
  * Upon achieving the target pulse count, the ESP32 turns off the pump and sends `{ recordId, actualQuantity }`.
  * Express updates the database record to `status: 'Completed'` and logs the execution duration.

---

## 3. Physical Hardware & Electronics Integration

### 3.1 ESP32 $\longleftrightarrow$ 1-Channel 5V Relay
* **Control Pin:** ESP32 GPIO 26 $\longrightarrow$ Relay `IN`.
* **Logic Type:** Active-LOW.
  * Setting GPIO 26 to `LOW` (`0V`) turns the optocoupler ON, pulling the relay coil down and closing the `Normally Open (NO)` contact.
  * Setting GPIO 26 to `HIGH` (`3.3V`) de-energizes the coil, opening the circuit.
* **Power Isolation:** Relay $V_{CC}$ is connected to ESP32 `VIN` (5V USB rail), while the relay switch controls the completely isolated DC pump battery circuit.

### 3.2 ESP32 $\longleftrightarrow$ YF-S201 Water Flow Sensor
* **Sensor VCC:** Connected to 5V power.
* **Signal Pin:** The yellow pulse wire outputs a 5V square wave.
* **Level Shifter:** Two resistors configured as a voltage divider:
  * $R_1 = 1\,\text{k}\Omega$ (in series with signal)
  * $R_2 = 2\,\text{k}\Omega$ (tied to Ground)
  * The midpoint connects to ESP32 GPIO 4.
* **Interrupt Binding:**
  * Configured via `attachInterrupt(digitalPinToInterrupt(4), pulseCounterISR, RISING);`
  * Each turbine rotation triggers the Interrupt Service Routine (ISR) in IRAM with negligible CPU overhead.

---

## 4. External Data & CSV Importer Integration

FoodSense supports dynamic bulk ingestion of student rosters and historical cafeteria logs:
* **Endpoint:** `POST /api/import/students`
* **Parser:** `multer` (multipart/form-data) + `csv-parser`.
* **Validation:** Rejects malformed USNs, duplicates, or missing department tags, returning an itemized error report while inserting all valid entries.
