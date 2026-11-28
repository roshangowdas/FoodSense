# FoodSense — Unified REST API Reference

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

## 1. Global Specifications & Protocols
* **Base URL:** `http://localhost:5000/api` (Local Dev) / `http://<HOST_IP>:5000/api` (LAN IoT Polling)
* **Protocol:** HTTP/1.1 REST
* **Format:** `application/json; charset=utf-8`
* **Status Codes:** Standard HTTP status codes (200, 201, 400, 404, 409, 500)
* **Standard Response Envelope:**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

---

## 2. Student Management Module (`/api/students`)

### 2.1 Get All Students
* **Method:** `GET`
* **Endpoint:** `/api/students`
* **Query Parameters:**
  * `department` *(optional)*: Filter by branch (`CS`, `IS`, `EC`, `AIML`, `DS`)
  * `page` *(optional, default: 1)*: Pagination page number
  * `limit` *(optional, default: 50)*: Number of records per page
* **Response `200 OK`:**
```json
{
  "success": true,
  "count": 500,
  "data": [
    {
      "_id": "6741b2...",
      "usn": "1MS21CS001",
      "firstName": "Aarav",
      "lastName": "Sharma",
      "department": "CS",
      "academicYear": "3",
      "messType": "Vegetarian",
      "mealPlan": "All Meals",
      "status": "Active"
    }
  ]
}
```

### 2.2 Get Student by USN
* **Method:** `GET`
* **Endpoint:** `/api/students/:usn`
* **Example:** `GET /api/students/1MS21CS001`
* **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "usn": "1MS21CS001",
    "name": "Aarav Sharma",
    "department": "CS",
    "academicYear": "3",
    "messType": "Vegetarian",
    "mealPlan": "All Meals",
    "status": "Active"
  }
}
```
* **Error `404 Not Found`:**
```json
{
  "success": false,
  "message": "Student with USN 1MS21CS999 not found"
}
```

---

## 3. Predictive Intelligence Module (`/api/predict`)

### 3.1 Generate ML Portion Recommendations
* **Method:** `POST`
* **Endpoint:** `/api/predict`
* **Description:** Proxies request to FastAPI microservice (`:8000`). If microservice is unavailable, executes fallback to `csvHelper.js`.
* **Request Payload:**
```json
{
  "usn": "1MS21CS001",
  "department": "CS",
  "academicYear": "3",
  "mealType": "Morning",
  "messType": "Vegetarian",
  "items": ["Upma", "Sambar", "Water"]
}
```
* **Response `200 OK`:**
```json
{
  "success": true,
  "predictions": [
    {
      "foodItem": "Upma",
      "recommendedQuantity": 165.5,
      "unit": "g"
    },
    {
      "foodItem": "Sambar",
      "recommendedQuantity": 95.0,
      "unit": "g"
    },
    {
      "foodItem": "Water",
      "recommendedQuantity": 172.0,
      "unit": "mL"
    }
  ]
}
```

---

## 4. Closed-Loop IoT Water Dispenser Module (`/api/dispense`)

### 4.1 Queue Dispensing Job
* **Method:** `POST`
* **Endpoint:** `/api/dispense/request`
* **Description:** Triggered when student clicks "Serve via IoT Dispenser". Enforces a 30s deduplication lock per USN.
* **Request Payload:**
```json
{
  "usn": "1MS21CS001",
  "foodItem": "Water",
  "targetQuantity": 172
}
```
* **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Dispense job queued successfully",
  "job": {
    "_id": "6741c881e4b0a1a2b3c4d5e6",
    "usn": "1MS21CS001",
    "foodItem": "Water",
    "targetQuantity": 172,
    "actualQuantity": 0,
    "status": "Pending",
    "timestamp": "2026-11-28T12:00:00.000Z"
  }
}
```
* **Error `409 Conflict` (Deduplication Guard):**
```json
{
  "success": false,
  "message": "A dispensing job for this USN is already pending or was recently queued. Please wait."
}
```

### 4.2 Fetch Oldest Pending Job (ESP32 Polling)
* **Method:** `GET`
* **Endpoint:** `/api/dispense/pending`
* **Description:** Polled continuously by ESP32 DevKit V1 every $1500\,\text{ms}$.
* **Response `200 OK` (Job Available):**
```json
{
  "success": true,
  "job": {
    "_id": "6741c881e4b0a1a2b3c4d5e6",
    "targetQuantity": 172
  }
}
```
* **Response `200 OK` (Queue Empty):**
```json
{
  "success": true,
  "job": null
}
```

