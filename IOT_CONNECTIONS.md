# ⚡ FoodSense — 3D Interactive IoT Hardware & Connection Guide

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
  <a href="./iot%20connection.md"><img src="https://img.shields.io/badge/⚡_IoT_Hardware-3D_Wiring-E11D48?style=for-the-badge&logo=arduino&logoColor=white" alt="IoT Connection" /></a>
</p>

<p align="center">
  <strong>Complete Hardware Wiring, 3D Circuit Topology & Physical Principles for the Automatic Water Dispenser</strong>
</p>

---

## 🧭 Interactive Hardware Guide Menu

<details open>
<summary><b>Click to Expand / Collapse Navigation Menu</b></summary>

* [📦 1. The 10 Physical Components](#-1-the-10-physical-components)
* [🌐 2. 3D Isometric Breadboard & Circuit Topology](#-2-3d-isometric-breadboard--circuit-topology)
* [🔌 3. Step-by-Step Wire-by-Wire Connection Matrix](#-3-step-by-step-wire-by-wire-connection-matrix)
* [🔬 4. How Each Component Works (Physics & Electronics)](#-4-how-each-component-works-physics--electronics)
  * [4.1 ESP32 DevKit V1](#41-esp32-devkit-v1)
  * [4.2 1-Channel 5V Relay Module](#42-1-channel-5v-relay-module)
  * [4.3 YF-S201 Water Flow Sensor](#43-yf-s201-water-flow-sensor)
  * [4.4 1 kΩ and 2 kΩ Voltage Divider](#44-1-kω-and-2-kω-voltage-divider)
  * [4.5 DC Water Pump & External Battery](#45-dc-water-pump--external-battery)
* [🔄 5. Closed-Loop Dispensing Logic & State Machine](#-5-closed-loop-dispensing-logic--state-machine)
* [🚿 6. Fluid Plumbing & Tube Assembly](#-6-fluid-plumbing--tube-assembly)
* [🛠️ 7. First-Time Power-Up Checklist](#-7-first-time-power-up-checklist)
* [📊 8. Calibration Procedure (Pulses to Millilitres)](#-8-calibration-procedure-pulses-to-millilitres)

</details>

---

## 📦 1. The 10 Physical Components

| # | Item Name | Quantity | Primary Purpose |
| :-: | :--- | :-: | :--- |
| **1** | **ESP32 DevKit V1** | 1 | Microcontroller with Wi-Fi, hardware interrupts, and 3.3V logic. |
| **2** | **USB Cable** | 1 | Flashes code via Arduino IDE, powers the ESP32, and provides Serial telemetry. |
| **3** | **DC Water Pump** | 1 | Submersible impeller pump that moves liquid through the tubing. |
| **4** | **1-Channel 5V Relay Module** | 1 | Electrically isolated switch connecting the battery to the pump. |
| **5** | **YF-S201 Water Flow Sensor** | 1 | Hall-effect turbine generating pulses proportional to water volume. |
| **6** | **Battery / DC Power Supply** | 1 | Dedicated external power for the pump (prevents ESP32 resets). |
| **7** | **1 kΩ and 2 kΩ Resistors** | 2 | Voltage divider stepping 5V flow sensor pulses down to safe 3.3V for GPIO 4. |
| **8** | **Breadboard & Jumper Wires** | 1 set | Solderless platform for clean, secure circuit wiring. |
| **9** | **Water Tubing** | ~1 m | Flexible tubing connecting Container $\rightarrow$ Pump $\rightarrow$ Sensor $\rightarrow$ Cup. |
| **10**| **Water Container** | 1 | Reservoir holding water for dispensing. |

---

## 🌐 2. 3D Isometric Breadboard & Circuit Topology

Below is the 3D isometric representation of how your components sit on the bench and connect together:

```
                          +-----------------------------------+
                          |     EXTERNAL BATTERY / DC POWER   |
                          |      [ + POSITIVE ]  [ - GROUND ] |
                          +-----------+----------------+------+
                                      |                |
                +---------------------+                |
                |                                      |
                v                                      v
      +===================+                   +==================+
     /  RELAY MODULE     /|                   | ESP32 DEV BOARD  |
    +-------------------+ |                   |  GND  VIN  GPIO  |
    | COM  |  NO  |  NC | |                   +---+----+----+----+
    +--+------+---+-----+ |                       |    |    |
       |      |     |   |/                        |    |    |
       |      |     +---[ VCC  GND  IN ]          |    |    |
       |      |            ^    ^    ^            |    |    |
       |      |            |    |    +------------+    |    +-- GPIO 26 (Relay Trigger)
       |      |            |    +----------------------+------- GND Rail
       |      |            +----------------------------------- VIN Rail (5V)
       |      |
       |      +--------(+) Red Wire--------+
       |                                   |
       |                                   v
       |                          +===================+
       |                          |   DC WATER PUMP   |
       |                          |  [Submerged]      |
       |                          +--------+----------+
       |                                   |
       +---(-) Black Wire (via Battery)----+
                                           |
                                           v
                             +===========================+
                             |   COMMON GROUND RAIL      |
                             | (Battery GND = ESP32 GND) |
                             +===========================+
                                           ^
                                           |
      +====================================+===================================+
     /   BREADBOARD VOLTAGE DIVIDER JUNCTION                                  /|
    +------------------------------------------------------------------------+ |
    |                                                                        | |
    |  YF-S201 Flow Sensor (Yellow Signal Wire: 5V Pulses)                   | |
    |           |                                                            | |
    |           v                                                            | |
    |     [ 1 kΩ Resistor ] (Brown-Black-Red)                                | |
    |           |                                                            | |
    |           +------------------------------------> ESP32 GPIO 4 (3.33V)  | |
    |           |                                                            | |
    |     [ 2 kΩ Resistor ] (Red-Black-Red)                                  | |
    |           |                                                            | |
    |           v                                                            | |
    |     [ Breadboard Common GND Rail ]                                     | |
    |                                                                        |/
    +------------------------------------------------------------------------+
```

---

## 🔌 3. Step-by-Step Wire-by-Wire Connection Matrix

Follow this table step by step. Cross off each jumper wire as you insert it:

### Step A: Power & Ground Rails
| Wire # | From | To | Wire Color (Recommended) | Notes |
| :-: | :--- | :--- | :-: | :--- |
| **W1** | ESP32 `GND` | Breadboard Negative Rail (`-`) | **Black** | Main logic ground. |
| **W2** | ESP32 `VIN` (5V from USB) | Breadboard Positive Rail (`+`) | **Red** | 5V rail for sensor and relay coil. |
| **W3** | Battery Negative (`-`) | Breadboard Negative Rail (`-`) | **Black** | **CRITICAL COMMON GROUND!** |

### Step B: Relay Module Wiring
| Wire # | From | To | Wire Color | Notes |
| :-: | :--- | :--- | :-: | :--- |
| **W4** | Relay `VCC` | Breadboard Positive Rail (`+`) | **Red** | Powers the relay optical switch. |
| **W5** | Relay `GND` | Breadboard Negative Rail (`-`) | **Black** | Ground return for relay. |
| **W6** | Relay `IN` | ESP32 **GPIO 26** | **Blue** | Digital signal triggering the pump. |

### Step C: Water Pump & Battery Power Wiring
| Wire # | From | To | Wire Color | Notes |
| :-: | :--- | :--- | :-: | :--- |
| **W7** | Battery Positive (`+`) | Relay **`COM`** (Common) | **Red** | High current live line. |
| **W8** | Relay **`NO`** (Normally Open) | Pump Positive Wire (`+`) | **Red** | Circuit completes only when relay clicks. |
| **W9** | Pump Negative Wire (`-`) | Battery Negative (`-`) | **Black** | Ground return to battery. |

### Step D: YF-S201 Flow Sensor & Voltage Divider
| Wire # | From | To | Wire Color | Notes |
| :-: | :--- | :--- | :-: | :--- |
| **W10**| Sensor Red Wire (`VCC`) | Breadboard Positive Rail (`+`) | **Red** | 5V Hall sensor supply. |
| **W11**| Sensor Black Wire (`GND`) | Breadboard Negative Rail (`-`) | **Black** | Ground return. |
| **W12**| Sensor Yellow Wire (`Signal`) | Breadboard Row 10 | **Yellow** | 5V raw pulse output. |
| **R1** | **$1\,\text{k}\Omega$ Resistor** | Across Row 10 and Row 15 | *Resistor* | First leg of divider. |
| **W13**| Breadboard Row 15 | ESP32 **GPIO 4** | **Green** | **Safe 3.33V signal to ESP32!** |
| **R2** | **$2\,\text{k}\Omega$ Resistor** | Across Row 15 and GND Rail | *Resistor* | Pull-down leg of divider. |

---

## 🔬 4. How Each Component Works (Physics & Electronics)

```
   [ Laptop Backend ] ──(Wi-Fi JSON)──> [ ESP32 Microcontroller ]
                                                │
                                    (GPIO 26: HIGH / LOW)
                                                │
                                                ▼
                                    [ 1-Channel 5V Relay ]
                                                │
                                    (Physical 12V/5V Switch)
                                                │
                                                ▼
     [ Water Container ] ──> [ DC Water Pump ] ──> [ YF-S201 Sensor ] ──> [ Cup / Glass ]
                                                          │
                                                (Hall Magnet Pulses)
                                                          │
                                                          ▼
                                              [ Voltage Divider (3.3V) ]
                                                          │
                                                (GPIO 4 Interrupt ISR)
                                                          │
                                                          ▼
                                                [ ESP32 Counter ]
```

### 4.1 ESP32 DevKit V1
* **Role:** The cyber-physical controller.
* **How it works:**
  1. Bootstraps its Wi-Fi antenna and connects to your local network.
  2. Runs a background loop querying `GET /api/dispense/pending` from your Node.js backend.
  3. When an active dispensing transaction is assigned, it pulls GPIO 26 to `HIGH` (or `LOW` depending on active-low relay) to energize the pump.
  4. Listens for rising edges on GPIO 4 using a dedicated **Interrupt Service Routine (ISR)** without blocking the main CPU loop.
  5. As soon as the pulse counter reaches the ML target millilitres, it immediately de-energizes GPIO 26, halting water flow in less than 2 milliseconds.

---

### 4.2 1-Channel 5V Relay Module
* **Role:** High-current physical circuit breaker.
* **How it works:**
  * The ESP32 outputs low current (12 mA at 3.3V), whereas a DC water pump requires high current (500 mA to 1500 mA at 5V–12V).
  * The relay uses an **Optocoupler** (an internal infrared LED and phototransistor) to achieve 100% optical isolation between the sensitive ESP32 logic and the pump power.
  * When GPIO 26 signals the relay:
    1. Current flows through an internal magnetic coil.
    2. The resulting electromagnetic field pulls a spring-loaded mechanical switch from `NC` (Normally Closed) to `NO` (Normally Open).
    3. You hear a physical **"click"** sound as the circuit between the Battery and the Pump closes.

---

### 4.3 YF-S201 Water Flow Sensor
* **Role:** Volumetric liquid flow meter.
* **How it works:**
  * Inside the black sensor housing sits a lightweight **plastic turbine rotor** with an embedded neodymium magnet, and an integrated semiconductor **Hall-effect sensor**.
  * When water enters the inlet and pushes the turbine blades, the rotor spins.
  * Every time the internal magnet sweeps past the Hall IC:
    * The magnetic field generates a brief voltage pulse across the semiconductor (Lorentz force).
    * For every 1 revolution of the rotor, the sensor emits a discrete square wave pulse on the yellow signal wire.
  * **Calibration Factor:** At normal water pressures, the YF-S201 produces approximately **4.5 pulses per 10 mL of water** (450 pulses per litre).

---

### 4.4 1 kΩ and 2 kΩ Voltage Divider
* **Role:** Electrical level shifter and safety shield for ESP32.
* **Why it is necessary:**
  * The YF-S201 Hall IC requires 5V to run reliably. Consequently, its pulse high state is **5 Volts**.
  * ESP32 GPIO pins are rated for a maximum of **3.6 Volts**. Connecting 5V directly to GPIO 4 will eventually destroy the pin.
* **The Math:**
  Using Ohm's Law in a series voltage divider:

  $$V_{\text{out}} = V_{\text{in}} \times \left( \frac{R_2}{R_1 + R_2} \right)$$

  $$V_{\text{out}} = 5.0\,\text{V} \times \left( \frac{2000\,\Omega}{1000\,\Omega + 2000\,\Omega} \right) = 5.0 \times \frac{2}{3} = \mathbf{3.33\,\text{V}}$$

  $3.33\,\text{V}$ is the perfect logic `HIGH` level for the ESP32—clean, readable, and completely safe!

---

### 4.5 DC Water Pump & External Battery
* **Role:** Fluid displacement actuator.
* **How it works:**
  * A miniature DC motor spins a centrifugal impeller inside the pump shroud.
  * As the impeller spins, centrifugal force accelerates the water outwards, creating a low-pressure vacuum zone at the center of the inlet (suction) and high pressure at the outlet nozzle.
* **The Importance of Common Ground:**
  * Current must always return to its source. The pump current loops from Battery $(+) \rightarrow$ Relay $\rightarrow$ Pump $\rightarrow$ Battery $(-)$.
  * However, for the relay control pin (GPIO 26) to work relative to the ESP32, the battery ground and the ESP32 ground must share a single zero-volt reference point. That is why **Battery GND and ESP32 GND are joined on the breadboard**.

---

## 🔄 5. Closed-Loop Dispensing Logic & State Machine

```mermaid
stateDiagram-v2
    [*] --> STATE_IDLE: Boot & Wi-Fi Connected
    
    STATE_IDLE --> STATE_DISPENSING: Backend assigns job (Target: X mL)
    
    state STATE_DISPENSING {
        [*] --> ActivateRelay: GPIO 26 -> HIGH
        ActivateRelay --> FlowPulseISR: Water flows through YF-S201
        FlowPulseISR --> CheckTarget: pulses converted to mL
        CheckTarget --> FlowPulseISR: Volume < Target
    }

    STATE_DISPENSING --> STATE_COMPLETE: Volume >= Target Volume
    STATE_DISPENSING --> STATE_ERROR_TIMEOUT: Elapsed Time >= 15 seconds

    STATE_COMPLETE --> DeactivateRelay: GPIO 26 -> LOW
    STATE_ERROR_TIMEOUT --> DeactivateRelay: GPIO 26 -> LOW (Safety Cutoff)

    DeactivateRelay --> SyncBackend: POST /api/dispense/complete
    SyncBackend --> STATE_IDLE: Ready for next student
```

---

## 🚿 6. Fluid Plumbing & Tube Assembly

Follow these steps to prevent airlocks and water leaks:

```
[ Water Container ]
        │
        │ (Submerged Inlet)
        ▼
   [ DC Pump ]
        │
        │ (Tubing: ~20 cm)
        ▼
   [ YF-S201 Flow Sensor ] ──> (Arrow must point in direction of flow!)
        │
        │ (Tubing: ~40 cm)
        ▼
  [ Dispensing Outlet Nozzle ]
        │
        ▼
   [ Drinking Cup ]
```

1. **Observe the Directional Arrow:** The YF-S201 body has an embossed arrow on the plastic. **The arrow must point toward the cup**, not toward the pump!
2. **Keep the Sensor Horizontal:** Mount the sensor flat. If mounted vertically, air bubbles can get trapped in the rotor chamber and cause erratic pulse counts.
3. **Firm Tubing Fit:** Push the flexible PVC tubing firmly onto the barbed plastic threads of the sensor. If loose, secure with small zip-ties or hose clamps.

---

## 🛠️ 7. First-Time Power-Up Checklist

Before turning on the battery power, perform this 60-second sanity check:

- [ ] **Check 1 (Grounds):** Is the Battery Negative wire connected to the ESP32 GND pin? *(Yes)*
- [ ] **Check 2 (Resistor Values):** Is the $1\,\text{k}\Omega$ between the Yellow wire and GPIO 4, and the $2\,\text{k}\Omega$ between GPIO 4 and GND? *(Yes)*
- [ ] **Check 3 (Pump Power):** Is the pump power wire passing through the Relay `COM` and `NO` terminals, and **not** plugged into the ESP32 board? *(Yes)*
- [ ] **Check 4 (Water Reservoir):** Is the pump submerged in clean water with no dry running? *(Yes)*
- [ ] **Check 5 (Wi-Fi Credentials):** Have you entered your Wi-Fi SSID, password, and laptop IP in [`iot/foodsense_dispenser.ino`](file:///d:/FoodSence/FoodSense/iot/foodsense_dispenser.ino)? *(Yes)*

---

## 📊 8. Calibration Procedure (Pulses to Millilitres)

The default calibration constant in the firmware is:
```cpp
float PULSES_PER_LITRE = 450.0;
```

Because tube diameter and pump pressure vary slightly in physical builds:
1. Place a graduated measuring cylinder (or kitchen scale) under the nozzle.
2. Log into the Student Portal (`http://localhost:5173/student`), select **Water**, and request a **200 mL** dispense.
3. Once the pump stops, open the **Serial Monitor (115200 baud)** and find the printed pulses:
   ```text
   🎯 [TARGET REACHED]
      Actual Pulses: 88
   ```
4. Read the water level in your measuring cup (e.g., $195\,\text{mL}$).
5. Calculate your exact calibrated factor:

   $$\text{PULSES\_PER\_LITRE}_{\text{calibrated}} = \frac{\text{Actual Pulses} \times 1000}{V_{\text{measured}}} = \frac{88 \times 1000}{195} = \mathbf{451.28}$$

6. Update line 49 of [`iot/foodsense_dispenser.ino`](file:///d:/FoodSence/FoodSense/iot/foodsense_dispenser.ino):
   ```cpp
   float PULSES_PER_LITRE = 451.3;
   ```
7. Click **Upload** ($\rightarrow$). Your physical dispenser is now accurate to within $\pm 1\,\text{mL}$!
