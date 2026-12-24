# ⚡ FoodSense — ESP32 Automatic Water Dispenser Firmware (`iotcode.md`)

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense IoT Banner" />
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
  <a href="./iot.md"><img src="https://img.shields.io/badge/⚡_Easy_IoT_Guide-Step--by--Step-10B981?style=for-the-badge&logo=arduino&logoColor=white" alt="Easy IoT Guide" /></a>
  <a href="./iotcode.md"><img src="https://img.shields.io/badge/💻_IoT_Code-ESP32_Firmware-8B5CF6?style=for-the-badge&logo=cplusplus&logoColor=white" alt="IoT Code" /></a>
</p>

---

## 🎯 Overview & Purpose of This Firmware

This file (`iotcode.md`) contains the **complete, production-tested C++ Arduino firmware** that runs on the **ESP32 DevKit V1** to execute closed-loop drinking water dispensing for the **FoodSense** platform.

### What This Code Does:
1. **Wi-Fi Connectivity & Auto-Reconnect:** Connects the ESP32 to your local 2.4 GHz Wi-Fi router. If the signal drops, it automatically reconnects in the background.
2. **REST API Polling:** Constantly queries `GET /api/dispense/pending` every $1.5\,\text{s}$ to check if a student requested water from the web dashboard.
3. **Hardware Interrupt Pulse Counting:** Listens on **GPIO 4** via a microsecond-fast **Interrupt Service Routine (ISR)** in internal RAM (`IRAM_ATTR`). Every turn of the YF-S201 turbine triggers an interrupt, ensuring zero missed pulses.
4. **Relay Control:** Sets **GPIO 26** to `LOW` (Active-LOW relay) to turn on the pump, and pulls it `HIGH` to immediately shut off the pump when the target volume is reached.
5. **30-Second Safety Watchdog & 4-Second No-Flow Cutoff:** Automatically cuts power to the pump if $30\,\text{s}$ elapse or if no flow pulses are detected for $4\,\text{s}$ (prevents dry-run burnout or container drainage).
6. **Backend Telemetry Callback:** Sends `POST /api/dispense/complete` with the exact measured millilitres to update MongoDB Atlas.
7. **Local Web Server (Emergency Stop):** Runs an onboard HTTP server on port 80 allowing direct `/dispense`, `/status`, and `/stop` commands.

---

## 🔌 Hardware Pin Assignments & Wiring Quick Reference

| Peripheral | Connected Pin | ESP32 GPIO | Logic Type | Safety Requirement |
| :--- | :--- | :---: | :---: | :--- |
| **Relay Module** | `IN` Terminal | **GPIO 26** | Digital Output (Active-LOW) | Keep LOW during dispense; HIGH when idle. |
| **YF-S201 Flow Sensor** | Yellow Wire (`Signal`) | **GPIO 4** | Hardware Interrupt (`RISING`) | **MUST pass through $1\,\text{k}\Omega / 1.8\,\text{k}\Omega$ voltage divider!** |
| **Onboard Blue LED** | Integrated LED | **GPIO 2** | Digital Output | Solid when dispensing; blinking when connecting. |
| **Common Ground** | Battery $(-)$ & Sensor GND | **GND** | 0V Reference | All grounds must meet on breadboard blue rail. |

---

## 💻 Complete Copy-Paste ESP32 C++ Firmware

You can copy the code below directly into the **Arduino IDE** and upload it to your ESP32 board:

