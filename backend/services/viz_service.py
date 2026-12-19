import pandas as pd
import numpy as np
import io
import base64
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
from utils.helpers import safe_json

def get_base64_image(fig):
    buf = io.BytesIO()
    fig.savefig(buf, format='png', bbox_inches='tight')
    buf.seek(0)
    img_str = base64.b64encode(buf.read()).decode('utf-8')
    plt.close(fig)
    return img_str

def generate_chart_data(df, chart_type, x_col, y_col, color_col=None, params=None):
    if params is None:
        params = {}
        
    if chart_type in ['bar', 'line', 'scatter', 'area']:
        if not x_col or not y_col:
            raise ValueError("x_col and y_col are required")
            
        data = df[[x_col, y_col]].copy()
        if color_col and color_col in df.columns:
            data[color_col] = df[color_col]
            
        data = data.dropna()
        
        # Limit data size for frontend performance
        max_points = params.get('max_points', 1000)
        if len(data) > max_points:
            data = data.sample(max_points, random_state=42)
            
        return {'data': data.to_dict(orient='records'), 'type': 'json'}
        
    elif chart_type == 'pie':
        if not x_col:
            raise ValueError("x_col is required for pie chart")
            
        counts = df[x_col].value_counts().reset_index()
        counts.columns = ['name', 'value']
        
        # Limit to top N slices to avoid clutter
        max_slices = params.get('max_slices', 10)
        if len(counts) > max_slices:
            top = counts.iloc[:max_slices-1]
            others = pd.DataFrame([{'name': 'Others', 'value': counts.iloc[max_slices-1:]['value'].sum()}])
            counts = pd.concat([top, others])
            
        return {'data': counts.to_dict(orient='records'), 'type': 'json'}
        
    elif chart_type == 'histogram':
        if not x_col:
            raise ValueError("x_col is required for histogram")
            
        data = df[x_col].dropna()
        bins_count = params.get('bins', 'auto')
        counts, bins = np.histogram(data, bins=bins_count)
        
        result = []
        for i in range(len(counts)):
            result.append({
                'bin_start': safe_json(bins[i]),
                'bin_end': safe_json(bins[i+1]),
                'count': safe_json(counts[i])
            })
            
        return {'data': result, 'type': 'json'}
        
    elif chart_type == 'box':
        if not y_col:
            raise ValueError("y_col is required for box plot")
            
        result = []
        
        if x_col:
            # Group by x_col
            grouped = df.groupby(x_col)[y_col]
            for name, group in grouped:
                group = group.dropna()
                if len(group) == 0: continue
                q1 = group.quantile(0.25)
                median = group.median()
                q3 = group.quantile(0.75)
                iqr = q3 - q1
                result.append({
                    'name': str(name),
                    'q1': safe_json(q1),
                    'median': safe_json(median),
                    'q3': safe_json(q3),
                    'min': safe_json(group[group >= q1 - 1.5 * iqr].min()),
                    'max': safe_json(group[group <= q3 + 1.5 * iqr].max())
                })
        else:
            group = df[y_col].dropna()
            q1 = group.quantile(0.25)
            median = group.median()
            q3 = group.quantile(0.75)
            iqr = q3 - q1
            result.append({
                'name': y_col,
                'q1': safe_json(q1),
                'median': safe_json(median),
                'q3': safe_json(q3),
                'min': safe_json(group[group >= q1 - 1.5 * iqr].min()),
                'max': safe_json(group[group <= q3 + 1.5 * iqr].max())
            })
            
        return {'data': result, 'type': 'json'}
        
    elif chart_type == 'heatmap':
        fig, ax = plt.subplots(figsize=(10, 8))
        num_df = df.select_dtypes(include=[np.number])
        if num_df.empty:
            raise ValueError("No numeric columns for heatmap")
        sns.heatmap(num_df.corr(), annot=True, cmap='coolwarm', ax=ax, fmt='.2f')
        return {'data': get_base64_image(fig), 'type': 'base64'}
        
    elif chart_type == 'pairplot':
        num_cols = params.get('columns', df.select_dtypes(include=[np.number]).columns.tolist()[:4])
        plot_df = df[num_cols].copy()
        if color_col and color_col in df.columns:
            plot_df[color_col] = df[color_col]
            fig = sns.pairplot(plot_df, hue=color_col).fig
        else:
            fig = sns.pairplot(plot_df).fig
        return {'data': get_base64_image(fig), 'type': 'base64'}
        
    elif chart_type == 'violin':
        if not y_col:
            raise ValueError("y_col is required for violin plot")
        fig, ax = plt.subplots(figsize=(10, 6))
        if x_col:
            sns.violinplot(data=df, x=x_col, y=y_col, hue=color_col, ax=ax)
        else:
            sns.violinplot(data=df, y=y_col, ax=ax)
        return {'data': get_base64_image(fig), 'type': 'base64'}
        
    elif chart_type == 'distribution':
        if not x_col:
            raise ValueError("x_col is required for distribution plot")
        fig, ax = plt.subplots(figsize=(10, 6))
        sns.histplot(data=df, x=x_col, hue=color_col, kde=True, ax=ax)
        return {'data': get_base64_image(fig), 'type': 'base64'}
        
    else:
        raise ValueError(f"Unknown chart type: {chart_type}")
