from flask import Blueprint, request
from services.data_service import data_service
from services.gemini_service import ask_gemini, get_key_status, set_api_key, validate_api_key
from utils.helpers import make_response, validate_dataset_loaded

ai_bp = Blueprint('ai', __name__, url_prefix='/api')

@ai_bp.route('/ai-status', methods=['GET'])
def ai_status():
    """Get status of Gemini API configuration."""
    try:
        status = get_key_status()
        return make_response(True, data=status)
    except Exception as e:
        return make_response(False, error=str(e))

@ai_bp.route('/set-ai-key', methods=['POST'])
def set_gemini_api_key():
    """Update Google Gemini API key."""
    try:
        req_data = request.get_json()
        if not req_data or 'api_key' not in req_data:
            return make_response(False, error="api_key is required")
        
        key = req_data['api_key'].strip()
        valid, err = validate_api_key(key)
        if not valid:
            return make_response(False, error=err)
            
        set_api_key(key)
        return make_response(True, data={"message": "Gemini API key updated successfully", "status": get_key_status()})
    except Exception as e:
        return make_response(False, error=str(e))

@ai_bp.route('/ai-analyze', methods=['POST'])
def ai_analyze():
    """Use Gemini AI to analyze the dataset and provide insights."""
    try:
        validate_dataset_loaded(data_service)
        df = data_service.get_df()
        
        result = ask_gemini(df)
        
        if result.get('success'):
            return make_response(True, data={'analysis': result['response']})
        else:
            return make_response(False, error=result.get('error', 'AI analysis failed'))
            
    except Exception as e:
        return make_response(False, error=str(e))

@ai_bp.route('/ai-ask', methods=['POST'])
def ai_ask():
    """Ask a specific question about the dataset using Gemini AI."""
    try:
        validate_dataset_loaded(data_service)
        
        req_data = request.get_json()
        if not req_data or 'question' not in req_data:
            return make_response(False, error="Question is required")
        
        question = req_data['question']
        df = data_service.get_df()
        
        result = ask_gemini(df, question=question)
        
        if result.get('success'):
            return make_response(True, data={'answer': result['response'], 'question': question})
        else:
            return make_response(False, error=result.get('error', 'AI failed to answer'))
            
    except Exception as e:
        return make_response(False, error=str(e))