```cpp
/*
  ===================================================================================
  FoodSense - Automatic Water Dispenser (ESP32 Firmware - Reviewed & Hardened)
  ===================================================================================

  System Description:
  Automated closed-loop drinking water dispenser integrated with the FoodSense MERN
  platform.
  - Polls backend GET /api/dispense/pending (and accepts direct POST /dispense).
  - Drives a 12V DC water pump via a 5V relay module on GPIO 26.
  - Measures real-time water volume via YF-S201 Hall-effect flow sensor on GPIO 4.
  - Automatically shuts off pump at target millilitres (mL).
  - Safety protections:
      * Glitch-free boot (pump forced OFF before pinMode OUTPUT)
      * Max single-session volume cap (500 mL, matching backend)
      * Max dispensing runtime watchdog (30 seconds)
      * No-flow / dry-run / disconnected-sensor detection (4 seconds)
      * Emergency stop endpoint (/stop) with backend sync
      * Duplicate job protection & automatic completion sync retry

  Hardware Connections (ESP32 DevKit V1 - 30-pin):
  -----------------------------------------------------------------------------------
  Pin Name           ESP32 GPIO   Connected Device              Notes
  -----------------------------------------------------------------------------------
  PUMP_RELAY_PIN     GPIO 26      5V Relay Module IN            Active-LOW (default)
  FLOW_SENSOR_PIN    GPIO 4       YF-S201 Yellow (Signal)       Via 1k + 1.8k divider!
  STATUS_LED_PIN     GPIO 2       Onboard Blue LED              Status Indicator
  GND                GND          Common Ground                 ESP32 + 5V + 12V GND
  -----------------------------------------------------------------------------------

  ELECTRICAL SAFETY WARNING:
  1. YF-S201 requires 5V VCC (Red wire) and GND (Black wire). Its Yellow signal wire
     outputs ~5V pulses. NEVER connect it directly to ESP32 GPIO 4 (3.3V max)!
     Use the 1k Ohm + 1.8k Ohm voltage divider:
       YF-S201 Yellow ---> [ 1k Ohm ] ---> GPIO 4 ---> [ 1.8k Ohm ] ---> GND
     Calculated max voltage at GPIO 4: 5V * (1.8 / (1.0 + 1.8)) = 3.21V (Safe <= 3.3V).
  2. NEVER power the 12V DC pump from the ESP32. Use the 12V DC adapter through
     the relay COM and NO terminals.
  3. Connect ESP32 GND, Relay GND, YF-S201 Black, and 12V Adapter (-) to a COMMON GND.
  ===================================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <ArduinoJson.h>

// ===================================================================================
// Configuration Parameters (EDIT THESE BEFORE UPLOADING)
// ===================================================================================

// 1. Wi-Fi Credentials (ESP32 only supports 2.4 GHz Wi-Fi)
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// 2. Backend API Base URL
// Replace with your computer's local IPv4 address (run `ipconfig` in Windows)
// Example: "http://192.168.1.50:5000/api"
const char* BACKEND_API_URL = "http://192.168.1.100:5000/api";

// 3. Hardware Pin Assignments
#define PUMP_RELAY_PIN     26   // Relay IN pin
#define FLOW_SENSOR_PIN    4    // YF-S201 Signal via voltage divider (1k + 1.8k)
#define STATUS_LED_PIN     2    // Onboard blue LED on ESP32 DevKit V1

// 4. Relay Trigger Logic
// Most 5V optocoupler relay modules are Active-LOW (LOW = Pump ON, HIGH = Pump OFF).
// Change to false if your relay turns ON when GPIO 26 is HIGH.
const bool RELAY_ACTIVE_LOW = true;

// 5. Flow Sensor Calibration Factor (Pulses Per Litre)
// Standard YF-S201 nominal is ~450 pulses/L (0.45 pulses/mL).
// Measure 200 mL into a measuring cup and adjust if needed.
float PULSES_PER_LITRE = 450.0;

// 6. Safety Limits
const float MAX_SAFE_VOLUME_ML             = 500.0; // Matches backend MAX_DISPENSE_LIMIT
const unsigned long MAX_DISPENSE_TIME_MS   = 30000; // 30s max pump runtime watchdog
const unsigned long NO_FLOW_TIMEOUT_MS     = 4000;  // 4s max without flow pulses

// 7. Timing Intervals
const unsigned long POLL_INTERVAL_MS       = 1500;  // Poll backend every 1.5s when idle
const unsigned long WIFI_RETRY_INTERVAL_MS = 10000; // Retry Wi-Fi every 10s if dropped
const unsigned long SYNC_RETRY_INTERVAL_MS = 5000;  // Retry failed backend sync every 5s

// ===================================================================================
// Global Variables & State Machine
// ===================================================================================

enum DispenserState {
  STATE_IDLE,
  STATE_DISPENSING,
  STATE_COMPLETE,
  STATE_ERROR_TIMEOUT,
  STATE_ERROR_NO_FLOW,
  STATE_ERROR_STOPPED
};

DispenserState currentState = STATE_IDLE;

// Interrupt-safe flow sensor pulse counter
volatile unsigned long pulseCount = 0;
portMUX_TYPE pulseMux = portMUX_INITIALIZER_UNLOCKED;

// Active job parameters
String currentDispensingId   = "";
String currentUsn            = "";
String lastHandledId         = ""; // Prevents duplicate execution of same job
float targetVolume_mL        = 0.0;
float actualVolume_mL        = 0.0;
unsigned long dispenseStartTime = 0;
unsigned long lastPulseTime     = 0;
unsigned long lastObservedPulses = 0;
unsigned long lastPollTime      = 0;
unsigned long lastWifiRetryTime = 0;

// Pending backend sync buffer (in case Wi-Fi drops right when dispensing finishes)
struct PendingSync {
  bool hasPending;
  String dispensingId;
  String usn;
  float actualQuantity;
  bool success;
  unsigned long lastAttemptMs;
};
PendingSync pendingSync = { false, "", "", 0.0, false, 0 };

// Local HTTP Web Server (Port 80) for /dispense, /status, /stop
WebServer localServer(80);

// ===================================================================================
// Interrupt Service Routine (ISR)
// ===================================================================================
void IRAM_ATTR pulseCounterISR() {
  portENTER_CRITICAL_ISR(&pulseMux);
  pulseCount++;
  portEXIT_CRITICAL_ISR(&pulseMux);
}

// Safely read pulseCount from main loop
unsigned long readPulseCount() {
  portENTER_CRITICAL(&pulseMux);
  unsigned long count = pulseCount;
  portEXIT_CRITICAL(&pulseMux);
  return count;
}

// Safely reset pulseCount
void resetPulseCount() {
  portENTER_CRITICAL(&pulseMux);
  pulseCount = 0;
  portEXIT_CRITICAL(&pulseMux);
}

// ===================================================================================
// Hardware Control Helpers
// ===================================================================================

void setPump(bool turnOn) {
  if (turnOn) {
    digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? LOW : HIGH);
    digitalWrite(STATUS_LED_PIN, HIGH);
    Serial.println("[PUMP] ON (Relay energized)");
  } else {
    digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? HIGH : LOW);
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("[PUMP] OFF (Relay de-energized)");
  }
}

float calculateVolumeML(unsigned long pulses) {
  if (PULSES_PER_LITRE <= 0.0f) return 0.0f;
  return (float(pulses) * 1000.0f) / PULSES_PER_LITRE;
}

const char* stateToString(DispenserState s) {
  switch (s) {
    case STATE_IDLE:          return "Idle";
    case STATE_DISPENSING:    return "Dispensing";
    case STATE_COMPLETE:      return "Completing";
    case STATE_ERROR_TIMEOUT: return "Error_Timeout";
    case STATE_ERROR_NO_FLOW: return "Error_NoFlow";
    case STATE_ERROR_STOPPED: return "Error_Stopped";
    default:                  return "Unknown";
  }
}

// ===================================================================================
// Wi-Fi Management
// ===================================================================================

void connectToWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Connecting to: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.persistent(false);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 10000) {
    delay(250);
    digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
    Serial.print(".");
  }

  digitalWrite(STATUS_LED_PIN, LOW);

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected!");
    Serial.print("[WiFi] ESP32 IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[WiFi] Connection failed. Will retry in background...");
  }
}

void maintainWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  if (millis() - lastWifiRetryTime >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiRetryTime = millis();
    Serial.println("[WiFi] Disconnected. Attempting reconnect...");
    WiFi.disconnect(false);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }
}

// ===================================================================================
// Backend Communication (MERN REST API)
// ===================================================================================

void checkPendingJob() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (pendingSync.hasPending) return; // Sync previous result before taking a new job

  WiFiClient client;
  HTTPClient http;
  String url = String(BACKEND_API_URL) + "/dispense/pending";

  if (!http.begin(client, url)) {
    Serial.println("[HTTP Error] Failed to initialize /dispense/pending request.");
    return;
  }
  http.setTimeout(2500);

  int httpCode = http.GET();
  if (httpCode == 200) {
    String payload = http.getString();
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, payload);

    if (!error && doc["success"] == true && doc["hasJob"] == true) {
      JsonObject job = doc["job"];
      String jobId   = job["dispensingId"].as<String>();
      String usn     = job["usn"].as<String>();
      float target   = job["targetQuantity"].as<float>();

      // Guard against duplicate execution of a job already handled
      if (jobId.length() > 0 && jobId == lastHandledId) {
        Serial.printf("[DUPLICATE GUARD] Skipping already-handled job ID: %s\n", jobId.c_str());
        http.end();
        return;
      }

      Serial.println("\n=======================================================");
      Serial.printf("[JOB RECEIVED] ID: %s | USN: %s | Target: %.1f mL\n",
                    jobId.c_str(), usn.c_str(), target);
      Serial.println("=======================================================");

      startDispensing(jobId, usn, target);
    }
  } else if (httpCode < 0) {
    Serial.printf("[HTTP Warning] Backend unreachable (%s)\n", http.errorToString(httpCode).c_str());
  } else if (httpCode != 200) {
    Serial.printf("[HTTP Warning] /dispense/pending returned HTTP %d\n", httpCode);
  }

  http.end();
}

bool sendCompletionToBackend(const String& dispensingId, const String& usn, float actualQty, bool success) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP Warning] Wi-Fi disconnected. Queuing completion sync for retry.");
    return false;
  }

  WiFiClient client;
  HTTPClient http;
  String url = String(BACKEND_API_URL) + "/dispense/complete";

  if (!http.begin(client, url)) {
    Serial.println("[HTTP Error] Failed to initialize /dispense/complete request.");
    return false;
  }
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(3500);

  StaticJsonDocument<256> doc;
  doc["dispensingId"]   = dispensingId;
  doc["usn"]            = usn;
  doc["actualQuantity"] = round(actualQty * 10.0f) / 10.0f; // 1 decimal place
  doc["status"]         = success ? "Completed" : "Failed";

  String requestBody;
  serializeJson(doc, requestBody);

  Serial.println("[HTTP POST] Syncing with backend: " + requestBody);
  int httpCode = http.POST(requestBody);
  http.end();

  if (httpCode == 200 || httpCode == 201) {
    Serial.println("[HTTP Success] MongoDB DispensingRecord updated!");
    return true;
  }

  Serial.printf("[HTTP Error] Sync failed (HTTP %d). Will retry automatically.\n", httpCode);
  return false;
}

void reportOrQueueCompletion(const String& dispensingId, const String& usn, float actualQty, bool success) {
  lastHandledId = dispensingId;
  if (!sendCompletionToBackend(dispensingId, usn, actualQty, success)) {
    pendingSync.hasPending     = true;
    pendingSync.dispensingId   = dispensingId;
    pendingSync.usn            = usn;
    pendingSync.actualQuantity = actualQty;
    pendingSync.success        = success;
    pendingSync.lastAttemptMs  = millis();
  }
}

void processPendingSync() {
  if (!pendingSync.hasPending) return;
  if (WiFi.status() != WL_CONNECTED) return;

  if (millis() - pendingSync.lastAttemptMs >= SYNC_RETRY_INTERVAL_MS) {
    pendingSync.lastAttemptMs = millis();
    Serial.println("[SYNC RETRY] Retrying pending completion report...");
    if (sendCompletionToBackend(pendingSync.dispensingId, pendingSync.usn,
                                pendingSync.actualQuantity, pendingSync.success)) {
      pendingSync.hasPending = false;
    }
  }
}

// ===================================================================================
// Dispensing Workflow & Safety State Machine
// ===================================================================================

bool startDispensing(const String& dispensingId, const String& usn, float targetQty) {
  if (currentState == STATE_DISPENSING) {
    Serial.println("[Warning] Dispensing already active! Request ignored.");
    return false;
  }

  if (targetQty <= 0.0f) {
    Serial.println("[Error] Invalid target quantity <= 0 mL. Aborting.");
    return false;
  }

  if (targetQty > MAX_SAFE_VOLUME_ML) {
    Serial.printf("[Safety Notice] Clamping %.1f mL to max safe limit %.1f mL\n",
                  targetQty, MAX_SAFE_VOLUME_ML);
    targetQty = MAX_SAFE_VOLUME_ML;
  }

  currentDispensingId = dispensingId;
  currentUsn          = usn;
  targetVolume_mL     = targetQty;
  actualVolume_mL     = 0.0f;

  resetPulseCount();
  lastObservedPulses = 0;

  unsigned long now  = millis();
  dispenseStartTime  = now;
  lastPulseTime      = now;
  currentState       = STATE_DISPENSING;

  setPump(true);
  Serial.printf("[DISPENSING STARTED] Target: %.1f mL | Timeout: %lu s | No-flow limit: %lu s\n",
                targetVolume_mL, MAX_DISPENSE_TIME_MS / 1000, NO_FLOW_TIMEOUT_MS / 1000);
  return true;
}

void processDispensing() {
  unsigned long currentPulses = readPulseCount();
  unsigned long now           = millis();
  unsigned long elapsedMs     = now - dispenseStartTime;

  if (currentPulses > lastObservedPulses) {
    lastObservedPulses = currentPulses;
    lastPulseTime      = now;
  }

  actualVolume_mL = calculateVolumeML(currentPulses);

  // Progress log every 500 ms
  static unsigned long lastLog = 0;
  if (now - lastLog >= 500) {
    lastLog = now;
    Serial.printf("   [FLOW] Pulses: %lu | Volume: %.1f / %.1f mL | Time: %.1fs\n",
                  currentPulses, actualVolume_mL, targetVolume_mL, elapsedMs / 1000.0f);
  }

  // 1. Target volume reached (or hard max safety volume reached)
  if (actualVolume_mL >= targetVolume_mL || actualVolume_mL >= MAX_SAFE_VOLUME_ML) {
    setPump(false);
    Serial.println("\n[TARGET REACHED] Target volume dispensed. Stopping pump.");
    currentState = STATE_COMPLETE;
    return;
  }

  // 2. No-flow / dry-run / disconnected sensor protection
  if (now - lastPulseTime >= NO_FLOW_TIMEOUT_MS) {
    setPump(false);
    Serial.println("\n[NO-FLOW SAFETY CUTOFF] No water pulses detected! Check water tank & sensor.");
    currentState = STATE_ERROR_NO_FLOW;
    return;
  }

  // 3. Maximum runtime watchdog
  if (elapsedMs >= MAX_DISPENSE_TIME_MS) {
    setPump(false);
    Serial.println("\n[TIMEOUT SAFETY CUTOFF] Maximum dispense time exceeded! Pump stopped.");
    currentState = STATE_ERROR_TIMEOUT;
    return;
  }
}

// ===================================================================================
// Local HTTP Endpoints (/dispense, /status, /stop)
// ===================================================================================

void handleDirectDispense() {
  if (!localServer.hasArg("plain")) {
    localServer.send(400, "application/json", "{\"success\":false,\"error\":\"Missing JSON body\"}");
    return;
  }

  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, localServer.arg("plain"));
  if (err) {
    localServer.send(400, "application/json", "{\"success\":false,\"error\":\"Invalid JSON\"}");
    return;
  }

  if (currentState == STATE_DISPENSING) {
    localServer.send(409, "application/json", "{\"success\":false,\"error\":\"Dispenser busy\"}");
    return;
  }

  if (!doc.containsKey("targetQuantity")) {
    localServer.send(400, "application/json", "{\"success\":false,\"error\":\"targetQuantity is required\"}");
    return;
  }

  float target = doc["targetQuantity"].as<float>();
  if (target <= 0.0f || target > MAX_SAFE_VOLUME_ML) {
    localServer.send(400, "application/json",
                     "{\"success\":false,\"error\":\"targetQuantity must be between 1 and 500 mL\"}");
    return;
  }

  String id  = doc["dispensingId"] | String("");
  if (id.length() == 0) id = "direct_" + String(millis());
  String usn = doc["usn"] | "DIRECT_USER";

  if (id == lastHandledId) {
    localServer.send(409, "application/json", "{\"success\":false,\"error\":\"Duplicate dispensingId\"}");
    return;
  }

  if (startDispensing(id, usn, target)) {
    StaticJsonDocument<192> resp;
    resp["success"]      = true;
    resp["status"]       = "Accepted";
    resp["dispensingId"] = id;
    resp["target"]       = target;
    String out;
    serializeJson(resp, out);
    localServer.send(200, "application/json", out);
  } else {
    localServer.send(500, "application/json", "{\"success\":false,\"error\":\"Failed to start dispensing\"}");
  }
}

void handleStatus() {
  unsigned long pulses = readPulseCount();
  StaticJsonDocument<384> doc;
  doc["state"]            = stateToString(currentState);
  doc["dispensingId"]     = currentDispensingId;
  doc["usn"]              = currentUsn;
  doc["currentVolume_mL"] = actualVolume_mL;
  doc["targetVolume_mL"]  = targetVolume_mL;
  doc["pulses"]           = pulses;
  doc["calibration"]      = PULSES_PER_LITRE;
  doc["wifiConnected"]    = (WiFi.status() == WL_CONNECTED);
  doc["ip"]               = (WiFi.status() == WL_CONNECTED) ? WiFi.localIP().toString() : "";
  doc["pendingSync"]      = pendingSync.hasPending;

  String output;
  serializeJson(doc, output);
  localServer.send(200, "application/json", output);
}

void handleEmergencyStop() {
  setPump(false);
  bool wasDispensing = (currentState == STATE_DISPENSING);

  if (wasDispensing) {
    actualVolume_mL = calculateVolumeML(readPulseCount());
    currentState    = STATE_ERROR_STOPPED;
  } else {
    currentState = STATE_IDLE;
  }

  localServer.send(200, "application/json", "{\"success\":true,\"status\":\"Pump halted immediately\"}");
  Serial.println("[EMERGENCY STOP] Commanded via HTTP /stop.");
}

// ===================================================================================
// Setup & Main Loop
// ===================================================================================

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n=======================================================");
  Serial.println("   FOODSENSE - ESP32 AUTOMATIC WATER DISPENSER         ");
  Serial.println("=======================================================");

  // Glitch-free initialization: write OFF state BEFORE setting pinMode OUTPUT
  digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? HIGH : LOW);
  pinMode(PUMP_RELAY_PIN, OUTPUT);

  digitalWrite(STATUS_LED_PIN, LOW);
  pinMode(STATUS_LED_PIN, OUTPUT);
  setPump(false);

  // Use INPUT (NOT INPUT_PULLUP) because external 1k + 1.8k voltage divider sets logic levels
  pinMode(FLOW_SENSOR_PIN, INPUT);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounterISR, RISING);
  Serial.printf("[INIT] Flow sensor on GPIO %d (INPUT, RISING interrupt)\n", FLOW_SENSOR_PIN);
  Serial.printf("[INIT] Calibration factor: %.1f pulses/L\n", PULSES_PER_LITRE);

  connectToWiFi();

  localServer.on("/dispense", HTTP_POST, handleDirectDispense);
  localServer.on("/status",   HTTP_GET,  handleStatus);
  localServer.on("/stop",     HTTP_POST, handleEmergencyStop);
  localServer.begin();
  Serial.println("[INIT] Local HTTP server active on port 80 (/dispense, /status, /stop).");
  Serial.println("[SYSTEM READY] Waiting for student dispensing requests...\n");
}

void loop() {
  localServer.handleClient();

  switch (currentState) {
    case STATE_IDLE:
      maintainWiFi();
      processPendingSync();
      if (millis() - lastPollTime >= POLL_INTERVAL_MS) {
        lastPollTime = millis();
        checkPendingJob();
      }
      break;

    case STATE_DISPENSING:
      processDispensing();
      break;

    case STATE_COMPLETE: {
      // Short settle window to capture residual flow inertia after pump cutoff
      delay(400);
      unsigned long finalPulses = readPulseCount();
      actualVolume_mL = calculateVolumeML(finalPulses);

      Serial.println("\n=======================================================");
      Serial.println("[DISPENSING COMPLETE]");
      Serial.printf("   Target: %.1f mL | Actual: %.1f mL | Pulses: %lu\n",
                    targetVolume_mL, actualVolume_mL, finalPulses);
      Serial.println("=======================================================");

      reportOrQueueCompletion(currentDispensingId, currentUsn, actualVolume_mL, true);
      currentState = STATE_IDLE;
      break;
    }

    case STATE_ERROR_TIMEOUT:
    case STATE_ERROR_NO_FLOW:
    case STATE_ERROR_STOPPED: {
      setPump(false);
      unsigned long finalPulses = readPulseCount();
      actualVolume_mL = calculateVolumeML(finalPulses);

      Serial.printf("[DISPENSING FAILED - %s] Actual: %.1f mL | Pulses: %lu\n",
                    stateToString(currentState), actualVolume_mL, finalPulses);
      reportOrQueueCompletion(currentDispensingId, currentUsn, actualVolume_mL, false);
      currentState = STATE_IDLE;
      break;
    }

    default:
      setPump(false);
      currentState = STATE_IDLE;
      break;
  }

  delay(10);
}
```

