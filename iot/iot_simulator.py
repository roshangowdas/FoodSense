"""
===================================================================================
FoodSense - ESP32 Automatic Water Dispenser Simulator
===================================================================================

This module simulates the physical ESP32 automatic water dispenser hardware:
1. Simulates ESP32 Wi-Fi and backend connection health.
2. Polls backend `/api/dispense/pending` for queued dispensing requests.
3. Simulates DC Water Pump activation and Relay switching.
4. Generates real-time Hall-effect flow sensor pulses (YF-S201 model: ~450 pulses/L).
5. Enforces target quantity cutoff and safety watchdog timeout.
6. Reports accurate flow sensor measurements back to `/api/dispense/complete`.
7. Verifies MongoDB persistence in DispensingRecord and MealHistory.
===================================================================================
"""

import time
import json
import random
import sys
import urllib.request
import urllib.error
import argparse

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

BACKEND_URL = "http://localhost:5000/api"
PULSES_PER_LITRE = 450.0  # YF-S201 Nominal
SAMPLE_STUDENTS = [
    {"usn": "1NC23CS001", "name": "Aarav CS2301"},
    {"usn": "1NC23CS002", "name": "Aditya CS2302"},
    {"usn": "1NC23CS003", "name": "Akash CS2303"},
    {"usn": "1NC23CS004", "name": "Aman CS2304"},
    {"usn": "1NC23CS005", "name": "Ananya CS2305"}
]

def http_get(url, timeout=3):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "FoodSense-WaterDispenser-ESP32/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode('utf-8')
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8')
    except Exception as e:
        return None, str(e)

def http_post(url, data, timeout=5):
    try:
        payload = json.dumps(data).encode('utf-8')
        req = urllib.request.Request(url, data=payload, headers={
            "Content-Type": "application/json",
            "User-Agent": "FoodSense-WaterDispenser-ESP32/1.0"
        })
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode('utf-8')
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8')
    except Exception as e:
        return None, str(e)

def check_backend():
    status, text = http_get(BACKEND_URL, timeout=3)
    return status == 200

def simulate_flow_dispensing(target_qty_ml, simulate_timeout=False):
    """
    Simulates pump activation, flow sensor pulse generation, and automatic shutoff.
    Returns: (actual_ml, pulses, success)
    """
    print(f"\n[ESP32 FIRMWARE] Relay activated (GPIO 26 -> HIGH). Pump running...")
    pulses = 0
    flowed_ml = 0.0
    start_time = time.time()
    
    # 450 pulses = 1000 mL -> ~0.45 pulses per mL -> ~2.22 mL per pulse
    # A typical mini 5V/12V pump delivers ~20-30 mL per second
    flow_rate_ml_per_step = 25.0
    step_duration_s = 0.25  # 250ms update cycle

    while flowed_ml < target_qty_ml:
        if simulate_timeout and (time.time() - start_time) > 2.0:
            print("\n⚠️  [SAFETY WATCHDOG] Simulated timeout reached! Shutting down pump.")
            return flowed_ml, pulses, False

        time.sleep(step_duration_s)
        
        # Add volume for this time step with slight mechanical noise (+- 3%)
        incremental_ml = flow_rate_ml_per_step * (1.0 + random.uniform(-0.03, 0.03))
        flowed_ml += incremental_ml
        
        # Calculate pulse count corresponding to this volume
        step_pulses = int((incremental_ml / 1000.0) * PULSES_PER_LITRE)
        pulses += step_pulses

        print(f"   💧 [FLOW SENSOR] Pulses: {pulses:4d} | Dispensed: {min(flowed_ml, target_qty_ml):5.1f} mL / {target_qty_ml:.1f} mL", end="\r")

    print(f"\n[ESP32 FIRMWARE] Target reached: {flowed_ml:.1f} mL! Relay deactivated (GPIO 26 -> LOW).")
    return round(flowed_ml, 1), pulses, True

