from flask import Blueprint, request
from services.data_service import data_service
from services.ml_service import train_model, predict, get_model_results, compare_models
from utils.helpers import make_response, validate_dataset_loaded

ml_bp = Blueprint('ml', __name__, url_prefix='/api')

@ml_bp.route('/train', methods=['POST'])
def train():
    try:
        validate_dataset_loaded(data_service)
        
        req_data = request.get_json()
        if not req_data:
            return make_response(False, error="Request body is required")
            
        required_fields = ['problem_type', 'features', 'model_type']
        for field in required_fields:
            if field not in req_data:
                return make_response(False, error=f"{field} is required")
                
        problem_type = req_data['problem_type']
        if problem_type in ['classification', 'regression'] and 'target' not in req_data:
            return make_response(False, error="target is required for classification and regression")
            
        target = req_data.get('target')
        features = req_data['features']
        model_type = req_data['model_type']
        test_size = req_data.get('test_size', 0.2)
        random_state = req_data.get('random_state', 42)
        preprocessing = req_data.get('preprocessing', {})
        
        df = data_service.get_df()
        
        result = train_model(
            df, 
            problem_type, 
            target, 
            features, 
            model_type, 
            test_size, 
            random_state, 
            preprocessing
        )
        
        return make_response(True, data=result)
        
    except Exception as e:
        return make_response(False, error=str(e))

@ml_bp.route('/predict', methods=['POST'])
def make_prediction():
    try:
        req_data = request.get_json()
        if not req_data or 'model_id' not in req_data or 'input_data' not in req_data:
            return make_response(False, error="model_id and input_data are required")
            
        result = predict(req_data['model_id'], req_data['input_data'])
        return make_response(True, data=result)
        
    except Exception as e:
        return make_response(False, error=str(e))

@ml_bp.route('/compare-models', methods=['POST', 'GET'])
def compare():
    try:
        result = compare_models()
        return make_response(True, data=result)
    except Exception as e:
        return make_response(False, error=str(e))

@ml_bp.route('/model-results', methods=['GET'])
def get_results():
    try:
        result = get_model_results()
        return make_response(True, data=result)
    except Exception as e:
        return make_response(False, error=str(e))
