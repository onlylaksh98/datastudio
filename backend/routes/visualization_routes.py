from flask import Blueprint, request
from services.data_service import data_service
from services.viz_service import generate_chart_data
from utils.helpers import make_response, validate_dataset_loaded

viz_bp = Blueprint('visualization', __name__, url_prefix='/api')

@viz_bp.route('/visualization', methods=['POST'])
def get_visualization():
    try:
        validate_dataset_loaded(data_service)
        
        req_data = request.get_json()
        if not req_data or 'chart_type' not in req_data:
            return make_response(False, error="chart_type is required")
            
        chart_type = req_data['chart_type']
        x_column = req_data.get('x_column')
        y_column = req_data.get('y_column')
        color_column = req_data.get('color_column')
        params = req_data.get('params', {})
        
        df = data_service.get_df()
        
        chart_data = generate_chart_data(df, chart_type, x_column, y_column, color_column, params)
        return make_response(True, data=chart_data)
        
    except Exception as e:
        return make_response(False, error=str(e))