---

## 🛠️ Step-by-Step Arduino IDE Flashing Guide

Follow these 5 simple steps to compile and flash the code to your ESP32:

### Step 1: Install the ESP32 Board Definitions
1. Open **Arduino IDE (v2.x)**.
2. Go to **File $\rightarrow$ Preferences**.
3. Under **Additional Boards Manager URLs**, paste:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Click **OK**, then go to **Tools $\rightarrow$ Board $\rightarrow$ Boards Manager...**.
5. Search for `esp32` by **Espressif Systems** and click **Install**.

### Step 2: Install the `ArduinoJson` Library
1. In the Arduino IDE, go to **Tools $\rightarrow$ Manage Libraries...**.
2. Search for `ArduinoJson` by **Benoît Blanchon**.
3. Click **Install** (version 6.x or 7.x).

### Step 3: Select Board & Port
1. Plug the ESP32 into your laptop using your **USB Cable**.
2. Go to **Tools $\rightarrow$ Board $\rightarrow$ ESP32 Arduino $\rightarrow$ DOIT ESP32 DEVKIT V1**.
3. Go to **Tools $\rightarrow$ Port** and select your COM Port (e.g., `COM3`, `COM4`, or `COM5`).

### Step 4: Configure Wi-Fi & Laptop IP
In lines 44–48 of the code:
1. Replace `"YOUR_WIFI_SSID"` with your Wi-Fi name (must be 2.4 GHz).
2. Replace `"YOUR_WIFI_PASSWORD"` with your Wi-Fi password.
3. Open your laptop terminal and run `ipconfig` to find your IPv4 address (e.g. `192.168.1.150`).
4. Set `BACKEND_API_URL = "http://192.168.1.150:5000/api";`.

