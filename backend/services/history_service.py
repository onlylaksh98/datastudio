import os
import json
import secrets
from datetime import datetime
import pandas as pd
from services.mongo_service import mongo_service

HISTORY_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dataset_history.json')
UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'uploads')

os.makedirs(UPLOADS_DIR, exist_ok=True)

def _load_history():
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, 'r') as f:
                return json.load(f)
        except Exception:
            return []
    return []

def _save_history(records):
    with open(HISTORY_FILE, 'w') as f:
        json.dump(records, f, indent=2, default=str)

def _format_bytes(size_bytes):
    if not size_bytes or size_bytes <= 0:
        return "0 B"
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.1f} TB"

def record_uploaded_dataset(filename, file_storage, user_info, summary):
    """Save an uploaded file to disk and log it in dataset history."""
    ds_id = f"ds_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{secrets.token_hex(4)}"
    safe_filename = "".join(c for c in filename if c.isalnum() or c in "._- ").strip() or "dataset.csv"
    saved_filename = f"{ds_id}_{safe_filename}"
    saved_path = os.path.join(UPLOADS_DIR, saved_filename)
    
    # Save the file content
    file_storage.seek(0)
    file_storage.save(saved_path)
    file_storage.seek(0)
    
    file_size_bytes = os.path.getsize(saved_path) if os.path.exists(saved_path) else 0
    
    record = {
        'id': ds_id,
        'filename': filename,
        'saved_filename': saved_filename,
        'file_path': saved_path,
        'source': 'upload',
        'uploaded_by': {
            'email': user_info.get('email', 'guest@datasci.local') if user_info else 'guest@datasci.local',
            'name': user_info.get('name', 'Anonymous User') if user_info else 'Anonymous User',
            'role': user_info.get('role', 'user') if user_info else 'guest'
        },
        'timestamp': datetime.now().isoformat(),
        'rows': summary.get('rows', 0) if summary else 0,
        'columns': summary.get('columns', 0) if summary else 0,
        'missing_values': summary.get('missing_values', 0) if summary else 0,
        'duplicates': summary.get('duplicates', 0) if summary else 0,
        'file_size_bytes': file_size_bytes,
        'file_size_formatted': _format_bytes(file_size_bytes),
        'column_names': summary.get('column_names', []) if summary else []
    }
    
    # Save to MongoDB and local JSON fallback
    mongo_service.save_dataset_history(record)
    return record

def record_sample_dataset(dataset_name, df, user_info, summary):
    """Save a sample dataset to disk and log it in dataset history."""
    ds_id = f"sample_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{secrets.token_hex(4)}"
    saved_filename = f"{ds_id}_{dataset_name}.csv"
    saved_path = os.path.join(UPLOADS_DIR, saved_filename)
    
    df.to_csv(saved_path, index=False)
    file_size_bytes = os.path.getsize(saved_path) if os.path.exists(saved_path) else 0
    
    record = {
        'id': ds_id,
        'filename': f"{dataset_name}.csv",
        'saved_filename': saved_filename,
        'file_path': saved_path,
        'source': 'sample',
        'uploaded_by': {
            'email': user_info.get('email', 'system@datasci.local') if user_info else 'system@datasci.local',
            'name': user_info.get('name', 'Sample Loader') if user_info else 'Sample Loader',
            'role': user_info.get('role', 'user') if user_info else 'system'
        },
        'timestamp': datetime.now().isoformat(),
        'rows': summary.get('rows', 0) if summary else 0,
        'columns': summary.get('columns', 0) if summary else 0,
        'missing_values': summary.get('missing_values', 0) if summary else 0,
        'duplicates': summary.get('duplicates', 0) if summary else 0,
        'file_size_bytes': file_size_bytes,
        'file_size_formatted': _format_bytes(file_size_bytes),
        'column_names': summary.get('column_names', []) if summary else []
    }
    
    # Save to MongoDB and local JSON fallback
    mongo_service.save_dataset_history(record)
    return record

def get_all_dataset_history():
    """Return all dataset history records from MongoDB or local fallback, newest first."""
    return mongo_service.get_all_dataset_history()

def load_dataset_from_history(dataset_id, data_service):
    """Load a dataset from history by id into data_service."""
    history = get_all_dataset_history()
    record = next((r for r in history if r['id'] == dataset_id), None)
    if not record:
        raise ValueError(f"Dataset with id '{dataset_id}' not found in history")
    
    path = record.get('file_path')
    if not path or not os.path.exists(path):
        raise ValueError("Dataset file no longer exists on server disk")
    
    df = pd.read_csv(path)
    data_service.current_df = df
    data_service.original_df = df.copy()
    data_service.filename = record.get('filename', 'dataset.csv')
    return data_service.get_summary()

def delete_dataset_from_history(dataset_id):
    """Delete a dataset from MongoDB, local JSON and remove stored file."""
    history = get_all_dataset_history()
    record = next((r for r in history if r['id'] == dataset_id), None)
    if not record:
        return False
    
    # Remove file from disk
    path = record.get('file_path')
    if path and os.path.exists(path):
        try:
            os.remove(path)
        except Exception:
            pass
            
    return mongo_service.delete_dataset_history(dataset_id)
