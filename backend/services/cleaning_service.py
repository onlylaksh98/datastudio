import pandas as pd
import numpy as np

def handle_missing(df, column, method):
    if method == 'remove':
        df = df.dropna(subset=[column])
    elif method == 'mean':
        df[column] = df[column].fillna(df[column].mean())
    elif method == 'median':
        df[column] = df[column].fillna(df[column].median())
    elif method == 'mode':
        df[column] = df[column].fillna(df[column].mode()[0])
    elif method == 'ffill':
        df[column] = df[column].ffill()
    elif method == 'bfill':
        df[column] = df[column].bfill()
    else:
        raise ValueError(f"Unknown missing value method: {method}")
    return df

def remove_duplicates(df):
    return df.drop_duplicates()

def convert_type(df, column, target_type):
    try:
        if target_type == 'int':
            df[column] = pd.to_numeric(df[column], errors='coerce').astype('Int64')
        elif target_type == 'float':
            df[column] = pd.to_numeric(df[column], errors='coerce').astype(float)
        elif target_type == 'str':
            df[column] = df[column].astype(str)
        elif target_type == 'bool':
            df[column] = df[column].astype(bool)
        elif target_type == 'datetime':
            df[column] = pd.to_datetime(df[column], errors='coerce')
        else:
            raise ValueError(f"Unknown target type: {target_type}")
    except Exception as e:
        raise ValueError(f"Conversion failed: {str(e)}")
    return df

def detect_outliers(df, column, method):
    if not pd.api.types.is_numeric_dtype(df[column]):
        raise ValueError(f"Column {column} is not numeric")
        
    if method == 'iqr':
        Q1 = df[column].quantile(0.25)
        Q3 = df[column].quantile(0.75)
        IQR = Q3 - Q1
        lower_bound = Q1 - 1.5 * IQR
        upper_bound = Q3 + 1.5 * IQR
        outliers = (df[column] < lower_bound) | (df[column] > upper_bound)
    elif method == 'zscore':
        mean = df[column].mean()
        std = df[column].std()
        if std == 0:
            outliers = pd.Series(False, index=df.index)
        else:
            z_scores = np.abs((df[column] - mean) / std)
            outliers = z_scores > 3
    else:
        raise ValueError(f"Unknown outlier method: {method}")
        
    indices = df[outliers].index.tolist()
    return {'count': len(indices), 'indices': indices}

def remove_outliers(df, column, method):
    outliers_info = detect_outliers(df, column, method)
    return df.drop(index=outliers_info['indices'])
