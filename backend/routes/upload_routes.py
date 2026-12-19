from flask import Blueprint, request
from services.data_service import data_service
from services.auth_service import get_user_from_token
from services.history_service import (
    record_uploaded_dataset, record_sample_dataset,
    get_all_dataset_history, load_dataset_from_history,
    delete_dataset_from_history
)
from utils.helpers import make_response

upload_bp = Blueprint('upload', __name__, url_prefix='/api')

def _get_current_user():
    """Extract authenticated user info from Authorization header if present."""
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '') if auth_header.startswith('Bearer ') else ''
    user = get_user_from_token(token)
    if user:
        return {'email': user.get('email'), 'name': user.get('name'), 'role': user.get('role', 'user')}
    return None

@upload_bp.route('/upload', methods=['POST'])
def upload_file():
    try:
        if 'file' not in request.files:
            return make_response(False, error="No file part in the request. Please select a CSV file.")
            
        file = request.files['file']
        if file.filename == '':
            return make_response(False, error="No selected file")
            
        if not file.filename.lower().endswith('.csv'):
            return make_response(False, error="Only CSV files are supported. Please upload a .csv file.")
            
        try:
            data_service.load_csv(file)
        except Exception as parse_err:
            return make_response(False, error=f"Could not parse CSV file: {str(parse_err)}")
            
        summary = data_service.get_summary()
        
        # Save to dataset history and disk
        user_info = _get_current_user()
        try:
            record_uploaded_dataset(file.filename, file, user_info, summary)
        except Exception as hist_err:
            print(f"[Upload] Warning: Could not record dataset history: {hist_err}")
            
        return make_response(True, data=summary)
        
    except Exception as e:
        return make_response(False, error=f"Upload error: {str(e)}")

@upload_bp.route('/sample-datasets', methods=['GET'])
def get_sample_datasets():
    datasets = ["iris", "wine", "breast_cancer", "diabetes", "titanic"]
    return make_response(True, data=datasets)

@upload_bp.route('/load-sample', methods=['POST'])
def load_sample():
    try:
        req_data = request.get_json()
        if not req_data or 'dataset' not in req_data:
            return make_response(False, error="Dataset name is required")
            
        dataset_name = req_data['dataset']
        data_service.load_sample(dataset_name)
        summary = data_service.get_summary()
        
        user_info = _get_current_user()
        try:
            record_sample_dataset(dataset_name, data_service.get_df(), user_info, summary)
        except Exception as hist_err:
            print(f"[Upload] Warning: Could not record sample dataset history: {hist_err}")
        
        return make_response(True, data=summary)
        
    except Exception as e:
        return make_response(False, error=str(e))

@upload_bp.route('/datasets/history', methods=['GET'])
def get_dataset_history():
    """Retrieve all previously uploaded or loaded datasets with uploader info."""
    try:
        history = get_all_dataset_history()
        return make_response(True, data=history)
    except Exception as e:
        return make_response(False, error=str(e))

@upload_bp.route('/datasets/history/<dataset_id>/load', methods=['POST'])
def load_history_dataset(dataset_id):
    """Load a specific dataset from history into the active workspace."""
    try:
        summary = load_dataset_from_history(dataset_id, data_service)
        return make_response(True, data=summary)
    except Exception as e:
        return make_response(False, error=str(e))

@upload_bp.route('/datasets/history/<dataset_id>', methods=['DELETE'])
def delete_history_dataset(dataset_id):
    """Remove a dataset entry from history and disk."""
    try:
        success = delete_dataset_from_history(dataset_id)
        if success:
            return make_response(True, data={"message": "Dataset removed from history"})
        return make_response(False, error="Dataset not found")
    except Exception as e:
        return make_response(False, error=str(e))
