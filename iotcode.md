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
5. **15-Second Safety Watchdog:** Automatically cuts power to the pump if $15\,\text{s}$ elapse (prevents pump burnout or container drainage if tubing is blocked).
6. **Backend Telemetry Callback:** Sends `POST /api/dispense/complete` with the exact measured millilitres to update MongoDB Atlas.
7. **Local Web Server (Emergency Stop):** Runs an onboard HTTP server on port 80 allowing direct `/dispense`, `/status`, and `/stop` commands.

---

## 🔌 Hardware Pin Assignments & Wiring Quick Reference

| Peripheral | Connected Pin | ESP32 GPIO | Logic Type | Safety Requirement |
| :--- | :--- | :---: | :---: | :--- |
| **Relay Module** | `IN` Terminal | **GPIO 26** | Digital Output (Active-LOW) | Keep LOW during dispense; HIGH when idle. |
| **YF-S201 Flow Sensor** | Yellow Wire (`Signal`) | **GPIO 4** | Hardware Interrupt (`RISING`) | **MUST pass through $1\,\text{k}\Omega / 2\,\text{k}\Omega$ voltage divider!** |
| **Onboard Blue LED** | Integrated LED | **GPIO 2** | Digital Output | Solid when dispensing; blinking when connecting. |
| **Common Ground** | Battery $(-)$ & Sensor GND | **GND** | 0V Reference | All grounds must meet on breadboard blue rail. |

---

## 💻 Complete Copy-Paste ESP32 C++ Firmware

You can copy the code below directly into the **Arduino IDE** and upload it to your ESP32 board:

```cpp
/*
  ===================================================================================
  FoodSense - Automatic Water Dispenser (ESP32 Firmware)
  ===================================================================================
  
  System Description:
  Automated closed-loop drinking water dispenser integrated with the FoodSense platform.
  - Receives ML-predicted portion demand for a validated student USN.
  - Drives DC water pump via relay module on GPIO 26.
  - Measures real-time water volume via YF-S201 Hall-effect flow sensor interrupts on GPIO 4.
  - Automatically shuts off pump once the target millilitres (mL) are reached.
  - Safety cutoff watchdog prevents pump overrun or dry-run damage (15s cutoff).
  - Reports actual dispensed volume to backend database (DispensingRecord & MealHistory).

  Hardware Connections (ESP32 DevKit V1):
  -----------------------------------------------------------------------------------
  Pin Name           ESP32 GPIO   Connected Device              Description
  -----------------------------------------------------------------------------------
  PUMP_RELAY_PIN     GPIO 26      Relay Module IN               Controls 5V/12V DC Pump
  FLOW_SENSOR_PIN    GPIO 4       YF-S201 Signal (Yellow Wire)  Pulse Interrupt Input (3.3V)
  STATUS_LED_PIN     GPIO 2       Onboard Blue LED              Status / Activity Indicator
  GND                GND          Common Ground                 Connected to Power Supply GND
  -----------------------------------------------------------------------------------

  ELECTRICAL SAFETY WARNING:
  1. The YF-S201 flow sensor requires 5V VCC. Its yellow signal wire outputs 5V pulses!
     DO NOT connect 5V signal directly to ESP32 (3.3V max). Use a simple voltage divider:
     Flow Yellow Wire -> [ 1k Ohm ] -> Junction (GPIO 4) -> [ 2k Ohm ] -> GND.
  2. NEVER power the water pump directly from ESP32 pins. Use an external battery.
  3. Ensure a COMMON GROUND between the external battery (-) and ESP32 GND.
  ===================================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <ArduinoJson.h>

// ===================================================================================
// Configuration Parameters (EDIT THESE 3 LINES FOR YOUR SETUP!)
// ===================================================================================

// 1. Your 2.4 GHz Wi-Fi Network Name & Password
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// 2. Your Laptop's IPv4 Address on the same Wi-Fi network (Port 5000)
// To find your laptop IP: Open terminal and run 'ipconfig' (e.g., http://192.168.1.150:5000/api)
const char* BACKEND_API_URL = "http://192.168.1.100:5000/api";

// ===================================================================================
// Hardware Pin & Calibration Settings
// ===================================================================================

#define PUMP_RELAY_PIN     26   // Safe GPIO for Relay control
#define FLOW_SENSOR_PIN    4    // Interrupt-capable GPIO for YF-S201 flow sensor
#define STATUS_LED_PIN     2    // Onboard status LED

// Relay Trigger Logic (Active-LOW: setting LOW turns pump ON)
const bool RELAY_ACTIVE_LOW = true;

// Flow Sensor Calibration Factor (Pulses Per Litre)
// Standard YF-S201 nominal is ~450 pulses/L (~4.5 pulses per 10 mL).
float PULSES_PER_LITRE = 450.0;

// Safety Limits
const float MAX_SAFE_VOLUME_ML          = 500.0;   // Maximum allowed volume in a single session
const unsigned long MAX_DISPENSE_TIME_MS = 15000;   // Watchdog: 15s max pump run time

// Polling interval when idle (milliseconds)
const unsigned long POLL_INTERVAL_MS = 1500;

// ===================================================================================
// Global State Machine & Variables
// ===================================================================================

enum DispenserState {
  STATE_IDLE,
  STATE_DISPENSING,
  STATE_STOPPING,
  STATE_COMPLETE,
  STATE_ERROR_TIMEOUT
};

DispenserState currentState = STATE_IDLE;

// Interrupt flow sensor pulse counter (Must be volatile!)
volatile unsigned long pulseCount = 0;

// Active job parameters
String currentDispensingId = "";
String currentUsn          = "";
float targetVolume_mL      = 0.0;
float actualVolume_mL      = 0.0;
unsigned long dispenseStartTime = 0;
unsigned long lastPollTime      = 0;

// Local Web Server for direct push commands (Port 80)
WebServer localServer(80);

// ===================================================================================
// Interrupt Service Routine (ISR) - Runs in high-speed IRAM
// ===================================================================================
void IRAM_ATTR pulseCounterISR() {
  pulseCount++;
}

// ===================================================================================
// Hardware Control Helpers
// ===================================================================================

void setPump(bool state) {
  if (state) {
    // Turn Pump ON (Active-LOW: LOW = ON)
    digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? LOW : HIGH);
    digitalWrite(STATUS_LED_PIN, HIGH);
    Serial.println("[PUMP] Activated (Water flowing...)");
  } else {
    // Turn Pump OFF (Active-LOW: HIGH = OFF)
    digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? HIGH : LOW);
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("[PUMP] Deactivated (Pump stopped)");
  }
}

float calculateVolumeML(unsigned long pulses) {
  if (PULSES_PER_LITRE <= 0) return 0.0;
  return (float(pulses) * 1000.0) / PULSES_PER_LITRE;
}

// ===================================================================================
// Wi-Fi Management
// ===================================================================================

void connectToWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Connecting to: ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttemptTime = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttemptTime < 10000) {
    delay(500);
    Serial.print(".");
    digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN)); // Flash LED while connecting
  }

  if (WiFi.status() == WL_CONNECTED) {
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("\n[WiFi] Connected successfully!");
    Serial.print("[WiFi] ESP32 IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("\n[WiFi] Connection failed! Will retry in background...");
  }
}

// ===================================================================================
// Backend Communication (HTTP REST)
// ===================================================================================

// Poll backend for pending dispensing jobs
void checkPendingJob() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String url = String(BACKEND_API_URL) + "/dispense/pending";
  http.begin(url);
  http.setTimeout(2500);

  int httpCode = http.GET();
  if (httpCode == 200) {
    String payload = http.getString();
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, payload);

    if (!error && doc["success"] == true && doc["hasJob"] == true) {
      JsonObject job = doc["job"];
      currentDispensingId = job["dispensingId"].as<String>();
      currentUsn          = job["usn"].as<String>();
      float targetQty     = job["targetQuantity"].as<float>();

      Serial.println("\n=======================================================");
      Serial.printf("[JOB RECEIVED] ID: %s | USN: %s | Target: %.1f mL\n", 
                    currentDispensingId.c_str(), currentUsn.c_str(), targetQty);
      Serial.println("=======================================================");

      startDispensing(currentDispensingId, currentUsn, targetQty);
    }
  }
  http.end();
}

// Report final dispensing measurement to backend
void reportCompletion(String dispensingId, String usn, float actualQty, bool success) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP Warning] Cannot sync with backend - WiFi disconnected.");
    return;
  }

  HTTPClient http;
  String url = String(BACKEND_API_URL) + "/dispense/complete";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["dispensingId"]   = dispensingId;
  doc["usn"]            = usn;
  doc["actualQuantity"] = actualQty;
  doc["status"]         = success ? "Completed" : "Failed";

  String requestBody;
  serializeJson(doc, requestBody);

  Serial.println("[HTTP POST] Reporting final measurement to backend: " + requestBody);
  int httpCode = http.POST(requestBody);

  if (httpCode == 200 || httpCode == 201) {
    Serial.println("[HTTP Success] Backend synchronized successfully. DispensingRecord updated!");
  } else {
    Serial.printf("[HTTP Error] Backend sync failed with response code: %d\n", httpCode);
  }
  http.end();
}

// ===================================================================================
// Dispensing Execution Logic
// ===================================================================================

void startDispensing(String dispensingId, String usn, float targetQty) {
  if (currentState == STATE_DISPENSING) {
    Serial.println("[Warning] Dispensing already active! Request ignored.");
    return;
  }

  // Safety volume validation
  if (targetQty <= 0) {
    Serial.println("[Error] Invalid target quantity <= 0 mL. Aborting.");
    return;
  }
  if (targetQty > MAX_SAFE_VOLUME_ML) {
    Serial.printf("[Safety Notice] Clamping requested %.1f mL to maximum safety limit %.1f mL\n", 
                  targetQty, MAX_SAFE_VOLUME_ML);
    targetQty = MAX_SAFE_VOLUME_ML;
  }

  currentDispensingId = dispensingId;
  currentUsn          = usn;
  targetVolume_mL     = targetQty;
  actualVolume_mL     = 0.0;

  // Reset pulse counter atomically
  noInterrupts();
  pulseCount = 0;
  interrupts();

  dispenseStartTime = millis();
  currentState      = STATE_DISPENSING;

  // Turn Pump ON
  setPump(true);
  Serial.printf("[DISPENSING STARTED] Target: %.1f mL | Watchdog Timeout: %lu s\n", 
                targetVolume_mL, MAX_DISPENSE_TIME_MS / 1000);
}

void processDispensing() {
  unsigned long currentPulses;
  noInterrupts();
  currentPulses = pulseCount;
  interrupts();

  actualVolume_mL = calculateVolumeML(currentPulses);
  unsigned long elapsedMs = millis() - dispenseStartTime;

  // Stream live flow meter progress to Serial every 500 ms
  static unsigned long lastLog = 0;
  if (millis() - lastLog > 500) {
    lastLog = millis();
    Serial.printf("   💧 [FLOW METER] Pulses: %lu | Volume: %.1f mL / %.1f mL | Time: %.1fs\n",
                  currentPulses, actualVolume_mL, targetVolume_mL, elapsedMs / 1000.0);
  }

  // 1. Success condition: Target volume reached!
  if (actualVolume_mL >= targetVolume_mL) {
    Serial.println("\n🎯 [TARGET REACHED] Target volume dispensed successfully!");
    setPump(false);
    currentState = STATE_COMPLETE;
    return;
  }

  // 2. Safety condition: 15-second watchdog cutoff!
  if (elapsedMs >= MAX_DISPENSE_TIME_MS) {
    Serial.println("\n⚠️ [SAFETY CUTOFF] Maximum dispensing time exceeded! Emergency pump shutoff.");
    setPump(false);
    currentState = STATE_ERROR_TIMEOUT;
    return;
  }
}

// ===================================================================================
// Local Web Server Endpoints (for direct testing or local push commands)
// ===================================================================================

void handleDirectDispense() {
  if (localServer.hasArg("plain") == false) {
    localServer.send(400, "application/json", "{\"error\":\"Missing body\"}");
    return;
  }

  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, localServer.arg("plain"));
  if (err) {
    localServer.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }

  String id    = doc["dispensingId"] | ("job_" + String(millis()));
  String usn   = doc["usn"] | "DIRECT_USER";
  float target = doc["targetQuantity"] | 200.0;

  if (currentState == STATE_DISPENSING) {
    localServer.send(409, "application/json", "{\"error\":\"Dispenser currently busy\"}");
    return;
  }

  localServer.send(200, "application/json", "{\"status\":\"Accepted\",\"target\": " + String(target) + "}");
  startDispensing(id, usn, target);
}

void handleStatus() {
  StaticJsonDocument<256> doc;
  doc["state"]            = (currentState == STATE_DISPENSING) ? "Dispensing" : "Idle";
  doc["currentVolume_mL"] = actualVolume_mL;
  doc["targetVolume_mL"]  = targetVolume_mL;
  doc["pulses"]           = pulseCount;
  doc["calibration"]      = PULSES_PER_LITRE;

  String output;
  serializeJson(doc, output);
  localServer.send(200, "application/json", output);
}

void handleEmergencyStop() {
  setPump(false);
  currentState = STATE_IDLE;
  localServer.send(200, "application/json", "{\"status\":\"Pump halted immediately\"}");
  Serial.println("🛑 [EMERGENCY STOP] Commanded via HTTP.");
}

// ===================================================================================
// Setup & Main Loop
// ===================================================================================

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n=======================================================");
  Serial.println("   FOODSENSE - ESP32 AUTOMATIC WATER DISPENSER      ");
  Serial.println("=======================================================");

  // Initialize GPIO pins to safe defaults
  pinMode(PUMP_RELAY_PIN, OUTPUT);
  pinMode(STATUS_LED_PIN, OUTPUT);
  setPump(false); // Make sure pump is strictly OFF at boot!

  // Configure Flow Sensor GPIO with Pullup & Hardware Interrupt
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounterISR, RISING);
  Serial.printf("[INIT] Flow sensor attached on GPIO %d (RISING interrupt)\n", FLOW_SENSOR_PIN);
  Serial.printf("[INIT] Calibration factor: %.1f pulses/L\n", PULSES_PER_LITRE);

  // Connect to Wi-Fi
  connectToWiFi();

  // Setup Local Web Server routes
  localServer.on("/dispense", HTTP_POST, handleDirectDispense);
  localServer.on("/status", HTTP_GET, handleStatus);
  localServer.on("/stop", HTTP_POST, handleEmergencyStop);
  localServer.begin();
  Serial.println("[INIT] Local HTTP server active on port 80.");

  Serial.println("[SYSTEM READY] Waiting for student dispensing requests...\n");
}

void loop() {
  // Listen for local HTTP calls
  localServer.handleClient();

  // Finite State Machine
  switch (currentState) {
    case STATE_IDLE:
      // Poll backend every 1.5 seconds for newly queued jobs
      if (millis() - lastPollTime >= POLL_INTERVAL_MS) {
        lastPollTime = millis();
        checkPendingJob();
      }
      break;

    case STATE_DISPENSING:
      processDispensing();
      break;

    case STATE_COMPLETE: {
      delay(500); // Allow fluid inertia to settle
      unsigned long finalPulses;
      noInterrupts();
      finalPulses = pulseCount;
      interrupts();
      actualVolume_mL = calculateVolumeML(finalPulses);

      Serial.println("\n=======================================================");
      Serial.println("✅ [DISPENSING SUMMARY]");
      Serial.printf("   Target:   %.1f mL\n", targetVolume_mL);
      Serial.printf("   Actual:   %.1f mL (Measured via Flow Sensor)\n", actualVolume_mL);
      Serial.printf("   Pulses:   %lu\n", finalPulses);
      Serial.println("=======================================================");

      // Sync completed transaction with backend
      reportCompletion(currentDispensingId, currentUsn, actualVolume_mL, true);
      currentState = STATE_IDLE;
      break;
    }

    case STATE_ERROR_TIMEOUT: {
      setPump(false);
      unsigned long finalPulses;
      noInterrupts();
      finalPulses = pulseCount;
      interrupts();
      actualVolume_mL = calculateVolumeML(finalPulses);

      Serial.println("❌ [DISPENSING FAILED] Timeout reached before target volume.");
      reportCompletion(currentDispensingId, currentUsn, actualVolume_mL, false);
      currentState = STATE_IDLE;
      break;
    }

    default:
      currentState = STATE_IDLE;
      break;
  }

  // Auto-reconnect Wi-Fi if dropped while idle
  if (WiFi.status() != WL_CONNECTED && currentState == STATE_IDLE) {
    static unsigned long lastWifiRetry = 0;
    if (millis() - lastWifiRetry > 10000) {
      lastWifiRetry = millis();
      connectToWiFi();
    }
  }

  delay(20);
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
