# ⚡ FoodSense — Easy Step-by-Step IoT Hardware Connection Guide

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

## 🎯 Welcome & Congratulations!
You have all **10 components** in front of you. This guide will walk you through connecting every wire, resistor, and tube step-by-step in the simplest, most intuitive way possible.

> [!IMPORTANT]
> **Safety First:** Keep both the **USB Cable** and **Battery unplugged** while placing wires and resistors on your breadboard. Only power on after finishing the 60-second checklist in Stage 5!

---

## 📦 Your 10 Components Checklist

| # | Component Name | How to Identify It | What It Does (In Simple Words) |
| :-: | :--- | :--- | :--- |
| **1** | **ESP32 DevKit V1** | Small black circuit board with micro-USB port & dual pin rows. | The "Brain" — connects to Wi-Fi and controls the pump. |
| **2** | **USB Cable** | Standard USB to Micro-USB cable. | Powers the ESP32 from your laptop and uploads code. |
| **3** | **DC Water Pump** | Small plastic cylinder with two wires (Red/Black) & nozzle. | Moves water from container through the tube. |
| **4** | **1-Channel 5V Relay** | Small blue rectangular box on a board with 3 screw terminals. | The "Light Switch" — safely turns the pump ON/OFF. |
| **5** | **YF-S201 Flow Sensor** | Black plastic pipe fitting with 3 wires (Red, Black, Yellow). | The "Water Meter" — spins and counts drops of water. |
| **6** | **Battery Pack / DC Power** | Battery clip, AA pack, 9V, or 12V DC power adapter. | Dedicated power for the pump (prevents ESP32 rebooting). |
| **7** | **1 kΩ & 2 kΩ Resistors** | Tiny cylindrical components with colored stripe bands. | The "Protective Shield" — drops 5V pulses to safe 3.3V. |
| **8** | **Breadboard & Jumpers** | White plastic board with grid holes + bundle of wires. | Solderless plug board to connect wires together easily. |
| **9** | **Water Tubing** | Flexible transparent silicone/PVC hose. | Carries water: Container $\rightarrow$ Pump $\rightarrow$ Sensor $\rightarrow$ Cup. |
| **10**| **Water Container** | Any cup, bowl, jug, or bottle with clean water. | Water reservoir for dispensing. |

---

## 🎨 Resistor Color Code Helper
You received two resistors. Look at the colored stripes painted on them:

* **$1\,\text{k}\Omega$ Resistor ($1000\,\Omega$):** **`Brown - Black - Red`** *(Gold/Silver at end)*
* **$2\,\text{k}\Omega$ Resistor ($2000\,\Omega$):** **`Red - Black - Red`** *(Gold/Silver at end)*

---

## 🗺️ Master Circuit Diagram (Bird's Eye View)

Here is the complete circuit diagram showing exactly how everything connects together on your desk:

