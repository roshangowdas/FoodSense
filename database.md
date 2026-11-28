# FoodSense — Database Design & Data Dictionary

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

## 1. Overview & Data Architecture
**FoodSense** utilizes **MongoDB Atlas** (M0 Cloud Cluster) via **Mongoose ODM v8** as its primary persistent document store. The data architecture accommodates high-throughput cafeteria transactions, student profile queries, real-time closed-loop water dispensing records, and machine learning telemetry logs.

To guarantee continuous operation even during cloud outages or network disconnects, the backend incorporates a transparent in-memory fallback layer (`mockStore.js`) that preserves API contracts without breaking the user experience.

---

## 2. Entity-Relationship Model (ERD)

```mermaid
erDiagram
    STUDENT ||--o{ DISPENSING_RECORD : triggers
    STUDENT ||--o{ MEAL_HISTORY : consumes
    STUDENT ||--o{ PREDICTION : receives
    
    STUDENT {
        string usn PK "Unique University Seat Number"
        string firstName "Given name"
        string lastName "Family name"
        string department "CS, IS, EC, AIML, DS"
        string academicYear "Year of study (e.g., 3)"
        string messType "Vegetarian, Non-Vegetarian"
        string mealPlan "All Meals, Lunch & Dinner, etc."
        string status "Active, Inactive"
        date createdAt "Registration timestamp"
        date updatedAt "Last modification timestamp"
    }

    DISPENSING_RECORD {
        ObjectId _id PK "Unique record identifier"
        string usn FK "References Student.usn"
        string foodItem "Water / Beverage item"
        number targetQuantity "Requested volume (mL)"
        number actualQuantity "Volume measured by sensor (mL)"
        string status "Pending, Completed, Failed"
        date timestamp "Transaction timestamp"
    }

    MEAL_HISTORY {
        ObjectId _id PK "Unique consumption ID"
        string usn FK "References Student.usn"
        date date "Meal session date"
        string mealType "Morning, Afternoon, Night, Snack"
        string foodItem "Item name (e.g., Rice, Dal, Roti)"
        number quantity "Claimed portion (g)"
        number quantityPrepared "Total kitchen batch (g)"
        number quantityConsumed "Actual student intake (g)"
        number wasteQuantity "Unconsumed waste (g)"
        string attendance "Yes, No"
        boolean isExtra "Extra portion requested flag"
    }

    PREDICTION {
        ObjectId _id PK "Unique prediction ID"
        string usn FK "References Student.usn"
        string mealType "Morning, Afternoon, Night"
        string foodItem "Target food/drink item"
        number predictedQuantity "ML output (g or mL)"
        date timestamp "Generation timestamp"
    }

    WASTE_RECORD {
        ObjectId _id PK "Unique aggregate record ID"
        string foodItem "Dish or beverage"
        string mealType "Morning, Afternoon, Night"
        number wasteQuantity "Discarded mass (g)"
        date date "Date of measurement"
    }
```

---

## 3. Data Dictionary & Detailed Schema Specifications

### 3.1 `Student` Collection (`students`)
Stores enrolled student demographic, academic, and dining entitlement data.

| Field Name | Type | Required | Constraints / Defaults | Description |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Primary Key | Internal MongoDB unique identifier. |
| `usn` | `String` | Yes | `unique: true`, uppercase, trimmed | University Seat Number (e.g. `1MS21CS001`). Primary lookup key. |
| `firstName` | `String` | Yes | Trimmed | Student's given name. |
| `lastName` | `String` | Yes | Trimmed | Student's family/surname. |
| `department` | `String` | Yes | Enum: `['CS', 'IS', 'EC', 'AIML', 'DS']` | Academic discipline branch. |
| `academicYear`| `String` | Yes | Trimmed | Year of matriculation / current academic year. |
| `messType` | `String` | Yes | Enum: `['Vegetarian', 'Non-Vegetarian']` | Dietary classification. |
| `mealPlan` | `String` | Yes | Enum: `['All Meals', 'Breakfast & Lunch', 'Lunch & Dinner', 'Custom']` | Subscribed dining entitlement. |
| `status` | `String` | No | Enum: `['Active', 'Inactive']`, default: `'Active'` | Enrolment billing status. |
| `name` | `Virtual` | - | Computed: `${firstName} ${lastName}` | Convenience full-name accessor. |
| `createdAt` | `Date` | Auto | Managed by Mongoose `timestamps: true` | Record creation timestamp. |
| `updatedAt` | `Date` | Auto | Managed by Mongoose `timestamps: true` | Last profile update timestamp. |

---

### 3.2 `DispensingRecord` Collection (`dispensingrecords`)
Maintains the high-frequency cyber-physical queue and execution log between the web portal and the ESP32 automatic water dispenser.