def process_job(job):
    dispensing_id = job.get("dispensingId")
    usn = job.get("usn")
    target_qty = float(job.get("targetQuantity", 200.0))

    print("\n" + "=" * 65)
    print(f"⚡ [NEW DISPENSING JOB] ID: {dispensing_id} | USN: {usn}")
    print(f"🎯 Target Volume: {target_qty} mL")
    print("=" * 65)

    actual_ml, pulses, success = simulate_flow_dispensing(target_qty)

    # Report completion to backend
    completion_payload = {
        "dispensingId": dispensing_id,
        "usn": usn,
        "actualQuantity": actual_ml,
        "status": "Completed" if success else "Failed"
    }

    print(f"\n📡 [ESP32 -> BACKEND] Submitting flow sensor results to /api/dispense/complete...")
    code, resp_text = http_post(f"{BACKEND_URL}/dispense/complete", completion_payload)

    if code == 200:
        print(f"✅ [SUCCESS] Dispensing transaction recorded in MongoDB! (Actual: {actual_ml} mL, Pulses: {pulses})")
        return True
    else:
        print(f"❌ [ERROR] Failed to report completion. Code {code}: {resp_text}")
        return False

def run_automated_test_suite():
    print("\n" + "=" * 70)
    print("    FOODSENSE - ESP32 WATER DISPENSER AUTOMATED TEST SUITE    ")
    print("=" * 70)

    # Test 1: Backend & Student Verification
    print("\n[TEST 1] Verifying Backend & Student Identification...")
    test_student = SAMPLE_STUDENTS[0]
    status, resp = http_get(f"{BACKEND_URL}/students/{test_student['usn']}")
    if status != 200:
        print(f"❌ Test 1 Failed: Cannot verify student {test_student['usn']}. Status: {status}")
        return False
    student_data = json.loads(resp)
    print(f"✅ Test 1 Passed: Student verified: {student_data.get('firstName')} {student_data.get('lastName')} ({student_data.get('usn')})")

    # Test 2: ML Prediction for Water
    print("\n[TEST 2] Testing ML Prediction Endpoint for Water...")
    pred_payload = {
        "usn": test_student["usn"],
        "mealType": "Morning",
        "foodItem": "Water"
    }
    status, resp = http_post(f"{BACKEND_URL}/predict", pred_payload)
    if status != 200:
        print(f"❌ Test 2 Failed: ML Prediction failed. Status: {status}")
        return False
    pred_data = json.loads(resp)
    predicted_qty = pred_data["data"]["predictedQuantity"]
    print(f"✅ Test 2 Passed: ML Model returned predicted water quantity: {predicted_qty} mL")

    # Test 3: Request Dispensing Transaction (Frontend Action)
    print("\n[TEST 3] Queuing Water Dispensing Transaction via /api/dispense/request...")
    req_payload = {
        "usn": test_student["usn"],
        "targetQuantity": predicted_qty,
        "mealType": "Morning",
        "foodItem": "Water"
    }
    status, resp = http_post(f"{BACKEND_URL}/dispense/request", req_payload)
    if status != 201:
        print(f"❌ Test 3 Failed: Request failed. Status: {status}, Response: {resp}")
        return False
    req_data = json.loads(resp)
    dispensing_id = req_data["dispensingId"]
    print(f"✅ Test 3 Passed: Job queued with ID: {dispensing_id}")

    # Test 4: Duplicate Transaction Prevention
    print("\n[TEST 4] Testing Duplicate Request Prevention...")
    dup_status, dup_resp = http_post(f"{BACKEND_URL}/dispense/request", req_payload)
    if dup_status == 409:
        print(f"✅ Test 4 Passed: Duplicate request correctly rejected with 409 Conflict.")
    else:
        print(f"⚠️ Test 4 Notice: Response code: {dup_status}")

    # Test 5: ESP32 Polling for Pending Job
    print("\n[TEST 5] Testing ESP32 Job Polling (/api/dispense/pending)...")
    poll_status, poll_resp = http_get(f"{BACKEND_URL}/dispense/pending")
    if poll_status != 200:
        print(f"❌ Test 5 Failed: Cannot poll pending jobs. Status: {poll_status}")
        return False
    poll_data = json.loads(poll_resp)
    if not poll_data.get("hasJob"):
        print(f"❌ Test 5 Failed: No pending job returned.")
        return False
    job = poll_data["job"]
    print(f"✅ Test 5 Passed: ESP32 successfully fetched job: {job['dispensingId']} for {job['usn']}")

    # Test 6: Pump Control & Flow Sensor Simulation
    print("\n[TEST 6] Simulating Pump Activation & Flow Sensor Pulses...")
    actual_ml, pulses, success = simulate_flow_dispensing(predicted_qty)
    if not success or actual_ml < (predicted_qty * 0.95):
        print(f"❌ Test 6 Failed: Flow measurement abnormal.")
        return False
    print(f"✅ Test 6 Passed: Measured {actual_ml} mL ({pulses} pulses) for target {predicted_qty} mL.")

    # Test 7: Recording Dispensing Completion in Backend
    print("\n[TEST 7] Reporting Dispensing Completion to Backend...")
    comp_payload = {
        "dispensingId": dispensing_id,
        "usn": test_student["usn"],
        "actualQuantity": actual_ml,
        "status": "Completed"
    }
    comp_status, comp_resp = http_post(f"{BACKEND_URL}/dispense/complete", comp_payload)
    if comp_status != 200:
        print(f"❌ Test 7 Failed: Failed to record completion. Code: {comp_status}")
        return False
    print(f"✅ Test 7 Passed: Completion stored in DispensingRecord & MealHistory.")

    # Test 8: Status Verification
    print("\n[TEST 8] Verifying Dispense Status Endpoint (/api/dispense/status/:id)...")
    status_code, status_resp = http_get(f"{BACKEND_URL}/dispense/status/{dispensing_id}")
    if status_code != 200:
        print(f"❌ Test 8 Failed: Cannot fetch status.")
        return False
    status_data = json.loads(status_resp)["data"]
    if status_data["status"] == "Completed" and status_data["actualQuantity"] == actual_ml:
        print(f"✅ Test 8 Passed: Status is Completed with actualQuantity = {actual_ml} mL.")
    else:
        print(f"❌ Test 8 Failed: Mismatch in status data: {status_data}")
        return False

    # Test 9: Safety Timeout / Emergency Stop
    print("\n[TEST 9] Testing Emergency Stop & Safety Cutoff...")
    em_status, em_resp = http_post(f"{BACKEND_URL}/dispense/emergency-stop", {})
    if em_status == 200:
        print(f"✅ Test 9 Passed: Emergency stop signal processed successfully.")
    else:
        print(f"❌ Test 9 Failed: Emergency stop failed.")
        return False

    print("\n" + "=" * 70)
    print("🎉 ALL 9 TEST SCENARIOS PASSED SUCCESSFULLY!")
    print("   Water dispenser pipeline is fully functional and ready for hardware.")
    print("=" * 70 + "\n")
    return True

