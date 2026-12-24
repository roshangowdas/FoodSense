# FoodSense — Complete Execution & IoT Setup Guide

Welcome to the step-by-step, beginner-friendly guide to running the **FoodSense** project from scratch—covering the software stack, MongoDB connection, ESP32 hardware wiring, firmware upload, and end-to-end testing.

---

## How Everything Connects

```mermaid
flowchart LR
    A["Student Web UI<br/>localhost:5173"] -->|"1. Request Water (mL)"| B["Node.js Backend<br/>localhost:5000/api"]
    B <-->|"2. Predictions"| C["Python ML Service<br/>127.0.0.1:8000"]
    B <-->|"3. Save Pending / Completed"| D[("MongoDB Atlas")]
    E["ESP32 Dispenser"] -->|"4. Poll /dispense/pending"| B
    E -->|"5. Relay ON (GPIO 26)"| F["12V DC Pump"]
    G["YF-S201 Flow Sensor"] -->|"6. Pulses via 1k + 1.8k Divider (GPIO 4)"| E
    E -->|"7. Report actualQuantity"| B
```

---

## Phase 1: Start the Software Stack (PC)

> [!NOTE]
> All Node.js (`backend`, `frontend`) and Python (`ml/venv`) dependencies are pre-configured, and `backend/.env` is already set up with your MongoDB Atlas connection string.

### Step 1.1 — Launch All 3 Services in One Command
Open **PowerShell** or **Command Prompt** and run:

```powershell
cd d:\FoodSence\FoodSence\FoodSense
.\start_all.bat
```

Three terminal windows will open automatically:

| Service | URL | What to Verify in Terminal |
| :--- | :--- | :--- |
| **Python ML Service** | `http://127.0.0.1:8000/docs` | `Uvicorn running on http://127.0.0.1:8000` |
| **Node.js Backend API** | `http://localhost:5000/api` | `MongoDB Connected: ...` |
| **React Vite Frontend** | `http://localhost:5173` | `Local: http://localhost:5173/` |

### Step 1.2 — Find Your PC's Local IPv4 Address
Your ESP32 needs your computer's local Wi-Fi IP address to reach the backend:

```powershell
ipconfig
```

Find **IPv4 Address** under your active Wi-Fi adapter (for example: `192.168.1.50`). Write it down—you will use it in Phase 3.

---

## Phase 2: Wire the Hardware Safely

> [!CAUTION]
> **DO NOT plug in the 12V DC power adapter yet.** Complete Phase 2, Phase 3, and the dry tests in Phase 4 first.

### Hardware Checklist
- [ ] ESP32 DevKit V1 (30-pin)
- [ ] 5V Relay Module
- [ ] YF-S201 Water Flow Sensor
- [ ] **1x 1kΩ resistor** and **1x 1.8kΩ resistor**
- [ ] 12V DC Water Pump + 12V DC Adapter
- [ ] Breadboard & Jumper Wires

### Wiring Table

| Component | Pin / Wire | Connect To | Why / Safety Note |
| :--- | :--- | :--- | :--- |
| **YF-S201 Sensor** | Red (`VCC`) | ESP32 `VIN` (5V) | Sensor needs 5V power |
| **YF-S201 Sensor** | Black (`GND`) | Breadboard `GND` rail | Common ground |
| **YF-S201 Sensor** | Yellow (`Signal`) | **1kΩ resistor** $\rightarrow$ **Row A** | Series resistor (drops 5V pulse safely) |
| **Voltage Divider** | **Row A** | ESP32 `GPIO 4` | Receives $\le 3.21\text{V}$ (safe for 3.3V GPIO) |
| **Voltage Divider** | **Row A** | **1.8kΩ resistor** $\rightarrow$ Breadboard `GND` rail | Pulls divider to ground |
| **5V Relay** | `VCC` | ESP32 `VIN` (5V) | Powers relay coil |
| **5V Relay** | `GND` | Breadboard `GND` rail | Common ground |
| **5V Relay** | `IN` | ESP32 `GPIO 26` | Controls pump ON/OFF |
| **ESP32** | `GND` | Breadboard `GND` rail | Ties all grounds together |
| **12V Power** | Adapter `(+)` | Relay `COM` | Switched 12V supply |
| **12V Pump** | Pump `(+)` | Relay `NO` (Normally Open) | Pump is OFF by default |
| **12V Pump** | Pump `(-)` | Adapter `(-)` | Completes 12V pump circuit |

#### Voltage Divider Quick Math
$$V_{\text{GPIO4}} = 5\text{ V} \times \frac{1.8\text{ k}\Omega}{1.0\text{ k}\Omega + 1.8\text{ k}\Omega} = 3.21\text{ V} \le 3.3\text{ V}$$

---

## Phase 3: Upload Firmware to ESP32

