from flask import Blueprint
import numpy as np
import pandas as pd
from services.data_service import data_service
from services.stats_service import descriptive_stats, correlation_matrix
from services.cleaning_service import detect_outliers
from utils.helpers import make_response, validate_dataset_loaded

auto_bp = Blueprint('auto_analysis', __name__, url_prefix='/api')

@auto_bp.route('/auto-analyze', methods=['POST'])
def auto_analyze():
    try:
        validate_dataset_loaded(data_service)
        df = data_service.get_df()
        
        # 1. Summary
        summary = data_service.get_summary()
        
        # 2. Stats & Correlations
        stats = descriptive_stats(df)
        correlations = correlation_matrix(df)
        
        # 3. Detect Outliers (using IQR for all numeric columns)
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        outlier_info = {}
        for col in num_cols:
            info = detect_outliers(df, col, 'iqr')
            if info['count'] > 0:
                outlier_info[col] = info['count']
                
        # 4. Generate Insights
        insights = []
        
        # Missing values insight
        missing_counts = df.isnull().sum()
        cols_with_missing = missing_counts[missing_counts > 0]
        if not cols_with_missing.empty:
            for col, count in cols_with_missing.items():
                pct = (count / len(df)) * 100
                insights.append(f"Column '{col}' has {count} missing values ({pct:.1f}%).")
        else:
            insights.append("Good news! The dataset has no missing values.")
            
        # Duplicates insight
        if summary['duplicates'] > 0:
            insights.append(f"Found {summary['duplicates']} duplicate rows.")
            
        # Outliers insight
        if outlier_info:
            for col, count in outlier_info.items():
                pct = (count / len(df)) * 100
                if pct > 5: # Only flag if more than 5%
                    insights.append(f"Column '{col}' has {count} potential outliers ({pct:.1f}%).")
                    
        # Correlation insight
        high_corr = []
        for col1, row in correlations.items():
            for col2, val in row.items():
                if col1 < col2 and val is not None and abs(val) > 0.7:
                    high_corr.append((col1, col2, val))
                    
        for col1, col2, val in high_corr:
            rel = "strong positive" if val > 0 else "strong negative"
            insights.append(f"There is a {rel} correlation ({val:.2f}) between '{col1}' and '{col2}'.")
            
        # Target variable check
        potential_targets = []
        for col in df.columns:
            n_unique = df[col].nunique()
            # If 2 classes, might be binary classification target
            if n_unique == 2:
                val_counts = df[col].value_counts(normalize=True) * 100
                majority = val_counts.max()
                balance = "imbalanced" if majority > 80 else "relatively balanced"
                insights.append(f"Column '{col}' is binary and {balance} (majority class is {majority:.1f}%). Could be a classification target.")
            elif n_unique < 15 and not pd.api.types.is_numeric_dtype(df[col]):
                insights.append(f"Column '{col}' has {n_unique} categories. Consider one-hot encoding for modeling.")
                
        # Boolean suggestions
        for col in df.columns:
            if df[col].nunique() == 2 and not pd.api.types.is_bool_dtype(df[col]):
                insights.append(f"Column '{col}' only has 2 unique values. Consider converting to boolean.")
                
        return make_response(True, data={
            'summary': summary,
            'insights': insights,
            'stats': stats,
            'correlations': correlations,
            'outlier_info': outlier_info
        })
        
    except Exception as e:
        return make_response(False, error=str(e))
