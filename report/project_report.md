# FoodSense: Project Report & Presentation Guide

## 1. Problem Statement
Cafeterias in universities and colleges often face massive amounts of daily food waste due to inaccurate demand forecasting and standard, unoptimized portion sizes. This leads to severe economic losses and negative environmental impacts.

## 2. Proposed Solution
**FoodSense** is a predictive analytics platform that solves this problem. It uses Machine Learning to analyze historical food consumption data alongside real-time student dietary preferences to dynamically recommend optimal, personalized food portion sizes.

## 3. System Architecture & Tech Stack
The project follows a modern, scalable 3-tier microservice architecture:

### Frontend (UI)
- **Framework:** React.js (v19) built with Vite for an interactive Student Dashboard.
- **Key Libraries:** `react-router-dom` (routing), `recharts` (data visualization), `lucide-react` (icons), and `axios` (API requests).

### Backend (API)
- **Framework:** Node.js with Express.js (v5) for handling business logic and connecting services.
- **Key Libraries:** `mongoose` (MongoDB object modeling), `multer` (file uploads/CSV parsing), `cors`, and `dotenv`.

### Database
- **Database:** MongoDB for storing student profiles, meal history, and predictions.

### Machine Learning (AI)
- **Framework:** Python with FastAPI (using Uvicorn) for exposing the prediction endpoints.
- **Key Libraries:** `scikit-learn` (model training), `pandas` & `numpy` (data manipulation), and `joblib` (model serialization).

## 4. Data Flow & API Connectivity
The core functionality relies on seamless communication between the independent services via REST APIs. Here is the step-by-step flow of how the components are connected:

1. **User Action (Frontend):** The student opens the React frontend and clicks the "Predict Portion" button for a specific meal.
2. **Frontend to Backend (HTTP POST):** The React app uses Axios to send a JSON request containing the student's ID and meal selection to the Node.js backend API (e.g., `POST /api/predict`).
3. **Database Query (Backend -> MongoDB):** The Node.js backend connects to MongoDB to fetch the student's historical consumption data, dietary traits, and past meal history.
4. **Backend to ML Service (HTTP POST):** The Node.js server acts as a bridge. It compiles the student data into a specialized JSON payload and forwards it to the Python Machine Learning API (e.g., `POST http://127.0.0.1:8000/predict`).
5. **AI Inference (Python ML):** The Python FastAPI server receives the payload, loads the pre-trained Scikit-Learn model, and calculates the optimal predicted food quantity in grams.
6. **Response Cycle:** The Python ML API returns the predicted value back to the Node.js backend. The Node.js backend then formats this response and passes it back down to the React frontend.
7. **UI Update:** The React dashboard instantly updates the UI, displaying the personalized portion size recommendation to the student.

## 5. Key Features
- **Student Dashboard:** Allows students to view daily meals and request personalized portion recommendations.
- **AI-Powered Predictions:** Real-time ML inference that calculates exact consumption quantities (in grams).
- **Data Persistence:** Robust MongoDB integration for saving and tracking long-term data trends.

## 6. Advantages & Disadvantages

### Advantages
- **Eco-Friendly & Cost-Effective:** Directly reduces daily food waste and saves resources.
- **Personalized:** Tailors food portion recommendations to individual student needs and preferences.
- **Scalable Architecture:** Built with independent microservices, making it easy to maintain and scale.
- **Data-Driven:** Uses real historical data to drive intelligent, adaptable predictions.

### Disadvantages
- **Complex Setup:** Requires running three separate servers (Frontend, Backend, ML API) plus a database simultaneously.
- **Data Dependency:** The accuracy of AI predictions relies heavily on having clean, accurate historical consumption data.
- **Future Hardware Dependency:** Full automation may require physical IoT sensors, adding to deployment costs.

## 7. Future Scope
- **IoT Integration:** Integrating ESP32/Arduino hardware sensors in cafeterias for automated, real-time data collection of actual plate waste.
- **Mobile App:** Expanding the React web app into a mobile application for easier student access.

---

## 8. How to Run Step-by-Step (Without Error)

**Prerequisites:** You must have **Node.js**, **Python (with pip)**, and **MongoDB** installed and running on your system.

### Step A: Start the Python ML Service
1. Open a terminal and navigate to the ML folder: `cd d:\FoodSence\FoodSense\ml`
2. Start the ML API server: `.\venv\Scripts\uvicorn api:app --port 8000 --reload`
*(Leave this terminal running. It listens on http://127.0.0.1:8000)*

### Step B: Start the Node.js Backend
1. Open a **new** terminal and navigate to the backend folder: `cd d:\FoodSence\FoodSense\backend`
2. Start the backend server: `node server.js`
*(Leave this terminal running. It listens on http://localhost:5000)*

### Step C: Start the React Frontend
1. Open a **third new** terminal and navigate to the frontend folder: `cd d:\FoodSence\FoodSense\frontend`
2. Start the Vite development server: `npm run dev`
3. Open your browser and go to `http://localhost:5173` to view and interact with the dashboard.

### Step D (Optional): Run the IoT Hardware Simulator
1. Open a **fourth** terminal and navigate to the IoT folder: `cd d:\FoodSence\FoodSense\iot`
2. Run the dispenser simulation: `python iot_simulator.py`
