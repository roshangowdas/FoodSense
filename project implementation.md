# FoodSense — Technical Project Implementation

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
</p>

## 1. Project Repository Structure
The **FoodSense** repository is organized into cleanly decoupled modules for web frontend, API backend, machine learning inference, and edge IoT firmware:

```
FoodSense/
├── assets/                     # High-resolution vector diagrams and banners
│   └── banner.svg
├── backend/                    # Node.js + Express 5 API Gateway
│   ├── config/db.js            # MongoDB Atlas connection manager
│   ├── controllers/            # Controller business logic (dispense, students, etc.)
│   ├── models/                 # Mongoose schemas (Student, DispensingRecord, etc.)
│   ├── routes/                 # Express REST endpoint routers
│   ├── utils/                  # MockStore fallback, CSV helper, logger
│   └── server.js               # Application entry point & route mounting
├── frontend/                   # React 19 + Vite Single-Page Application
│   ├── src/
│   │   ├── components/         # Reusable UI widgets, navigation, charts
│   │   ├── pages/
│   │   │   ├── admin/          # Executive dashboard & student management
│   │   │   └── student/        # Student portion selector & IoT water trigger
│   │   ├── services/api.js     # Axios API service client
│   │   └── App.jsx             # React routing & application shell
├── iot/                        # Embedded Systems & Virtual Twins
│   ├── foodsense_dispenser.ino # ESP32 DevKit V1 C++ Arduino Firmware
│   └── iot_simulator.py        # Python digital twin & test daemon
├── ml/                         # Machine Learning Microservice
│   ├── app.py                  # FastAPI inference API (:8000)
│   ├── predict.py              # Prediction pipeline invocation
│   ├── train.py                # Model training and hyperparameter tuning
│   └── food_waste_model.joblib # Serialized Scikit-Learn pipeline
└── data/                       # Historical cafeteria datasets & CSV logs
```

---

## 2. Frontend Implementation (React 19 + Vite)

### 2.1 API Service Client (`frontend/src/services/api.js`)
FoodSense encapsulates all backend HTTP interactions in a modular service object using Axios:

```javascript
// Dispense Service Definition
export const dispenseService = {
  requestDispense: async (usn, foodItem, targetQuantity) => {
    const res = await axios.post(`${API_BASE_URL}/dispense/request`, {
      usn,
      foodItem,
      targetQuantity
    });
    return res.data;
  },

  checkStatus: async (recordId) => {
    const res = await axios.get(`${API_BASE_URL}/dispense/status/${recordId}`);
    return res.data;
  },

  emergencyStop: async () => {
    const res = await axios.post(`${API_BASE_URL}/dispense/emergency-stop`);
    return res.data;
  }
};
```

### 2.2 Student Dashboard & IoT Trigger (`frontend/src/pages/student/StudentDashboard.jsx`)
The student portal allows entering a University Seat Number (USN), fetching ML portions, and triggering closed-loop water dispensing:

* **State Synchronization:** Manages `dispensingState` (`idle`, `queued`, `dispensing`, `completed`).
* **Active Ticker Polling:** When a job is dispatched, a `setInterval` ticker queries `/api/dispense/status/:id` every $1500\,\text{ms}$.
* **Optimistic UI Locks:** Disables the trigger button and locks re-submission until physical telemetry confirms completion.

---

## 3. Backend Gateway Implementation (Node.js + Express 5)

### 3.1 Closed-Loop Dispense Controller (`backend/controllers/dispenseController.js`)
Orchestrates queueing, deduplication, and completion callbacks:

* **30-Second Concurrency Lock:**
  ```javascript
  const recentJob = await DispensingRecord.findOne({
    usn,
    status: { $in: ['Pending', 'Completed'] },
    timestamp: { $gte: new Date(Date.now() - 30000) }
  });
  if (recentJob && recentJob.status === 'Pending') {
    return res.status(409).json({
      success: false,
      message: 'A dispensing job for this USN is already pending.'
    });
  }
  ```
* **FIFO Job Fetching for ESP32:**
  ```javascript
  // GET /api/dispense/pending
  const pendingJob = await DispensingRecord.findOne({ status: 'Pending' })
    .sort({ timestamp: 1 });
  res.json({ success: true, job: pendingJob || null });
  ```
