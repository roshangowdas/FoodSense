"""
Training script for FoodSense ML Module.

This script loads the preprocessed dataset, trains and compares Linear Regression 
and Random Forest Regressor models to predict 'Quantity_Consumed_g'.
It calculates MAE, RMSE, and R2 scores, and saves the better performing model.
"""

import pandas as pd
import numpy as np
import os
import joblib
import json
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

def train_and_evaluate(preprocessed_data_path, models_dir):
    print("Starting training and evaluation process...")
    
    # 1. Load Data
    df = pd.read_csv(preprocessed_data_path)
    
    # 2. Split Features and Target
    target_col = 'Target_Quantity_Consumed_g'
    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not found in the dataset.")
        
    X = df.drop(columns=[target_col])
    y = df[target_col]
    
    # Save feature names for reproducibility/inference validation
    feature_names = X.columns.tolist()
    os.makedirs(models_dir, exist_ok=True)
    joblib.dump(feature_names, os.path.join(models_dir, 'feature_names.joblib'))
    
    # 3. Train/Test Split (Reproducible)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    results = {}

    # --- MODEL 1: Linear Regression ---
    print("Training Linear Regression...")
    lr_model = LinearRegression()
    lr_model.fit(X_train, y_train)
    
    lr_preds = lr_model.predict(X_test)
    lr_mae = mean_absolute_error(y_test, lr_preds)
    lr_rmse = np.sqrt(mean_squared_error(y_test, lr_preds))
    lr_r2 = r2_score(y_test, lr_preds)
    
    results['Linear Regression'] = {
        'MAE': lr_mae,
        'RMSE': lr_rmse,
        'R2': lr_r2,
        'model': lr_model
    }

    # --- MODEL 2: Random Forest Regressor ---
    print("Training Random Forest Regressor...")
    rf_model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
    rf_model.fit(X_train, y_train)
    
    rf_preds = rf_model.predict(X_test)
    rf_mae = mean_absolute_error(y_test, rf_preds)
    rf_rmse = np.sqrt(mean_squared_error(y_test, rf_preds))
    rf_r2 = r2_score(y_test, rf_preds)
    
    results['Random Forest Regressor'] = {
        'MAE': rf_mae,
        'RMSE': rf_rmse,
        'R2': rf_r2,
        'model': rf_model
    }
    
    # --- Compare and Select Best Model ---
    # We select the best model based on the highest R2 score (or lowest MAE/RMSE)
    best_model_name = None
    best_r2 = -float('inf')
    
    output_metrics = {}
    
    for name, metrics in results.items():
        output_metrics[name] = {
            'MAE': float(metrics['MAE']),
            'RMSE': float(metrics['RMSE']),
            'R2': float(metrics['R2'])
        }
        if metrics['R2'] > best_r2:
            best_r2 = metrics['R2']
            best_model_name = name
            
    print(f"\nBest Model selected: {best_model_name}")
    
    # 6. Save the Best Model
    best_model = results[best_model_name]['model']
    model_path = os.path.join(models_dir, 'consumption_model.joblib')
    joblib.dump(best_model, model_path)
    
    # Print metrics to stdout as JSON so the assistant can read them
    final_output = {
        'metrics': output_metrics,
        'best_model': best_model_name,
        'saved_model_path': model_path,
        'saved_features_path': os.path.join(models_dir, 'feature_names.joblib')
    }
    
    print("\n--- FINAL METRICS JSON ---")
    print(json.dumps(final_output, indent=2))

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(current_dir, 'dataset', 'preprocessed_data.csv')
    mod_dir = os.path.join(current_dir, 'models')
    
    train_and_evaluate(data_path, mod_dir)
