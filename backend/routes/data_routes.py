import json
from flask import Blueprint, request
from services.data_service import data_service
from utils.helpers import make_response, validate_dataset_loaded

data_bp = Blueprint('data', __name__, url_prefix='/api')

@data_bp.route('/data', methods=['GET'])
def get_data():
    try:
        validate_dataset_loaded(data_service)
        
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        search = request.args.get('search', '')
        sort_by = request.args.get('sort_by', '')
        sort_order = request.args.get('sort_order', 'asc')
        
        filters_str = request.args.get('filters', '{}')
        try:
            filters = json.loads(filters_str)
        except:
            filters = {}
            
        data = data_service.get_data(page, per_page, search, sort_by, sort_order, filters)
        return make_response(True, data=data)
        
    except Exception as e:
        return make_response(False, error=str(e))

@data_bp.route('/summary', methods=['GET'])
def get_summary():
    try:
        validate_dataset_loaded(data_service)
        return make_response(True, data=data_service.get_summary())
    except Exception as e:
        return make_response(False, error=str(e))

@data_bp.route('/columns', methods=['GET'])
def get_columns():
    try:
        validate_dataset_loaded(data_service)
        return make_response(True, data=data_service.get_columns_info())
    except Exception as e:
        return make_response(False, error=str(e))
