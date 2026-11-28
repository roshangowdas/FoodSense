"""
Production-style prediction module for FoodSense.

This module provides a robust predictor class that:
- Loads the trained model, encoder, and feature names exactly once upon initialization.
- Validates incoming raw input against the expected schema.
- Normalizes and preprocesses the raw input identically to the training pipeline.
- Generates a non-negative predicted consumption quantity.
"""
import pandas as pd
import numpy as np
import os
import joblib

class DemandPredictor:
    def __init__(self, models_dir=None):
        """
        Initializes the predictor by loading the serialized model and preprocessing objects.
        This prevents reloading these assets on every prediction request, keeping inference fast.
        """
        if models_dir is None:
            models_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models')
        self.models_dir = models_dir
        self.model_path = os.path.join(models_dir, 'consumption_model.joblib')
        self.encoder_path = os.path.join(models_dir, 'encoder.joblib')
        self.features_path = os.path.join(models_dir, 'feature_names.joblib')
        
        if not os.path.exists(self.model_path) or not os.path.exists(self.encoder_path):
            raise FileNotFoundError("Model or encoder not found. Please train the model first.")
            
        self.model = joblib.load(self.model_path)
        self.encoder = joblib.load(self.encoder_path)
        self.feature_names = joblib.load(self.features_path)
        
        self.categorical_cols = ['Department', 'Food_Preference', 'Meal', 'Food']
        self.required_raw_cols = ['Department', 'Batch_Year', 'Food_Preference', 'Date', 'Meal', 'Food']

    def predict(self, student_meal_record: dict) -> float:
        """
        Predicts the required food quantity for a given student and meal combination.
        
        Args:
            student_meal_record (dict): A dictionary representing the raw meal request.
                Must contain: 'Department', 'Batch_Year', 'Food_Preference', 'Date', 'Meal', 'Food'
                
        Returns:
            float: The predicted quantity consumed in grams (guaranteed >= 0).
        """
        # 1. Validate Input
        for col in self.required_raw_cols:
            if col not in student_meal_record:
                raise ValueError(f"Missing required feature: '{col}'")
                
        # 2. Convert input to DataFrame (for a single record)
        df = pd.DataFrame([student_meal_record])
        
        # 3. Apply Normalization (identical to preprocessing.py)
        df['Department'] = df['Department'].astype(str).str.strip().str.upper()
        df['Food_Preference'] = df['Food_Preference'].astype(str).str.strip().str.title()
        df['Meal'] = df['Meal'].astype(str).str.strip().str.title()
        df['Food'] = df['Food'].astype(str).str.strip().str.title()
            
        # 4. Apply Date Feature Engineering
        df['Date'] = pd.to_datetime(df['Date'])
        df['DayOfWeek'] = df['Date'].dt.dayofweek
        df['Month'] = df['Date'].dt.month
        df['IsWeekend'] = df['DayOfWeek'].apply(lambda x: 1 if x >= 5 else 0)
        df = df.drop(columns=['Date']) # Drop raw date after extraction
            
        # 5. Categorical Encoding
        encoded_cats = self.encoder.transform(df[self.categorical_cols])
        encoded_feature_names = self.encoder.get_feature_names_out(self.categorical_cols)
        encoded_df = pd.DataFrame(encoded_cats, columns=encoded_feature_names, index=df.index)
        
        df_numeric = df.drop(columns=self.categorical_cols)
        X = pd.concat([df_numeric, encoded_df], axis=1)
        
        # Ensure exact column match with training features (adds missing OHE columns with 0)
        X = X.reindex(columns=self.feature_names, fill_value=0)
        
        # 6. Predict Quantity
        prediction = self.model.predict(X)[0]
        
        # 7. Prevent impossible negative quantities
        clean_prediction = float(max(0.0, prediction))
        
        return clean_prediction

def get_student_history(usn, raw_data_path):
    """
    Demonstrates how a backend controller retrieves a real student record 
    to prepare features for the ML model.
    """
    df = pd.read_csv(raw_data_path)
    student_records = df[df['USN'] == usn]
    if student_records.empty:
        raise ValueError(f"No history found for USN: {usn}")
    
    # Retrieve an actual record to simulate a real request
    sample_record = student_records.iloc[0].to_dict()
    
    # The USN -> Features mapping step
    required_features = {
        'Department': sample_record['Department'],
        'Batch_Year': sample_record['Batch_Year'],
        'Food_Preference': sample_record['Food_Preference'],
        'Date': sample_record['Date'],
        'Meal': sample_record['Meal'],
        'Food': sample_record['Food']
    }
    
    actual_consumed = sample_record['Quantity_Consumed_g']
    
    return required_features, actual_consumed


if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.abspath(__file__))
    mod_dir = os.path.join(current_dir, 'models')
    raw_path = os.path.abspath(os.path.join(current_dir, '..', 'data', 'foodsense_student_meal_data_4weeks_500students.csv'))
    
    print("--- FoodSense Production Prediction Test ---")
    try:
        # Load the predictor once (Simulation of server startup)
        predictor = DemandPredictor(models_dir=mod_dir)
        print("Predictor loaded successfully.")
        
        # Retrieve actual history for an example student (Simulation of API Request)
        test_usn = '1NC23CS001'
        print(f"\nRetrieving student profile/history for USN: {test_usn} ...")
        raw_features, actual_qty = get_student_history(test_usn, raw_path)
        
        print("\nPrepared Input Features for Model:")
        for k, v in raw_features.items():
            print(f" - {k}: {v}")
            
        # Run Prediction (Simulation of ML Microservice processing)
        predicted_qty = predictor.predict(raw_features)
        
        print("\n--- Results ---")
        print(f"Predicted Consumption : {predicted_qty:.2f} g")
        print(f"Actual Consumption    : {actual_qty:.2f} g")
        print(f"Prediction Error      : {abs(predicted_qty - actual_qty):.2f} g")
        
    except Exception as e:
        print(f"Prediction Error: {e}")
