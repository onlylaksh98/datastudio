import os
import json
import requests
import pandas as pd
import numpy as np

def get_api_key():
    """Load API key from environment or .env file."""
    key = os.environ.get('GOOGLE_API_KEY')
    if not key or key == 'YOUR_GOOGLE_GEMINI_API_KEY_HERE':
        env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
        if os.path.exists(env_path):
            with open(env_path, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line.startswith('GOOGLE_API_KEY='):
                        val = line.split('=', 1)[1].strip()
                        if val and val != 'YOUR_GOOGLE_GEMINI_API_KEY_HERE':
                            key = val
                            os.environ['GOOGLE_API_KEY'] = val
                            break
    return key

def set_api_key(new_key):
    """Save API key to environment and .env file."""
    new_key = new_key.strip()
    os.environ['GOOGLE_API_KEY'] = new_key
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
    with open(env_path, 'w', encoding='utf-8') as f:
        f.write(f"# Google Gemini API Key\nGOOGLE_API_KEY={new_key}\n")
    return True

def get_key_status():
    """Get current status of the configured Gemini API key."""
    key = get_api_key()
    if not key or key == 'YOUR_GOOGLE_GEMINI_API_KEY_HERE':
        return {
            'configured': False,
            'valid_format': False,
            'masked': '',
            'message': 'API key not configured'
        }
    valid, err = validate_api_key(key)
    masked = f"{key[:6]}...{key[-4:]}" if len(key) >= 10 else "***"
    return {
        'configured': True,
        'valid_format': valid,
        'masked': masked,
        'message': 'API key format valid' if valid else err
    }

def validate_api_key(api_key):
    """Validate API key."""
    if not api_key:
        return False, "No API key found"
    api_key = api_key.strip()
    if len(api_key) < 20:
        return False, "API key too short. Please check your key from https://aistudio.google.com/apikey"
    return True, ""

def build_data_summary(df, max_sample_rows=5):
    """Build a concise text summary of the dataframe for the AI prompt."""
    lines = []
    lines.append(f"Dataset: {df.shape[0]} rows x {df.shape[1]} columns")
    lines.append(f"Columns: {', '.join(df.columns.tolist())}")
    lines.append(f"Data types: {dict(df.dtypes.astype(str))}")
    
    missing = df.isnull().sum()
    cols_with_missing = missing[missing > 0]
    if not cols_with_missing.empty:
        lines.append(f"Missing values: {dict(cols_with_missing)}")
    else:
        lines.append("Missing values: None")
    
    lines.append(f"Duplicates: {df.duplicated().sum()}")
    
    num_df = df.select_dtypes(include=[np.number])
    if not num_df.empty:
        desc = num_df.describe().round(3).to_dict()
        lines.append(f"Numerical summary: {json.dumps(desc, default=str)}")
    
    cat_df = df.select_dtypes(exclude=[np.number])
    if not cat_df.empty:
        for col in cat_df.columns[:5]:
            vc = df[col].value_counts().head(5)
            lines.append(f"Top values for '{col}': {dict(vc)}")
    
    sample = df.head(max_sample_rows).to_dict(orient='records')
    lines.append(f"Sample data (first {max_sample_rows} rows): {json.dumps(sample, default=str)}")
    
    return "\n".join(lines)

def ask_gemini(df, question=None):
    """Send dataset context and a question to Google Gemini API."""
    api_key = get_api_key()
    
    if not api_key:
        return {
            "error": "Google API key not configured. Add your API key in Settings or backend/.env.",
            "success": False
        }
    
    valid, key_error = validate_api_key(api_key)
    if not valid:
        return {"error": key_error, "success": False}
    
    data_summary = build_data_summary(df)
    
    if question:
        prompt = f"""You are an expert data scientist assistant. Analyze the following dataset and answer the user's question.

DATASET INFORMATION:
{data_summary}

USER QUESTION: {question}

Provide a clear, detailed, and actionable answer. Use numbers and specific column names from the data.
If relevant, suggest what visualizations, cleaning steps, or ML models might be appropriate.
Format your response in clear paragraphs with bullet points where helpful."""
    else:
        prompt = f"""You are an expert data scientist assistant. Analyze the following dataset and provide comprehensive insights.

DATASET INFORMATION:
{data_summary}

Please provide:
1. **Dataset Overview** - What this dataset appears to contain and its quality assessment
2. **Key Patterns** - Notable patterns, distributions, or relationships in the data
3. **Data Quality Issues** - Missing values, potential outliers, data type issues to address
4. **Recommended Analysis** - Suggested statistical analyses and visualizations
5. **ML Readiness** - Whether the data is suitable for machine learning, potential target variables, and recommended models
6. **Actionable Recommendations** - Specific next steps for the data analyst

Be specific and reference actual column names and values from the data."""
    
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 2048,
        }
    }
    
    # Supported Gemini models in order of priority (fastest verified first)
    attempts = [
        ("v1beta", "gemini-3.5-flash-lite"),
        ("v1beta", "gemini-flash-lite-latest"),
        ("v1beta", "gemini-3.6-flash"),
        ("v1beta", "gemini-3.5-flash"),
        ("v1beta", "gemini-3.7-flash"),
        ("v1beta", "gemini-3.8-flash"),
        ("v1beta", "gemini-flash-latest"),
        ("v1beta", "gemini-pro-latest"),
    ]
    
    last_error = ""
    auth_error = ""
    
    for api_ver, model in attempts:
        url = f"https://generativelanguage.googleapis.com/{api_ver}/models/{model}:generateContent?key={api_key}"
        headers = {"Content-Type": "application/json"}
        
        try:
            response = requests.post(url, headers=headers, json=payload, timeout=45)
            
            if response.status_code == 200:
                result = response.json()
                if "candidates" in result and len(result["candidates"]) > 0:
                    candidate = result["candidates"][0]
                    parts = candidate.get("content", {}).get("parts", [])
                    text_parts = [
                        p.get("text", "")
                        for p in parts
                        if isinstance(p, dict) and p.get("text") and not p.get("thought")
                    ]
                    text = "\n".join(text_parts).strip()
                    if not text and parts:
                        text = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")).strip()
                    if text:
                        return {"response": text, "success": True, "model": model}
                last_error = "Empty response from model"
                continue
            
            try:
                err = response.json()
                error_msg = err.get("error", {}).get("message", str(response.status_code))
                
                if response.status_code == 404:
                    last_error = f"Model {model} not found: {error_msg}"
                    continue
                
                if response.status_code in [401, 403]:
                    auth_error = error_msg
                    last_error = error_msg
                    continue
                    
                if response.status_code == 429:
                    return {
                        "error": "API rate limit reached. Please wait a moment and try again.",
                        "success": False
                    }
                
                last_error = error_msg
                continue
                
            except Exception:
                last_error = f"HTTP {response.status_code}"
                continue
                
        except requests.exceptions.Timeout:
            last_error = "Request timed out"
            continue
        except requests.exceptions.ConnectionError:
            return {
                "error": "Cannot connect to Gemini API. Check your internet connection.",
                "success": False
            }
        except Exception as e:
            last_error = str(e)
            continue
    
    if auth_error:
        return {
            "error": f"Gemini API authentication failed: {auth_error}. Please check your API key.",
            "success": False
        }
    
    return {
        "error": f"Gemini API error: {last_error}",
        "success": False
    }
