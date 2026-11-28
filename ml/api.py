"""
FastAPI Microservice for FoodSense Prediction.

This API exposes the trained ML model for predicting student food demand.
"""
import os
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional
from predict import DemandPredictor

from contextlib import asynccontextmanager

MODELS_DIR = os.getenv("MODELS_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "models"))

# Global predictor instance to load model once when service starts
predictor = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global predictor
    try:
        abs_models_dir = os.path.abspath(MODELS_DIR)
        print(f"Loading ML models from {abs_models_dir}...")
        predictor = DemandPredictor(models_dir=abs_models_dir)
        print("ML models loaded successfully.")
    except Exception as e:
        print(f"Failed to load ML models: {e}")
    yield

app = FastAPI(
    title="FoodSense ML API",
    description="API for predicting food quantity demand using the trained ML model.",
    version="1.0.0",
    lifespan=lifespan
)

class PredictionRequest(BaseModel):
    # Required features mapping to raw data structure
    Department: str = Field(..., description="Student Department (e.g., CS, EC)")
    Batch_Year: int = Field(..., description="Student Batch Year (e.g., 2023)")
    Food_Preference: str = Field(..., description="Dietary Preference (e.g., Veg, Non-Veg)")
    Date: str = Field(..., description="Date of the meal (e.g., 2026-08-03)")
    Meal: str = Field(..., description="Type of meal (e.g., Morning, Afternoon, Night)")
    Food: str = Field(..., description="Specific food item (e.g., White Rice, Sambar)")

class PredictionResponse(BaseModel):
    predictedQuantity: float

@app.post("/predict", response_model=PredictionResponse, status_code=status.HTTP_200_OK)
async def predict_demand(request: PredictionRequest):
    """
    Predicts the required food quantity for a specific student and meal.
    """
    if not predictor:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML Model is currently unavailable or failed to load."
        )
        
    try:
        # Convert Pydantic model to dictionary for the predictor
        input_data = request.model_dump() if hasattr(request, "model_dump") else request.dict()
        
        # Predict using the DemandPredictor
        predicted_qty = predictor.predict(input_data)
        
        # Ensure it returns a rounded number for practicality
        return PredictionResponse(predictedQuantity=round(predicted_qty, 2))
        
    except ValueError as ve:
        # Catch input validation errors from the predictor (e.g. unknown categories/missing fields)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid input data: {str(ve)}"
        )
    except Exception as e:
        # Catch unforeseen prediction pipeline errors
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal prediction error: {str(e)}"
        )

@app.get("/health")
async def health_check():
    """Simple health check endpoint."""
    return {"status": "ok", "model_loaded": predictor is not None}
