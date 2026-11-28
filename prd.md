# FoodSense — Product Requirements Document (PRD)

<p align="center">
  <img src="./assets/banner.svg" width="100%" alt="FoodSense Banner" />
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

## 1. Document Overview
* **Project Name:** FoodSense
* **Document Version:** 1.0.0
* **Target Audience:** Engineering Team, System Architects, Mess Administrators, Academic Evaluators
* **Core Goal:** Predict student food and water demand to automate portions and eliminate dining hall wastage using Machine Learning and an ESP32 automated dispenser.

---

## 2. Problem Statement
Campus cafeterias and dining halls serve hundreds of students daily under fixed, unoptimized portion allotments. This creates two distinct crises:
1. **Uncalibrated Solid Food Waste:** Up to 35% of cooked food is discarded due to inaccurate demand forecasting and inflexible serving sizes.
2. **Uncontrolled Drinking Water Spillage:** Open-tap water coolers and manual water dispensers suffer from constant overflow, cup spillage, and unmonitored wastage.
3. **Lack of Student-Level Telemetry:** Kitchen managers have no actionable insight into consumption patterns across academic departments (CS, IS, EC, DS, AIML) or meal sessions.

---

## 3. Product Vision & Value Proposition
FoodSense provides a data-driven cyber-physical ecosystem:
* **For Students:** Personalized portion recommendations matching individual dietary habits, with instant closed-loop water dispensing.
* **For Administrators:** Real-time visibility into consumption trends, daily waste metrics, and predictive kitchen planning.
* **For the Environment:** Drastic reduction in campus municipal waste and drinking water loss.

---

## 4. User Personas & User Stories

### Persona A: The Student
* **Profile:** Enrolled campus resident taking meals at the hostel mess.
* **Pain Point:** Standard portions are either too large (causing waste) or require waiting in line for refills; drinking water taps overflow easily.
* **User Stories:**
  * *As a student, I want to enter my USN to view the daily mess menu and personalized portions.*
  * *As a student, I want to click a button to dispense an exact, ML-calculated volume of drinking water into my cup automatically.*

### Persona B: The Mess Manager
* **Profile:** Operational supervisor responsible for procurement, cooking quantity, and waste disposal.
* **Pain Point:** High food costs, overflowing waste bins, no historical metrics.
* **User Stories:**
  * *As a manager, I want an executive dashboard displaying total food/water served and wasted in kilograms/litres.*
  * *As a manager, I want to view meal attendance trends to optimize kitchen ingredient purchases.*

---

## 5. Functional Requirements (FR)

### Module 1: Student Identification & Profile Gateway
* **FR-1.1:** System shall identify students using their University Seat Number (USN).
* **FR-1.2:** Endpoint `GET /api/students/:usn` shall validate the student against 500 active campus records and return department, batch year, and dietary preferences.
* **FR-1.3:** System shall reject non-existent or inactive USNs with an HTTP 404 response.

### Module 2: AI Portion Prediction Engine
* **FR-2.1:** Microservice `POST /api/predict` shall infer consumption demand based on Department, Batch Year, Dietary Preference, Meal Type, and Food/Drink Item.
* **FR-2.2:** Predictions shall be strictly non-negative real numbers rounded to two decimal places (grams for solid meals, millilitres for water).
* **FR-2.3:** System shall provide automatic fallback to department historical averages if the ML engine is offline.

### Module 3: Closed-Loop IoT Water Dispenser
* **FR-3.1:** Student Portal shall feature a "Serve via IoT Device" trigger that queues a transaction via `POST /api/dispense/request`.
* **FR-3.2:** ESP32 shall poll `GET /api/dispense/pending` every 1.5 seconds to acquire queued jobs.
* **FR-3.3:** ESP32 shall trigger a 5V relay on GPIO 26 to activate the water pump.
* **FR-3.4:** YF-S201 Hall-effect flow sensor on GPIO 4 shall count pulses via hardware interrupts and convert them to millilitres.
* **FR-3.5:** When dispensed volume reaches target volume, the pump shall shut off within 2 ms.
* **FR-3.6:** ESP32 shall report actual dispensed millilitres to `POST /api/dispense/complete`.

### Module 4: Administrative Analytics & Reporting
* **FR-4.1:** Dashboard shall aggregate total food/drink served, total waste, today's meal count, and skipped meals.
* **FR-4.2:** Dashboard shall render dynamic Recharts for daily consumption, waste itemization, and attendance rates.
* **FR-4.3:** Admin portal shall provide student directory management and CSV bulk import tools.

---

## 6. Non-Functional Requirements (NFR)

| Metric | Target Specification |
| :--- | :--- |
| **Prediction Latency** | $< 200\,\text{ms}$ per inference |
| **Dispensing Accuracy** | $\pm 1\,\text{mL}$ of target volume |
| **Hardware Safety Watchdog** | Hard pump cutoff after 15 seconds of continuous run time |
| **Max Volume Ceiling** | 500 mL maximum per single dispense cycle |
| **Security & Privacy** | Real MongoDB credentials isolated via `.gitignore`; never tracked in Git |
| **Concurrency Guard** | Duplicate dispense requests within 30 seconds blocked with HTTP 409 |
| **Electrical Isolation** | 5V flow sensor pulses stepped down to 3.3V logic via voltage divider |

---

## 7. Scope & Boundaries

### In-Scope
* Full-stack web portal for students and administrators.
* Machine Learning demand prediction microservice.
* ESP32 firmware for closed-loop automatic water dispensing.
* End-to-end hardware simulation suite for automated verification.
* MongoDB database models for students, dispensing records, and meal history.

### Out-of-Scope (for this prototype phase)
* Food-waste physical load-cell sensors (waste analytics are handled algorithmically).
* Biometric fingerprint scanners (USN lookup fulfills all current authentication requirements).