```
                      +---------------------------------------+
                      |       EXTERNAL BATTERY / DC POWER     |
                      |     [ + Positive ]     [ - Negative ] |
                      +-----------+-------------------+-------+
                                  |                   |
            +---------------------+                   |
            |                                         |
            v (Red Wire)                              |
  +=====================+                             |
  |  1-CHANNEL RELAY    |                             |
  | [COM]   [NO]   [NC] |                             |
  +---+------+----------+                             |
      |      |                                        |
      |      +------(+) Red Wire of Pump-------+      |
      |                                        |      |
      |   [ VCC   GND   IN ]                   v      |
      |     ^      ^     ^            +=================+
      |     |      |     |            |  DC WATER PUMP  |
      |     |      |     +--------+   |  [In Container] |
      |     |      |              |   +--------+--------+
      |     |      |              |            |
      |     |      |              |            +--(-) Black Wire--+
      |     |      |              |                               |
      |     |      |              |                               v
+-----+-----+------+--------------+-------------------------------+--------+
|     |     |      |              |                               |        |
|     |   [5V]   [GND]         [GPIO 26]                          |        |
|     |    |       |              |                               |        |
|     |  +==================================+                     |        |
|     |  |         ESP32 DEVKIT V1          |                     |        |
|     |  |       (Powered via USB)          |                     |        |
|     |  +==================+===============+                     |        |
|     |                     |                                     |        |
|     |                  [GPIO 4]                                 |        |
|     |                     ^                                     |        |
|     |                     | (Safe 3.3V Signal)                  |        |
|     |                     |                                     |        |
|     |       +-------------+-------------+                       |        |
|     |       |                           |                       |        |
|     |   [ 1 kΩ Resistor ]           [ 2 kΩ Resistor ]           |        |
|     |   (Brown-Black-Red)           (Red-Black-Red)             |        |
|     |       ^                           |                       |        |
|     |       |                           v                       |        |
|     |   (Yellow Wire)             [ BREADBOARD ]                |        |
|     |   Raw 5V Pulse              [ GROUND (-) ] <--------------+--------+
|     |       |                                                   |
|     |   +---+-------------------------+                         |
|     |   |   YF-S201 FLOW SENSOR       |                         |
|     |   |  [Red]    [Black]  [Yellow] |                         |
|     |   +----+---------+--------+-----+                         |
|     |        |         |        |                               |
|     +--------+         +--------+-------------------------------+
|     (5V Power)         (Ground)
+--------------------------------------------------------------------------+
```

---

## 🪜 The 4 Easy Steps to Wire It

### Step 1: Set Up Breadboard Power & Ground Rails
The long blue and red strip lines on your breadboard are your power highways:

1. Connect a jumper wire from **ESP32 `GND`** $\longrightarrow$ **Breadboard Blue Rail (`-`)**.
2. Connect a jumper wire from **ESP32 `VIN` (5V)** $\longrightarrow$ **Breadboard Red Rail (`+`)**.
3. Connect the **Battery Negative (`-`) wire** $\longrightarrow$ **Breadboard Blue Rail (`-`)**.

> [!TIP]
> **Why do this?** This joins the battery ground and ESP32 ground together (**Common Ground**). Without this shared reference, the ESP32 cannot signal the relay properly!

---

### Step 2: Wire the 1-Channel 5V Relay Module
Look at the 3 header pins on the relay board labeled `VCC`, `GND`, and `IN`:

1. Connect **Relay `VCC`** $\longrightarrow$ **Breadboard Red Rail (`+`)**.
2. Connect **Relay `GND`** $\longrightarrow$ **Breadboard Blue Rail (`-`)**.
3. Connect **Relay `IN`** $\longrightarrow$ **ESP32 `GPIO 26`**.

> **What this does:** When ESP32 wants water, it sends a signal on **GPIO 26** to close the relay switch.

---

### Step 3: Wire the DC Water Pump & Battery Circuit
Look at the green screw terminal block on the relay. It has 3 screw holes: `COM` (Common), `NO` (Normally Open), and `NC` (Normally Closed):

```
       [ BATTERY (+) ]
              |
              v (Red)
         [ RELAY COM ]
              : (Switch clicks closed)
         [ RELAY NO  ]
              |
              v (Red)
       [ PUMP (+) RED WIRE ]
              |
       [ PUMP (-) BLACK WIRE ]
              |
              v (Black)
       [ BATTERY (-) GROUND ]
```

1. Insert the **Battery Positive (+) wire** into **Relay `COM`** and tighten the screw with a small screwdriver.
2. Insert the **DC Pump Red (+) wire** into **Relay `NO`** and tighten the screw.
3. Connect the **DC Pump Black (-) wire** directly to the **Battery Negative (-) wire** (or plug it into the Breadboard Blue Ground Rail).

> **Why Normally Open (`NO`)?** In this mode, the pump is completely OFF. Only when the ESP32 clicks the relay does the circuit complete and start pumping!

