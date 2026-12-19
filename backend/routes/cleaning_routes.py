from flask import Blueprint, request
from services.data_service import data_service
from services.cleaning_service import handle_missing, remove_duplicates, convert_type, detect_outliers, remove_outliers
from utils.helpers import make_response, validate_dataset_loaded

cleaning_bp = Blueprint('cleaning', __name__, url_prefix='/api')

@cleaning_bp.route('/clean', methods=['POST'])
def clean_data():
    try:
        validate_dataset_loaded(data_service)
        
        req_data = request.get_json()
        if not req_data or 'action' not in req_data:
            return make_response(False, error="Action is required")
            
        action = req_data['action']
        params = req_data.get('params', {})
        
        df = data_service.get_df().copy()
        
        if action == 'handle_missing':
            if 'column' not in params or 'method' not in params:
                return make_response(False, error="Column and method are required")
            df = handle_missing(df, params['column'], params['method'])
            
        elif action == 'handle_missing_all':
            if 'method' not in params:
                return make_response(False, error="Method is required")
            method = params['method']
            cols_with_missing = df.columns[df.isnull().any()].tolist()
            for col in cols_with_missing:
                df = handle_missing(df, col, method)
                
        elif action == 'remove_duplicates':
            df = remove_duplicates(df)
            
        elif action == 'convert_type':
            if 'column' not in params or 'target_type' not in params:
                return make_response(False, error="Column and target_type are required")
            df = convert_type(df, params['column'], params['target_type'])
            
        elif action == 'detect_outliers':
            if 'column' not in params or 'method' not in params:
                return make_response(False, error="Column and method are required")
            info = detect_outliers(df, params['column'], params['method'])
            return make_response(True, data={'outliers_info': info})
            
        elif action == 'remove_outliers':
            if 'column' not in params or 'method' not in params:
                return make_response(False, error="Column and method are required")
            df = remove_outliers(df, params['column'], params['method'])
            
        else:
            return make_response(False, error=f"Unknown action: {action}")
            
        # Update dataset
        data_service.set_df(df)
        
        return make_response(True, data={'summary': data_service.get_summary()})
        
    except Exception as e:
        return make_response(False, error=str(e))
