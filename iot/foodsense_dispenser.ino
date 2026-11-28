/*
  ===================================================================================
  FoodSense - Automatic Water Dispenser (ESP32 Firmware)
  ===================================================================================
  
  System Description:
  Automated closed-loop drinking water dispenser integrated with the FoodSense platform.
  - Receives ML-predicted portion demand for a validated student USN.
  - Drives DC water pump via relay/MOSFET driver.
  - Measures real-time water volume via YF-S201 Hall-effect flow sensor interrupts.
  - Automatically shuts off pump once the target millilitres (mL) are reached.
  - Safety cutoff watchdog prevents pump overrun or dry-run damage.
  - Reports actual dispensed volume to backend database (DispensingRecord & MealHistory).

  Hardware Connections (ESP32 DevKit V1):
  -----------------------------------------------------------------------------------
  Pin Name           ESP32 GPIO   Connected Device              Description
  -----------------------------------------------------------------------------------
  PUMP_RELAY_PIN     GPIO 26      Relay Module IN (or MOSFET Gate) Controls 5V/12V DC Pump
  FLOW_SENSOR_PIN    GPIO 4       YF-S201 Signal (Yellow Wire)  Pulse Interrupt Input (3.3V)
  STATUS_LED_PIN     GPIO 2       Onboard Blue LED              Status / Activity Indicator
  GND                GND          Common Ground                 Connected to Power Supply GND
  -----------------------------------------------------------------------------------

  ELECTRICAL SAFETY WARNING:
  1. The YF-S201 flow sensor requires 5V VCC. Its yellow signal wire outputs 5V pulses!
     DO NOT connect 5V signal directly to ESP32 (3.3V max). Use a simple voltage divider:
     Flow Yellow Wire -> [ 1k Ohm ] -> Junction (GPIO 4) -> [ 2k Ohm ] -> GND.
  2. NEVER power the water pump directly from ESP32 pins. Use a separate 5V/12V power supply.
  3. Ensure a COMMON GROUND between the external pump power supply and ESP32 GND.
  ===================================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <ArduinoJson.h>

// ===================================================================================
// Configuration Parameters
// ===================================================================================

// Wi-Fi Credentials
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend API Base URL (Change to your backend host IP, e.g., http://192.168.1.100:5000/api)
const char* BACKEND_API_URL = "http://192.168.1.100:5000/api";

// Hardware Pin Assignments
#define PUMP_RELAY_PIN     26   // Safe GPIO for Relay control
#define FLOW_SENSOR_PIN    4    // Interrupt-capable GPIO for YF-S201 flow sensor
#define STATUS_LED_PIN     2    // Onboard status LED

// Relay Trigger Logic (Set true if using Active-LOW relay module, false for Active-HIGH)
const bool RELAY_ACTIVE_LOW = true;

// Flow Sensor Calibration Factor (Pulses Per Litre)
// Standard YF-S201 nominal is ~450 pulses/L (~4.5 pulses per 10 mL).
// Adjust this value after performing physical measurement calibration:
float PULSES_PER_LITRE = 450.0;

// Safety Limits
const float MAX_SAFE_VOLUME_ML    = 500.0;   // Maximum allowed volume in a single session
const unsigned long MAX_DISPENSE_TIME_MS = 15000; // Watchdog: 15s max pump run time

// Polling interval when idle (milliseconds)
const unsigned long POLL_INTERVAL_MS = 1500;

// ===================================================================================
// Global Variables & State Machine
// ===================================================================================

enum DispenserState {
  STATE_IDLE,
  STATE_DISPENSING,
  STATE_STOPPING,
  STATE_COMPLETE,
  STATE_ERROR_TIMEOUT
};

DispenserState currentState = STATE_IDLE;

// Interrupt flow sensor pulse counter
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
// Interrupt Service Routine (ISR)
// ===================================================================================
void IRAM_ATTR pulseCounterISR() {
  pulseCount++;
}

// ===================================================================================
// Hardware Control Helpers
// ===================================================================================

void setPump(bool state) {
  if (state) {
    // Turn Pump ON
    digitalWrite(PUMP_RELAY_PIN, RELAY_ACTIVE_LOW ? LOW : HIGH);
    digitalWrite(STATUS_LED_PIN, HIGH);
    Serial.println("[PUMP] Activated (Water flowing)");
  } else {
    // Turn Pump OFF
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
    digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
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
// Dispensing Workflow & State Machine
// ===================================================================================

void startDispensing(String dispensingId, String usn, float targetQty) {
  if (currentState == STATE_DISPENSING) {
    Serial.println("[Warning] Dispensing already active! Request ignored.");
    return;
  }

  // Safety checks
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

  // Reset pulse counter inside atomic critical section
  noInterrupts();
  pulseCount = 0;
  interrupts();

  dispenseStartTime = millis();
  currentState      = STATE_DISPENSING;

  // Activate pump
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

  // Debug progress every 500 ms
  static unsigned long lastLog = 0;
  if (millis() - lastLog > 500) {
    lastLog = millis();
    Serial.printf("   💧 [FLOW METER] Pulses: %lu | Volume: %.1f mL / %.1f mL | Time: %.1fs\n",
                  currentPulses, actualVolume_mL, targetVolume_mL, elapsedMs / 1000.0);
  }

  // 1. Condition: Target volume reached!
  if (actualVolume_mL >= targetVolume_mL) {
    Serial.println("\n🎯 [TARGET REACHED] Target volume dispensed successfully!");
    setPump(false);
    currentState = STATE_COMPLETE;
    return;
  }

  // 2. Condition: Safety timeout triggered!
  if (elapsedMs >= MAX_DISPENSE_TIME_MS) {
    Serial.println("\n⚠️ [SAFETY CUTOFF] Maximum dispensing time exceeded! Emergency pump shutoff.");
    setPump(false);
    currentState = STATE_ERROR_TIMEOUT;
    return;
  }
}

// ===================================================================================
// Local Web Server Endpoints (for Direct Push from Backend/LAN)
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

  String id  = doc["dispensingId"] | ("job_" + String(millis()));
  String usn = doc["usn"] | "DIRECT_USER";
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

  // Initialize GPIO pins immediately to SAFE default states
  pinMode(PUMP_RELAY_PIN, OUTPUT);
  pinMode(STATUS_LED_PIN, OUTPUT);
  setPump(false); // Ensure pump is OFF immediately at boot

  // Configure Flow Sensor GPIO with Pullup & Hardware Interrupt
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), pulseCounterISR, RISING);
  Serial.printf("[INIT] Flow sensor attached on GPIO %d (RISING interrupt)\n", FLOW_SENSOR_PIN);
  Serial.printf("[INIT] Calibration factor: %.1f pulses/L\n", PULSES_PER_LITRE);

  // Connect to Wi-Fi
  connectToWiFi();

  // Setup Local REST Server endpoints
  localServer.on("/dispense", HTTP_POST, handleDirectDispense);
  localServer.on("/status", HTTP_GET, handleStatus);
  localServer.on("/stop", HTTP_POST, handleEmergencyStop);
  localServer.begin();
  Serial.println("[INIT] Local HTTP server active on port 80.");

  Serial.println("[SYSTEM READY] Waiting for student dispensing requests...\n");
}

void loop() {
  // Handle incoming HTTP requests
  localServer.handleClient();

  // State Machine Execution
  switch (currentState) {
    case STATE_IDLE:
      // Poll backend periodically for new jobs
      if (millis() - lastPollTime >= POLL_INTERVAL_MS) {
        lastPollTime = millis();
        checkPendingJob();
      }
      break;

    case STATE_DISPENSING:
      processDispensing();
      break;

    case STATE_COMPLETE: {
      // Allow fluid inertia to settle for 500 ms
      delay(500);
      unsigned long finalPulses;
      noInterrupts();
      finalPulses = pulseCount;
      interrupts();
      actualVolume_mL = calculateVolumeML(finalPulses);

      Serial.println("\n=======================================================");
      Serial.printf("✅ [DISPENSING SUMMARY]\n");
      Serial.printf("   Target:   %.1f mL\n", targetVolume_mL);
      Serial.printf("   Actual:   %.1f mL (Measured via Flow Sensor)\n", actualVolume_mL);
      Serial.printf("   Pulses:   %lu\n", finalPulses);
      Serial.println("=======================================================");

      // Report final result to backend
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