| Field Name | Type | Required | Constraints / Defaults | Description |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Primary Key | Unique transaction ID passed to ESP32 firmware. |
| `usn` | `String` | Yes | Ref: `'Student'` | Student requesting water service. |
| `foodItem` | `String` | Yes | Required (e.g., `'Water'`) | Beverage descriptor for dispenser routing. |
| `targetQuantity`| `Number` | Yes | Min: $1\,\text{mL}$, Max: $1000\,\text{mL}$ | Target volume requested by UI (mL). |
| `actualQuantity`| `Number` | No | Default: `0` | Volume measured by YF-S201 flow sensor (mL). |
| `status` | `String` | No | Enum: `['Pending', 'Completed', 'Failed']`, default: `'Completed'` | Queue execution state (`Pending` while ESP32 executes). |
| `timestamp` | `Date` | No | Default: `Date.now` | Creation/dispatch timestamp. |

---

### 3.3 `MealHistory` Collection (`mealhistories`)
Logs granular meal claims and plate-level consumption/waste telemetry.

| Field Name | Type | Required | Constraints / Defaults | Description |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Primary Key | Unique record ID. |
| `usn` | `String` | Yes | Ref: `'Student'` | University Seat Number. |
| `date` | `Date` | Yes | Required | Date of meal event. |
| `mealType` | `String` | Yes | Enum: `['Morning', 'Afternoon', 'Night', 'Snack']` | Meal session. |
| `foodItem` | `String` | Yes | Required | Solid food or drink item name. |
| `quantity` | `Number` | Yes | Required (grams/mL) | Portion served to student. |
| `quantityPrepared` | `Number` | No | Grams | Total kitchen production allotment. |
| `quantityConsumed` | `Number` | No | Grams | Quantity eaten by the student. |
| `wasteQuantity` | `Number` | No | Grams | Plate scrapings / unconsumed leftovers. |
| `attendance` | `String` | No | Enum: `['Yes', 'No']`, default: `'Yes'` | Whether student attended meal session. |
| `isExtra` | `Boolean` | No | Default: `false` | True if portion was a secondary refill. |

---

### 3.4 `Prediction` Collection (`predictions`)
Historical archive of all machine learning portion recommendations generated by the FastAPI inference engine.

| Field Name | Type | Required | Constraints / Defaults | Description |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Primary Key | Unique prediction identifier. |
| `usn` | `String` | Yes | Ref: `'Student'` | Target student. |
| `mealType` | `String` | Yes | Morning / Afternoon / Night | Target meal session. |
| `foodItem` | `String` | Yes | Target dish/beverage | Name of food or drink. |
| `predictedQuantity` | `Number` | Yes | Non-negative real number | Optimal portion calculated by ML. |
| `timestamp` | `Date` | No | Default: `Date.now` | Generation timestamp. |

---

### 3.5 `WasteRecord` Collection (`wasterecords`)
Aggregated kitchen waste bins logged per meal session for cafeteria administrative auditing.

| Field Name | Type | Required | Constraints / Defaults | Description |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Primary Key | Unique waste log identifier. |
| `foodItem` | `String` | Yes | Dish descriptor | Specific item being audited. |
| `mealType` | `String` | Yes | Session name | Meal category. |
| `wasteQuantity` | `Number` | Yes | Grams | Mass discarded into scrap bins. |
| `date` | `Date` | Yes | Default: `Date.now` | Measurement date. |

---

## 4. Indexing & Optimization Strategy

1. **`students.usn`**: Unique ascending B-Tree index (`{ usn: 1 }, { unique: true }`). Guarantees sub-millisecond retrieval during cafeteria badge scan or student login.
2. **`dispensingrecords.status + timestamp`**: Compound index (`{ status: 1, timestamp: 1 }`). Enables the ESP32 FIFO polling query (`find({ status: 'Pending' }).sort({ timestamp: 1 })`) to execute in $\mathcal{O}(1)$ time without scanning uncompleted records.
3. **`mealhistories.date + mealType`**: Compound index (`{ date: -1, mealType: 1 }`). Powers fast aggregation queries on the administrative dashboard.

---

## 5. Typical Aggregation Pipelines

### 5.1 Real-Time Kitchen Waste Summary
```javascript
db.mealhistories.aggregate([
  {
    $match: {
      date: { $gte: new Date(new Date().setHours(0,0,0,0)) }
    }
  },
  {
    $group: {
      _id: "$foodItem",
      totalPrepared: { $sum: "$quantityPrepared" },
      totalConsumed: { $sum: "$quantityConsumed" },
      totalWasted: { $sum: "$wasteQuantity" },
      count: { $sum: 1 }
    }
  },
  {
    $project: {
      foodItem: "$_id",
      wastePercentage: {
        $multiply: [
          { $divide: [ "$totalWasted", { $max: ["$totalPrepared", 1] } ] },
          100
        ]
      }
    }
  }
]);
```

### 5.2 Departmental Water Consumption Telemetry
```javascript
db.dispensingrecords.aggregate([
  {
    $match: { status: "Completed" }
  },
  {
    $lookup: {
      from: "students",
      localField: "usn",
      foreignField: "usn",
      as: "studentInfo"
    }
  },
  { $unwind: "$studentInfo" },
  {
    $group: {
      _id: "$studentInfo.department",
      totalLitersDispensed: { $sum: { $divide: ["$actualQuantity", 1000] } },
      averagePortionML: { $avg: "$actualQuantity" },
      totalTransactions: { $sum: 1 }
    }
  }
]);
```
