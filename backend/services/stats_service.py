import pandas as pd
import numpy as np
from utils.helpers import safe_json

def descriptive_stats(df, columns=None):
    if columns is None:
        columns = df.select_dtypes(include=[np.number]).columns.tolist()
    else:
        columns = [c for c in columns if pd.api.types.is_numeric_dtype(df[c])]
        
    stats = {}
    for col in columns:
        series = df[col].dropna()
        if len(series) == 0:
            continue
            
        mode_val = series.mode()
        stats[col] = {
            'mean': safe_json(series.mean()),
            'median': safe_json(series.median()),
            'mode': safe_json(mode_val.iloc[0]) if not mode_val.empty else None,
            'variance': safe_json(series.var()),
            'std': safe_json(series.std()),
            'min': safe_json(series.min()),
            'max': safe_json(series.max()),
            'q25': safe_json(series.quantile(0.25)),
            'q50': safe_json(series.quantile(0.50)),
            'q75': safe_json(series.quantile(0.75)),
            'skewness': safe_json(series.skew()),
            'kurtosis': safe_json(series.kurtosis())
        }
    return stats

def correlation_matrix(df, method='pearson'):
    num_df = df.select_dtypes(include=[np.number])
    if num_df.empty:
        return {}
        
    corr = num_df.corr(method=method)
    
    # Convert to nested dict
    result = {}
    for col1 in corr.columns:
        result[col1] = {}
        for col2 in corr.index:
            val = corr.loc[col1, col2]
            result[col1][col2] = safe_json(val) if pd.notna(val) else None
            
    return result

def distribution_analysis(df, column):
    if column not in df.columns:
        raise ValueError(f"Column {column} not found")
        
    series = df[column].dropna()
    is_num = pd.api.types.is_numeric_dtype(series)
    
    result = {
        'column': column,
        'type': 'numeric' if is_num else 'categorical',
        'count': len(series)
    }
    
    if is_num:
        # Histogram data
        counts, bins = np.histogram(series, bins='auto')
        result['histogram'] = {
            'bins': [safe_json(b) for b in bins],
            'counts': [safe_json(c) for c in counts]
        }
        
        # Box plot data
        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1
        lower_whisker = series[series >= q1 - 1.5 * iqr].min()
        upper_whisker = series[series <= q3 + 1.5 * iqr].max()
        outliers = series[(series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)].tolist()
        
        result['boxplot'] = {
            'q1': safe_json(q1),
            'median': safe_json(series.median()),
            'q3': safe_json(q3),
            'lower_whisker': safe_json(lower_whisker),
            'upper_whisker': safe_json(upper_whisker),
            'outliers': [safe_json(o) for o in outliers]
        }
        
        result['stats'] = {
            'mean': safe_json(series.mean()),
            'std': safe_json(series.std()),
            'min': safe_json(series.min()),
            'max': safe_json(series.max())
        }
    else:
        # Categorical distribution
        value_counts = series.value_counts()
        result['value_counts'] = {str(k): safe_json(v) for k, v in value_counts.items()}
        
    return result