### 4.3 Complete Dispensing Job (ESP32 Callback)
* **Method:** `POST`
* **Endpoint:** `/api/dispense/complete`
* **Description:** Dispatched by ESP32 immediately after closing relay and measuring sensor pulses.
* **Request Payload:**
```json
{
  "recordId": "6741c881e4b0a1a2b3c4d5e6",
  "actualQuantity": 172.5
}
```
* **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Dispensing job marked as Completed",
  "record": {
    "_id": "6741c881e4b0a1a2b3c4d5e6",
    "targetQuantity": 172,
    "actualQuantity": 172.5,
    "status": "Completed"
  }
}
```

### 4.4 Check Job Status (Client UI Polling)
* **Method:** `GET`
* **Endpoint:** `/api/dispense/status/:id`
* **Example:** `GET /api/dispense/status/6741c881e4b0a1a2b3c4d5e6`
* **Response `200 OK`:**
```json
{
  "success": true,
  "record": {
    "_id": "6741c881e4b0a1a2b3c4d5e6",
    "status": "Completed",
    "targetQuantity": 172,
    "actualQuantity": 172.5
  }
}
```

### 4.5 Emergency Stop
* **Method:** `POST`
* **Endpoint:** `/api/dispense/emergency-stop`
* **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Emergency stop initiated. All pending jobs cancelled."
}
```

---

## 5. Meals & Attendance Module (`/api/meals`)

### 5.1 Get Today's Meal Menu
* **Method:** `GET`
* **Endpoint:** `/api/meals/today`
* **Response `200 OK`:**
```json
{
  "success": true,
  "date": "2026-11-28",
  "sessions": {
    "Morning": ["Poha", "Upma", "Sambar", "Tea", "Water"],
    "Afternoon": ["Steamed Rice", "Dal Fry", "Chapati", "Curd", "Water"],
    "Night": ["Jeera Rice", "Paneer Butter Masala", "Roti", "Salad", "Water"]
  }
}
```

### 5.2 Claim Meal Portion
* **Method:** `POST`
* **Endpoint:** `/api/meals/claim`
* **Request Payload:**
```json
{
  "usn": "1MS21CS001",
  "mealType": "Morning",
  "foodItem": "Upma",
  "quantity": 165.5
}
```
* **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Portion successfully claimed"
}
```

---

## 6. Admin Analytics Module (`/api/dashboard` & `/api/admin`)

### 6.1 Get Executive KPI Metrics
* **Method:** `GET`
* **Endpoint:** `/api/dashboard/stats`
* **Response `200 OK`:**
```json
{
  "success": true,
  "stats": {
    "totalPortionsServed": 1420,
    "totalFoodWastedKg": 32.4,
    "totalWaterDispensedLiters": 348.6,
    "wasteReductionPercentage": 28.5,
    "activeHeadcountToday": 482
  }
}
```

### 6.2 Get Trend Analytics (Recharts Feed)
* **Method:** `GET`
* **Endpoint:** `/api/admin/trends`
* **Response `200 OK`:**
```json
{
  "success": true,
  "trends": [
    { "date": "2026-11-22", "prepared": 180, "consumed": 155, "wasted": 25 },
    { "date": "2026-11-23", "prepared": 175, "consumed": 160, "wasted": 15 },
    { "date": "2026-11-28", "prepared": 190, "consumed": 178, "wasted": 12 }
  ]
}
```

---

## 7. cURL Quick Testing Suite

```bash
# 1. Fetch student by USN
curl -X GET http://localhost:5000/api/students/1MS21CS001

# 2. Request IoT water dispensing (172 mL)
curl -X POST http://localhost:5000/api/dispense/request \
  -H "Content-Type: application/json" \
  -d '{"usn":"1MS21CS001","foodItem":"Water","targetQuantity":172}'

# 3. ESP32 poll for pending job
curl -X GET http://localhost:5000/api/dispense/pending

# 4. ESP32 complete job
curl -X POST http://localhost:5000/api/dispense/complete \
  -H "Content-Type: application/json" \
  -d '{"recordId":"<JOB_ID_HERE>","actualQuantity":172.0}'
```
