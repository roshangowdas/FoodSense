# FoodSense — ESP32 Automatic Water Dispenser Module

This directory contains the firmware, wiring guides, calibration routines, and software simulators for the **ESP32-controlled Automatic Water Dispenser** prototype of the FoodSense project.

---

## 1. Hardware Pin Connection Table

| Device | Device Pin | ESP32 GPIO | Description / Electrical Notes |
| :--- | :--- | :--- | :--- |
| **Relay Module (Pump Driver)** | IN | **GPIO 26** | Safe digital output. Low at boot. Controls pump relay coil. |
| **Relay Module** | VCC | 5V / VIN | 5V Relay power supply |
| **Relay Module** | GND | GND | Common Ground |
| **YF-S201 Flow Sensor** | Red wire (VCC) | 5V / VIN | 5V power (Hall effect requires 4.5V–12V) |
| **YF-S201 Flow Sensor** | Black wire (GND)| GND | Common Ground |
| **YF-S201 Flow Sensor** | Yellow wire (Signal)| **GPIO 4** *(via divider)* | **Must pass through 5V to 3.3V voltage divider!** |
| **Status LED (Built-in)** | Onboard | **GPIO 2** | Flashes during connection, solid during pumping |

---

## 2. Electrical Wiring & Safety Rules

```
                      +-------------------+
                      |   ESP32 DevKit    |
                      +-------------------+
                        |               |
                  GPIO 26               GPIO 4 (Interrupt)
                        |               |
                        v               ^
             +--------------+      +-----------------------+
             | Relay Module |      | Voltage Divider       |
             +--------------+      | (5V -> 3.3V Logic)    |
                    |              +-----------------------+
                    |                          ^
                    v                          | Yellow wire (Signal)
            [ DC Water Pump ]        +-----------------------+
                    ^                | YF-S201 Flow Sensor   |
                    |                +-----------------------+
        +-----------------------+              ^
        | External 5V/12V Power |              | Red (5V), Black (GND)
        | Supply for Pump       |--------------+
        +-----------------------+
                    | (Common GND)
                    v
               ESP32 Ground
```

### Critical Rules:
1. **Flow Sensor Voltage Divider (Mandatory):**
   * The YF-S201 outputs 5V pulse peaks when powered by 5V.
   * Directly connecting 5V to an ESP32 GPIO pin can cause permanent damage.
   * **Circuit:** Connect sensor Yellow wire to a $1\,\text{k}\Omega$ resistor $\rightarrow$ connect other side to **GPIO 4** $\rightarrow$ connect a $2\,\text{k}\Omega$ (or $2.2\,\text{k}\Omega$) resistor from **GPIO 4** to **Common GND**. This steps the 5V pulse down to a safe $3.33\text{V}$.
2. **Dedicated Pump Power Supply:**
   * **Never power the DC water pump from the ESP32 3.3V or 5V pin.** Pumps draw high inrush current and produce inductive back-EMF spikes that reset or burn out microcontrollers.
   * Use a dedicated 5V or 12V DC power adapter (1A–2A) for the pump.
3. **Common Ground Connection:**
   * The negative terminal (`GND`) of the external pump power supply **must be connected to the ESP32 GND**.

---

## 3. Firmware Configuration (`foodsense_dispenser.ino`)

1. Open `iot/foodsense_dispenser.ino` in the Arduino IDE.
2. Install the **ArduinoJson** library (v6 or v7) from the Library Manager.
3. Update your local Wi-Fi credentials and backend IP:
   ```cpp
   const char* WIFI_SSID     = "Your_WiFi_Network";
   const char* WIFI_PASSWORD = "Your_WiFi_Password";
   const char* BACKEND_API_URL = "http://192.168.1.100:5000/api";
   ```
4. Verify board selection: **ESP32 Dev Module**.
5. Click **Upload** and open the Serial Monitor at **115200 baud**.

---

## 4. Flow Sensor Calibration Procedure

The default calibration factor in firmware is:
```cpp
float PULSES_PER_LITRE = 450.0; // YF-S201 nominal (~4.5 pulses per 10 mL)
```

Because tube diameter, water pressure, and pump head can introduce variance:
1. Prepare a standard graduated measuring cylinder (e.g., 250 mL or 500 mL).
2. Dispense a test portion by triggering a 200 mL request.
3. Note the pulses reported in the Serial Monitor (`finalPulses`) and the actual volume measured in your cylinder ($V_{\text{measured}}$ in mL).
4. Compute the calibrated factor:
   $$\text{PULSES\_PER\_LITRE}_{\text{calibrated}} = \frac{\text{finalPulses} \times 1000}{V_{\text{measured}}}$$
5. Update `PULSES_PER_LITRE` in `foodsense_dispenser.ino` and re-upload.

---

## 5. Software Simulator (`iot_simulator.py`)

You can test the entire pipeline end-to-end without physical hardware attached.

### Mode A: Automated Verification Suite
Runs through all 9 integration scenarios:
```bash
python iot_simulator.py
```

### Mode B: Real-Time Virtual ESP32 Daemon
Runs continuously in the background, listening for clicks from the React Student Portal:
```bash
python iot_simulator.py --daemon
```
When you log in to the Student Portal (`http://localhost:5173/student`), select **Water**, and click **"Serve via IoT Device"**, the simulator will activate the virtual pump, simulate flow pulses, stop at the target, and confirm the transaction in MongoDB in real time!