* **Physical Telemetry Ingestion:**
  ```javascript
  // POST /api/dispense/complete
  const record = await DispensingRecord.findByIdAndUpdate(
    recordId,
    { status: 'Completed', actualQuantity: Number(actualQuantity) },
    { new: true }
  );
  ```

### 3.2 Resilient In-Memory Proxy (`backend/utils/mockStore.js`)
If connection to MongoDB Atlas drops or fails initial handshake, Express seamlessly engages `mockStore`, maintaining 500 pre-loaded student profiles and an active job queue in RAM.

---

## 4. Machine Learning Implementation (FastAPI + Scikit-Learn)

### 4.1 Feature Transformation & Training Pipeline (`ml/train.py`)
* **Input Features:** `Department`, `Academic_Year`, `Dietary_Preference`, `Meal_Type`, `Food_Item`.
* **Preprocessing:** `OneHotEncoder` for categorical variables, `StandardScaler` for numerical attributes.
* **Algorithm:** Regularized Multi-Output Regressor (Scikit-Learn).
* **Target Variables:** Expected student consumption mass (grams) or volume (mL).

### 4.2 FastAPI Inference Endpoint (`ml/app.py`)
* Listens on `http://127.0.0.1:8000/predict`.
* Enforces non-negative output clamping:
  $$\hat{y}_{\text{final}} = \max(0, \text{round}(\hat{y}, 2))$$
* For `"Water"`, returns calibrated fluid portions (typically $150\,\text{mL} - 250\,\text{mL}$ depending on meal session and historical student demand).

---

## 5. Embedded IoT Firmware Implementation (ESP32 C++)

The firmware located at [`iot/foodsense_dispenser.ino`](iot/foodsense_dispenser.ino) runs on the ESP32 DevKit V1:

```cpp
// Pin Assignments
const int FLOW_SENSOR_PIN = 4;   // Hardware Interrupt on GPIO 4
const int RELAY_PIN       = 26;  // Active-LOW Relay Control on GPIO 26

// Calibration: YF-S201 produces ~450 pulses per 1000 mL
const float PULSES_PER_LITRE = 450.0;
volatile unsigned long pulseCounter = 0;

// Interrupt Service Routine in IRAM for maximum speed
void IRAM_ATTR pulseCounterISR() {
  pulseCounter++;
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH); // Relay OFF (Active-LOW)

  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounterISR, RISING);

  connectToWiFi();
}
```

### 5.1 Closed-Loop Actuation Logic with Watchdog
```cpp
void executeDispenseJob(String recordId, float targetML) {
  pulseCounter = 0;
  digitalWrite(RELAY_PIN, LOW); // Turn Pump ON
  unsigned long startTime = millis();
  const unsigned long TIMEOUT_MS = 15000; // 15-second safety cutoff

  while (true) {
    float currentML = (pulseCounter / PULSES_PER_LITRE) * 1000.0;
    
    // Condition 1: Target reached
    if (currentML >= targetML) break;

    // Condition 2: Watchdog timeout safety
    if (millis() - startTime > TIMEOUT_MS) {
      Serial.println("WARNING: Dispense timed out! Shutting off pump.");
      break;
    }
    delay(10);
  }

  digitalWrite(RELAY_PIN, HIGH); // Turn Pump OFF immediately
  float finalML = (pulseCounter / PULSES_PER_LITRE) * 1000.0;
  postCompletion(recordId, finalML);
}
```

---

## 6. Automated Testing & Verification Suite

The repository contains an automated end-to-end verification engine in `backend/verify_student_iot_pipeline.js` and a hardware simulator in `iot/iot_simulator.py`:

```bash
# Execute end-to-end multi-department test across CS, IS, EC, DS, AIML
node backend/verify_student_iot_pipeline.js
```

**Verification Results:**
* 5 Unique Department Lookups: **PASSED (100%)**
* Predictive Portion Inference: **PASSED (100%)**
* Closed-Loop Dispensing Queue & Execution: **PASSED (100%)**
* Safety Deduplication Locking: **PASSED (100%)**
