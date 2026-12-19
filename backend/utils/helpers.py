import numpy as np
import pandas as pd
from flask import jsonify

def make_response(success, data=None, error=None):
    response = {"success": success}
    if data is not None:
        response["data"] = data
    if error is not None:
        response["error"] = str(error)
    return jsonify(response)

def validate_dataset_loaded(data_service):
    if data_service.current_df is None:
        raise ValueError("No dataset loaded.")

def safe_json(obj):
    """Convert numpy/pandas types to JSON-safe Python types. Compatible with NumPy 1.x and 2.x."""
    # Handle numpy integer types
    if isinstance(obj, np.integer):
        return int(obj)
    # Handle numpy floating types
    elif isinstance(obj, np.floating):
        if np.isnan(obj) or np.isinf(obj):
            return None
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, np.bool_):
        return bool(obj)
    elif isinstance(obj, (pd.Timestamp,)):
        return str(obj)
    elif pd.isna(obj):
        return None
    return obj

def get_column_info(df, col):
    dtype = str(df[col].dtype)
    missing = int(df[col].isnull().sum())
    unique = int(df[col].nunique())
    
    info = {
        "name": col,
        "dtype": dtype,
        "missing": missing,
        "unique": unique
    }
    
    if pd.api.types.is_numeric_dtype(df[col]):
        info["mean"] = safe_json(df[col].mean())
        info["median"] = safe_json(df[col].median())
        info["min"] = safe_json(df[col].min())
        info["max"] = safe_json(df[col].max())
        info["std"] = safe_json(df[col].std())
        
    return info
