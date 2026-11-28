# FoodSense — Setup & Installation Guide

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

## 1. Prerequisites & Environment Requirements

Before setting up **FoodSense**, ensure your workstation has the following runtimes and tools installed:

| Component | Minimum Version | Recommended | Verification Command |
| :--- | :--- | :--- | :--- |
| **Node.js** | v18.16.0 LTS | v20.x+ LTS | `node -v` |
| **npm** | v9.5.0 | v10.x+ | `npm -v` |
| **Python** | 3.10.x | 3.11.x | `python --version` |
| **pip** | 22.x | Latest | `pip --version` |
| **Git** | 2.30+ | Latest | `git --version` |
| **Arduino IDE** | 2.0+ (for ESP32) | 2.3.x | Check UI About |

---

## 2. Repository Cloning & Directory Setup

Clone the repository from GitHub to your local development drive:

```bash
git clone https://github.com/roshangowdas/FoodSense.git
cd FoodSense
```

---

## 3. Environment Variables Configuration

FoodSense follows zero-exposure secret isolation principles. The `.gitignore` prevents real credential files from being tracked.

### 3.1 Backend Configuration (`backend/.env`)
Copy the provided example template:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your preferred configuration:

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas Connection URI
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/foodsense?retryWrites=true&w=majority

# Machine Learning Microservice URL
ML_API_URL=http://localhost:8000/predict

# Set to true for offline in-memory development without MongoDB Atlas
MOCK_DB=false
```

### 3.2 Frontend Configuration (`frontend/.env`)
Copy the frontend template:

```bash
cp frontend/.env.example frontend/.env
```

Ensure `frontend/.env` points to the backend port:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 4. Subsystem Dependency Installation

### 4.1 Backend Gateway (Node.js + Express 5)
```bash
cd backend
npm install
cd ..
```

### 4.2 Web Frontend (React 19 + Vite)
```bash
cd frontend
npm install
cd ..
```

### 4.3 Machine Learning Microservice (FastAPI + Python)
Create and activate a virtual environment, then install requirements:

```bash
cd ml
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Windows Command Prompt:
.\venv\Scripts\activate.bat
# Linux / macOS:
source venv/bin/activate

pip install -r requirements.txt
cd ..
```

---

## 5. Arduino IDE & ESP32 Board Setup

To compile and flash the firmware to your **ESP32 DevKit V1**:

1. Open **Arduino IDE (v2.x)**.
2. Navigate to **File $\rightarrow$ Preferences**.
3. Under **Additional Boards Manager URLs**, paste:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Navigate to **Tools $\rightarrow$ Board $\rightarrow$ Boards Manager...**, search for `esp32` by **Espressif Systems**, and click **Install**.
5. Select Board: **Tools $\rightarrow$ Board $\rightarrow$ ESP32 Arduino $\rightarrow$ DOIT ESP32 DEVKIT V1**.
6. Connect the ESP32 via micro-USB cable.
7. Select the COM Port under **Tools $\rightarrow$ Port** (e.g., `COM3`, `COM4`).
8. Open [`iot/foodsense_dispenser.ino`](iot/foodsense_dispenser.ino).
9. Update your Wi-Fi credentials and the IPv4 address of your computer:
   ```cpp
   const char* ssid     = "YOUR_2.4GHZ_WIFI_NAME";
   const char* password = "YOUR_WIFI_PASSWORD";
   
   // Replace with your laptop's local IPv4 (find using ipconfig in terminal)
   const char* serverUrl = "http://192.168.1.150:5000/api";
   ```
10. Click the **Upload** button (arrow icon). Once flashed, open the **Serial Monitor** at `115200 baud` to observe initialization logs.

---

## 6. Running the Entire FoodSense Stack

### Option A: 1-Click Launch (Recommended for Windows)

The project includes pre-configured automation scripts that launch all three services concurrently in dedicated shell windows:

* **Using Windows Command Prompt:**
  ```cmd
  start_all.bat
  ```
* **Using PowerShell:**
  ```powershell
  .\start_all.ps1
  ```

### Option B: Manual Multi-Terminal Launch

1. **Terminal 1 — Machine Learning Microservice:**
   ```bash
   cd ml
   .\venv\Scripts\activate
   uvicorn app:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Terminal 2 — Backend API Gateway:**
   ```bash
   cd backend
   npm run dev
   ```

3. **Terminal 3 — React Web Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

4. **Terminal 4 (Optional) — IoT Virtual Twin Simulator:**
   *(If you are developing without physical ESP32 hardware connected)*
   ```bash
   cd iot
   python iot_simulator.py --daemon
   ```

---

## 7. Service URLs & Verification

| Service | Target URL | Expected Health Check Output |
| :--- | :--- | :--- |
| **Frontend Portal** | `http://localhost:5173` | FoodSense Student & Admin UI renders |
| **Backend REST API** | `http://localhost:5000/api` | `{"message":"FoodSense Backend API is running!"}` |
| **ML Inference Service**| `http://localhost:8000/docs` | Interactive Swagger API documentation |
| **ESP32 Serial Stream** | Serial Monitor @ `115200` | `WiFi Connected. Polling /api/dispense/pending...` |

### Automated Pipeline Verification
Run the built-in end-to-end verification script to confirm complete cross-system integration:

```bash
node backend/verify_student_iot_pipeline.js
```
Expected output:
```
✓ CS Department Lookup: PASSED
✓ ML Portion Generation: PASSED
✓ IoT Dispensing Queue & Execution: PASSED
✓ Concurrency Deduplication Lock: PASSED
==================================================
FINAL STATUS: 100% OF PIPELINE TESTS PASSED
==================================================
```
