# FoodSense — IoT Integration API Contract

The FoodSense software stack (`frontend`, `backend`, `ml`, and MongoDB) is complete and ready for hardware integration. The firmware and simulator files in this folder (`foodsense_dispenser.ino` and `iot_simulator.py`) are intentionally left as placeholders for the IoT integration team.

---

## Backend Endpoints for IoT Device Integration

Base URL: `http://<SERVER_HOST>:5000/api`

| Method | Endpoint | Used By | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/dispense/request` | Frontend UI | Queues a new `Pending` job (validates student USN, `1–500` mL limit, rejects concurrent duplicates with `409`). |
| `GET` | `/dispense/pending` | IoT Device | Polls for the next `Pending` job created within the last 60 seconds. |
| `POST` | `/dispense/complete` | IoT Device | Reports final `actualQuantity` (mL) and `status` (`"Completed"` or `"Failed"`), updating `DispensingRecord` and `MealHistory` in MongoDB. |
| `GET` | `/dispense/status/:id` | Frontend UI | Polls real-time status of a `DispensingRecord` by ID. |
| `POST` | `/dispense/emergency-stop` | Frontend / Admin | Marks all `Pending` jobs as `Failed` (and optionally sends `POST ${ESP32_URL}/stop` if `ESP32_URL` is configured). |

---

## Payload Formats

### 1. Poll Pending Job (`GET /api/dispense/pending`)
Response when a job is queued:
```json
{
  "success": true,
  "hasJob": true,
  "job": {
    "dispensingId": "<MongoDB_ObjectId>",
    "usn": "1NC23CS001",
    "targetQuantity": 200,
    "foodItem": "Water",
    "timestamp": "2026-12-26T00:00:00.000Z"
  }
}
```

### 2. Report Completion (`POST /api/dispense/complete`)
Request body from IoT device:
```json
{
  "dispensingId": "<MongoDB_ObjectId>",
  "usn": "1NC23CS001",
  "actualQuantity": 200.5,
  "status": "Completed"
}
```
*(Set `"status": "Failed"` if dispensing timed out, had no flow, or was stopped.)*

### 3. Optional Direct Push (`ESP32_URL` in `backend/.env`)
If `ESP32_URL=http://<DEVICE_IP>` is set in `backend/.env`, the backend will also send:
- `POST ${ESP32_URL}/dispense` with `{ "dispensingId", "usn", "targetQuantity" }`
- `POST ${ESP32_URL}/stop` on emergency stop
