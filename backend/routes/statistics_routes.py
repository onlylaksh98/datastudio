from flask import Blueprint, request
from services.data_service import data_service
from services.stats_service import descriptive_stats, correlation_matrix, distribution_analysis
from utils.helpers import make_response, validate_dataset_loaded

stats_bp = Blueprint('statistics', __name__, url_prefix='/api')

@stats_bp.route('/statistics', methods=['POST'])
def get_statistics():
    try:
        validate_dataset_loaded(data_service)
        
        req_data = request.get_json()
        if not req_data or 'type' not in req_data:
            return make_response(False, error="Statistics type is required")
            
        stat_type = req_data['type']
        params = req_data.get('params', {})
        df = data_service.get_df()
        
        if stat_type == 'descriptive':
            columns = params.get('columns')
            stats = descriptive_stats(df, columns)
            return make_response(True, data=stats)
            
        elif stat_type == 'correlation':
            method = params.get('method', 'pearson')
            corr = correlation_matrix(df, method)
            return make_response(True, data=corr)
            
        elif stat_type == 'distribution':
            column = params.get('column')
            if not column:
                return make_response(False, error="Column is required for distribution analysis")
            dist = distribution_analysis(df, column)
            return make_response(True, data=dist)
            
        else:
            return make_response(False, error=f"Unknown statistics type: {stat_type}")
            
    except Exception as e:
        return make_response(False, error=str(e))