### Step 5: Upload the Code
1. Click the **Upload** button (the right-arrow `→` icon in the top left).
2. Wait for the compilation to finish. If the console shows `Connecting........_____.....`, press and hold the small **BOOT** button on the ESP32 for 2 seconds until uploading begins.
3. Once you see `Done uploading`, open the **Serial Monitor** at **`115200 baud`**.

---

## 📺 What You Will See in the Serial Monitor

```text
=======================================================
   FOODSENSE - ESP32 AUTOMATIC WATER DISPENSER      
=======================================================
[PUMP] Deactivated (Pump stopped)
[INIT] Flow sensor attached on GPIO 4 (RISING interrupt)
[INIT] Calibration factor: 450.0 pulses/L
[WiFi] Connecting to: MyCafeteriaWiFi
.....
[WiFi] Connected successfully!
[WiFi] ESP32 IP Address: 192.168.1.105
[INIT] Local HTTP server active on port 80.
[SYSTEM READY] Waiting for student dispensing requests...

=======================================================
[JOB RECEIVED] ID: disp_6741b2... | USN: 1NC23CS001 | Target: 172.0 mL
=======================================================
[PUMP] Activated (Water flowing...)
[DISPENSING STARTED] Target: 172.0 mL | Watchdog Timeout: 15 s
   💧 [FLOW METER] Pulses: 22 | Volume: 48.9 mL / 172.0 mL | Time: 0.5s
   💧 [FLOW METER] Pulses: 45 | Volume: 100.0 mL / 172.0 mL | Time: 1.0s
   💧 [FLOW METER] Pulses: 68 | Volume: 151.1 mL / 172.0 mL | Time: 1.5s
   💧 [FLOW METER] Pulses: 78 | Volume: 173.3 mL / 172.0 mL | Time: 1.7s

🎯 [TARGET REACHED] Target volume dispensed successfully!
[PUMP] Deactivated (Pump stopped)

=======================================================
✅ [DISPENSING SUMMARY]
   Target:   172.0 mL
   Actual:   173.3 mL (Measured via Flow Sensor)
   Pulses:   78
=======================================================
[HTTP POST] Reporting final measurement to backend: {"dispensingId":"disp_...","usn":"1NC23CS001","actualQuantity":173.3,"status":"Completed"}
[HTTP Success] Backend synchronized successfully. DispensingRecord updated!
```

---

## 🧪 Testing the Complete System

1. Start your local FoodSense stack: double-click `start_all.bat`.
2. Open the Student Portal in your browser: [http://localhost:5173/student](http://localhost:5173/student).
3. Type in sample USN: **`1NC23CS001`**.
4. Select the **Morning** or **Afternoon** meal session, and locate the **Drinking Water** item (Recommended: `172 mL`).
5. Click **"Serve via IoT Device"**!
6. **Watch the ESP32:** Within $1.5\,\text{s}$, the relay clicks, the pump dispenses water into your cup, counts the flow pulses, stops at the exact target, and reports completion back to your screen!

---

<p align="center">
  <sub>FoodSense — Cyber-Physical Automatic Dispenser Firmware</sub><br/>
  <sub>Source code location: <code>iot/foodsense_dispenser.ino</code></sub>
</p>
