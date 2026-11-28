"""
Preprocessing script for FoodSense ML Module.

Decisions Documented:
1. Missing Values: Dropped any rows with missing values (none expected based on EDA).
2. Duplicates: Dropped to prevent data leakage during training.
3. Normalization: Standardized string cases (title/upper) and stripped whitespace to unify categories.
4. Date Handling: Converted to datetime and extracted 'DayOfWeek', 'Month', and 'IsWeekend' for temporal patterns.
5. Invalid Quantities: Filtered out negative quantities to ensure data integrity.
6. Target Variable: Chose 'Quantity_Consumed_g' to predict demand.
7. Feature Dropping: Dropped 'Record_ID', 'Name', 'USN', and 'Date' for generalization. Dropped 'Waste_Quantity_g' and 'Quantity_Prepared_g' to prevent data leakage (since we are predicting consumption demand).
8. Encoding: Used OneHotEncoder for nominal categoricals and saved the fitted encoder for inference.
"""

import pandas as pd
import numpy as np
import os
import joblib
from sklearn.preprocessing import OneHotEncoder

def preprocess_data(raw_data_path, output_dir, models_dir):
    print("Starting preprocessing...")
    
    # 1. Load Data
    df = pd.read_csv(raw_data_path)
    initial_shape = df.shape
    print(f"Loaded dataset with shape: {initial_shape}")
    
    # 2. Missing Values
    df = df.dropna()
    print(f"Dropped missing values. Rows remaining: {len(df)}")
    
    # 3. Handle Duplicates
    df = df.drop_duplicates()
    print(f"Dropped duplicates. Rows remaining: {len(df)}")
    
    # 4. Normalization
    df['USN'] = df['USN'].str.strip().str.upper()
    df['Name'] = df['Name'].str.strip().str.title()
    df['Department'] = df['Department'].str.strip().str.upper()
    df['Food_Preference'] = df['Food_Preference'].str.strip().str.title()
    df['Meal'] = df['Meal'].str.strip().str.title()
    df['Food'] = df['Food'].str.strip().str.title()
    
    # 5. Date Conversion and Feature Engineering
    df['Date'] = pd.to_datetime(df['Date'])
    # Re-check missing after date coercion
    df = df.dropna(subset=['Date'])
    print(f"Parsed dates. Rows remaining: {len(df)}")
    
    df['DayOfWeek'] = df['Date'].dt.dayofweek
    df['Month'] = df['Date'].dt.month
    df['IsWeekend'] = df['DayOfWeek'].apply(lambda x: 1 if x >= 5 else 0)
    print("Extracted Date features.")
    
    # 6. Validate Quantities
    valid_mask = (df['Quantity_Prepared_g'] >= 0) & \
                 (df['Quantity_Consumed_g'] >= 0) & \
                 (df['Waste_Quantity_g'] >= 0)
    df = df[valid_mask]
    print(f"Filtered invalid quantities. Rows remaining: {len(df)}")
    
    # 7. Target Preparation
    # Predicting 'Quantity_Consumed_g' (Demand). 
    # To predict this, we don't know Prepared or Wasted yet.
    target_col = 'Quantity_Consumed_g'
    y = df[target_col]
    
    # Features to drop
    cols_to_drop = [
        'Record_ID', 'USN', 'Name', 'Date', 'Day', # Drop identifiers and raw Date/Day
        'Quantity_Prepared_g', 'Waste_Quantity_g', 'Quantity_Consumed_g', # Drop target & leakers
        'Meal_Taken' # All are 'Yes', no variance
    ]
    X = df.drop(columns=cols_to_drop)
    print(f"Selected features: {X.columns.tolist()}")
    
    # 8. Categorical Encoding
    categorical_cols = ['Department', 'Food_Preference', 'Meal', 'Food']
    encoder = OneHotEncoder(sparse_output=False, handle_unknown='ignore')
    
    # Fit and transform categorical columns
    encoded_cats = encoder.fit_transform(X[categorical_cols])
    encoded_feature_names = encoder.get_feature_names_out(categorical_cols)
    
    # Create DataFrame from encoded features
    encoded_df = pd.DataFrame(encoded_cats, columns=encoded_feature_names, index=X.index)
    
    # Drop original categorical columns and concatenate encoded ones
    X_numeric = X.drop(columns=categorical_cols)
    X_processed = pd.concat([X_numeric, encoded_df], axis=1)
    
    # Save the encoder for inference
    os.makedirs(models_dir, exist_ok=True)
    encoder_path = os.path.join(models_dir, 'encoder.joblib')
    joblib.dump(encoder, encoder_path)
    print(f"Saved OneHotEncoder to {encoder_path}")
    
    # 9. Export
    os.makedirs(output_dir, exist_ok=True)
    
    # Save processed features and target
    X_processed['Target_Quantity_Consumed_g'] = y
    output_path = os.path.join(output_dir, 'preprocessed_data.csv')
    X_processed.to_csv(output_path, index=False)
    print(f"Preprocessing complete. Saved processed data to {output_path}")

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.abspath(__file__))
    raw_path = os.path.abspath(os.path.join(current_dir, '..', 'data', 'foodsense_student_meal_data_4weeks_500students.csv'))
    out_dir = os.path.join(current_dir, 'dataset')
    mod_dir = os.path.join(current_dir, 'models')
    preprocess_data(raw_path, out_dir, mod_dir)