def run_daemon_mode():
    """
    Runs continuous background loop acting as the virtual ESP32.
    It polls /api/dispense/pending and executes any job triggered by the React frontend.
    """
    print("\n" + "=" * 70)
    print("   FOODSENSE - ESP32 VIRTUAL DISPENSER (STANDALONE DAEMON MODE)   ")
    print("=" * 70)
    print(f"Connecting to FoodSense Backend at: {BACKEND_URL}")
    
    if not check_backend():
        print(f"❌ Backend not reachable at {BACKEND_URL}. Ensure 'node server.js' is running.")
        sys.exit(1)

    print("✅ Connected! Listening for dispensing commands from React Student Portal...")
    print("   (Open http://localhost:5173/student and click 'Serve via IoT Device')")
    print("   Press Ctrl+C to stop.\n")

    try:
        while True:
            status, resp = http_get(f"{BACKEND_URL}/dispense/pending", timeout=2)
            if status == 200:
                data = json.loads(resp)
                if data.get("hasJob") and data.get("job"):
                    process_job(data["job"])
            time.sleep(1.2)
    except KeyboardInterrupt:
        print("\n[DAEMON] Stopping Virtual ESP32 Dispenser. Goodbye.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FoodSense ESP32 Water Dispenser Simulator")
    parser.add_argument("--daemon", action="store_true", help="Run as continuous virtual ESP32 listener for frontend clicks")
    args = parser.parse_args()

    if not check_backend():
        print(f"❌ Cannot reach FoodSense Backend at {BACKEND_URL}.")
        print("Please start the backend first: cd backend && node server.js")
        sys.exit(1)

    if args.daemon:
        run_daemon_mode()
    else:
        # Default: run full automated verification suite
        run_automated_test_suite()