### Step 3.1 — One-Time Arduino IDE Setup
1. Open **Arduino IDE 2.x**.
2. Go to **File $\rightarrow$ Preferences** and add this URL to **Additional Boards Manager URLs**:
   ```text
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Go to **Tools $\rightarrow$ Board $\rightarrow$ Boards Manager**, search `esp32` (by **Espressif Systems**), and install it.
4. Go to **Tools $\rightarrow$ Manage Libraries**, search `ArduinoJson` (by **Benoît Blanchon**), and install it.

### Step 3.2 — Configure & Flash
1. Open [`iot/foodsense_dispenser.ino`](./iot/foodsense_dispenser.ino) in Arduino IDE.
2. Update these 3 lines with your details:
   ```cpp
   const char* WIFI_SSID       = "YOUR_2.4GHZ_WIFI_NAME";
   const char* WIFI_PASSWORD   = "YOUR_WIFI_PASSWORD";
   const char* BACKEND_API_URL = "http://YOUR_PC_IPV4:5000/api";
   ```
3. Connect the ESP32 to your PC via **USB** (12V adapter still unplugged).
4. Select **Tools $\rightarrow$ Board $\rightarrow$ ESP32 Arduino $\rightarrow$ DOIT ESP32 DEVKIT V1**.
5. Select your COM port under **Tools $\rightarrow$ Port**.
6. Click **Upload** (`→`). *(If it hangs at `Connecting........`, hold the ESP32 **BOOT** button for 2 seconds.)*
7. Open **Tools $\rightarrow$ Serial Monitor** and set baud rate to **115200**.

---

## Phase 4: Dry Safety Verification (Before 12V Power)

- [ ] **Boot check:** In Serial Monitor, confirm `[PUMP] OFF (Relay de-energized)` appears and the relay module's trigger LED is **OFF**. *(If the relay turns ON at boot instead, set `RELAY_ACTIVE_LOW = false` in the `.ino` and re-upload.)*
- [ ] **Wi-Fi check:** Confirm Serial Monitor prints `[WiFi] Connected!` and note your **ESP32 IP Address**.
- [ ] **Voltage check (with multimeter):** Gently blow air through the YF-S201 (in the arrow direction) and verify **GPIO 4** stays **$\le 3.3\text{V}$**.
- [ ] **Endpoint dry test:** Run in PowerShell (replace `<ESP32_IP>`):
  ```powershell
  curl.exe http://<ESP32_IP>/status
  curl.exe -X POST http://<ESP32_IP>/dispense -H "Content-Type: application/json" -d "{\"targetQuantity\":100,\"usn\":\"1NC23CS001\"}"
  curl.exe -X POST http://<ESP32_IP>/stop
  ```
  Verify `/dispense` clicks the relay **ON**, `/status` shows `"state":"Dispensing"`, and `/stop` immediately clicks it **OFF**.

---

## Phase 5: End-to-End Wet Test

1. Put the pump intake tube in your water container and the outlet tube into a **measuring cup** (keep all electronics dry).
2. **Plug in the 12V DC adapter.**
3. Open the Student Portal in your browser: `http://localhost:5173/student`.
4. Enter a sample USN (e.g., `1NC23CS001`), pick a meal session, find **Drinking Water**, and submit a dispense request.
5. Watch the full loop execute:
   - ESP32 picks up the job within ~1.5 seconds and turns the pump ON.
   - Serial Monitor logs live flow pulses and volume (`[FLOW] Pulses: ... | Volume: ... mL`).
   - Pump stops automatically at the requested quantity.
   - ESP32 sends `POST /api/dispense/complete`, saving `actualQuantity` and `status` in MongoDB and updating the dashboard.

### Optional: Calibrate Flow Accuracy
If the cup measures `180 mL` when the ESP32 reports `200 mL`, update `PULSES_PER_LITRE` in `iot/foodsense_dispenser.ino` and re-upload:
$$\text{New Calibration} = \text{Old Calibration} \times \frac{\text{ESP32 Reported mL}}{\text{Measured Cup mL}}$$

---

## Phase 6: Testing Without Physical Hardware (Optional)

If you want to test the MERN + MongoDB pipeline without the ESP32 connected, run the virtual twin simulator:

```powershell
cd d:\FoodSence\FoodSence\FoodSense\iot
python iot_simulator.py --daemon
```

---

## Quick Troubleshooting

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `start_all.ps1` blocked in PowerShell | Execution policy restriction | Run `.\start_all.bat` instead |
| ESP32 won't connect to Wi-Fi | 5 GHz Wi-Fi network | Use a **2.4 GHz** Wi-Fi network |
| Relay works backwards (ON at idle) | Active-HIGH relay module | Set `RELAY_ACTIVE_LOW = false` |
| Pump stops after 4 seconds | Tank empty, reversed sensor, or loose wire | Check water level, sensor arrow direction, and GPIO 4 wiring |
| Backend shows `Standalone Dataset mode` | MongoDB Atlas unreachable / IP not whitelisted | Check internet & MongoDB Atlas Network Access IP whitelist |