---

### Step 4: Wire the YF-S201 Flow Sensor with the 2 Resistors
The flow sensor has 3 wires: **Red** ($V_{CC}$), **Black** ($\text{GND}$), and **Yellow** ($\text{Signal}$).

```
[ Sensor Yellow Wire ] ──> Row 10
                             │
                     [ 1 kΩ Resistor ]
                             │
                             ├───> Row 15 ───> Jumper Wire to [ ESP32 GPIO 4 ]
                             │
                     [ 2 kΩ Resistor ]
                             │
                             v
                  [ Breadboard Blue GND Rail ]
```

1. Plug **Sensor Red Wire** $\longrightarrow$ **Breadboard Red Rail (`+`)** (5V).
2. Plug **Sensor Black Wire** $\longrightarrow$ **Breadboard Blue Rail (`-`)** (GND).
3. Plug **Sensor Yellow Wire** into **Breadboard Row 10**.
4. Take the **$1\,\text{k}\Omega$ Resistor** (Brown-Black-Red):
   * Insert one leg into **Row 10** (next to the Yellow wire).
   * Insert the other leg into **Row 15**.
5. Take the **$2\,\text{k}\Omega$ Resistor** (Red-Black-Red):
   * Insert one leg into **Row 15** (sharing the row with the $1\,\text{k}\Omega$ resistor).
   * Insert the other leg into the **Breadboard Blue Rail (`-`)**.
6. Run a jumper wire from **Row 15** $\longrightarrow$ **ESP32 `GPIO 4`**.

> [!NOTE]
> **Why do we need these 2 resistors?**
> The sensor gives out 5V pulses, but the ESP32 can only safely read up to 3.3V. The two resistors divide the voltage:
> $$5\text{V} \times \frac{2\,\text{k}\Omega}{1\,\text{k}\Omega + 2\,\text{k}\Omega} = 5\text{V} \times \frac{2}{3} = \mathbf{3.33\,\text{V}}$$
> This gives a crisp, clean 3.3V signal and protects your ESP32 chip forever!

---

## 🚿 Plumbing & Tubing Assembly

Follow this simple flow sequence:

```
[ Water Container ]
        │
        │ (Submerge Pump into clean water)
        ▼
   [ DC Pump ]
        │
        │ (Tube piece 1: ~15 cm)
        ▼
   [ YF-S201 Flow Sensor ] ───▶ (Look for embossed arrow: MUST point toward cup!)
        │
        │ (Tube piece 2: ~30 cm)
        ▼
  [ Dispenser Spout / Nozzle ]
        │
        ▼
    [ Cup / Tumbler ]
```

1. **Arrow Direction:** Inspect the black flow sensor body. You will see an **embossed arrow `--->`**. **This arrow MUST point in the direction the water travels (toward the cup)!** If mounted backward, it will not count pulses.
2. **Horizontal Placement:** Keep the flow sensor resting flat/horizontal on your desk. This prevents air bubbles from sticking inside the turbine.
3. **Firm Fit:** Push the transparent tubing firmly over the barbed plastic nozzles of the pump and sensor.

---

## 📋 The Complete Wire-by-Wire Cheat Sheet

Check off each wire as you plug it in:

| # | Wire / Part | From | To | Wire Color | Verified? |
| :-: | :--- | :--- | :--- | :-: | :-: |
| **1** | Jumper Wire | ESP32 `GND` | Breadboard Blue Rail (`-`) | Black | [ ] |
| **2** | Jumper Wire | ESP32 `VIN` (5V) | Breadboard Red Rail (`+`) | Red | [ ] |
| **3** | Battery Wire | Battery `(-)` Ground | Breadboard Blue Rail (`-`) | Black | [ ] |
| **4** | Jumper Wire | Relay `VCC` | Breadboard Red Rail (`+`) | Red | [ ] |
| **5** | Jumper Wire | Relay `GND` | Breadboard Blue Rail (`-`) | Black | [ ] |
| **6** | Jumper Wire | Relay `IN` | ESP32 **GPIO 26** | Blue | [ ] |
| **7** | Battery Wire | Battery `(+)` Positive | Relay **COM** Terminal | Red | [ ] |
| **8** | Pump Wire | Pump `(+)` Red Wire | Relay **NO** Terminal | Red | [ ] |
| **9** | Pump Wire | Pump `(-)` Black Wire | Battery `(-)` Ground Rail | Black | [ ] |
| **10**| Sensor Wire | Flow Sensor Red | Breadboard Red Rail (`+`) | Red | [ ] |
| **11**| Sensor Wire | Flow Sensor Black | Breadboard Blue Rail (`-`) | Black | [ ] |
| **12**| Sensor Wire | Flow Sensor Yellow | Breadboard **Row 10** | Yellow | [ ] |
| **13**| **$1\,\text{k}\Omega$ Resistor** | Breadboard Row 10 | Breadboard **Row 15** | *Resistor* | [ ] |
| **14**| **$2\,\text{k}\Omega$ Resistor** | Breadboard Row 15 | Breadboard **Blue Rail (`-`)** | *Resistor* | [ ] |
| **15**| Jumper Wire | Breadboard Row 15 | ESP32 **GPIO 4** | Green | [ ] |

---

## ⚡ 60-Second Safe Power-On & Testing Guide

Once your checklist has all 15 checkmarks:

1. **Step 1: Plug in the ESP32 USB Cable**
   * Connect the USB cable from your laptop to the ESP32.
   * You should see a red power LED light up on the ESP32.
2. **Step 2: Connect the Pump Battery**
   * Connect the battery to your relay circuit. The pump should **remain silent** (relay is resting in OFF state).
3. **Step 3: Trigger a Dispense from the Web UI**
   * Open the Student Dashboard: `http://localhost:5173/student`
   * Type your USN (e.g. `1NC23CS001`) and select **Water** (Target: `172 mL`).
   * Click **"Serve via IoT Device"**!
4. **Step 4: Watch the Magic Happen!**
   * The relay will emit a crisp **"Click!"** sound.
   * The pump spins and water streams through the tubing.
   * The flow sensor spins and measures the exact pulses.
   * At exactly 172 mL, the relay clicks OFF and water stops instantly!

---

## ❓ Frequently Asked Questions & Troubleshooting

### Q1: The pump turns on immediately when I plug in the battery!
* **Fix:** Check your relay screw terminals. You accidentally plugged the pump into `NC` (Normally Closed) instead of `NO` (Normally Open). Move the wire to `NO`.

### Q2: The pump runs, but the web UI stays at 0 mL!
* **Fix 1:** Check if the flow sensor arrow `--->` is pointing toward the cup.
* **Fix 2:** Check your resistors: Row 10 must connect to $1\,\text{k}\Omega$, and the wire to **GPIO 4** must come from Row 15 (between the two resistors).
* **Fix 3:** Make sure the sensor Black wire is connected to the ground rail.

### Q3: The ESP32 keeps restarting or disconnecting when the pump starts!
* **Fix:** This happens when people try to power the pump from the ESP32 board. Make sure the pump is powered by the **external battery**, and ensure the **Battery (-) wire is connected to ESP32 GND** (Common Ground).

### Q4: The water volume in my cup is slightly higher or lower than 172 mL!
* **Fix:** Different tube diameters produce slightly different flow rates. You can calibrate it in 1 minute using the formula in [`iot connection.md`](iot%20connection.md#8-calibration-procedure-pulses-to-millilitres).

---

<p align="center">
  <sub>FoodSense — Easy IoT Hardware Assembly Guide</sub><br/>
  <sub>You are now ready to serve precise, waste-free water automatically!</sub>
</p>
