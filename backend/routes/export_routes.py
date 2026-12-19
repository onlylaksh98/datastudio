from flask import Blueprint, request, Response
import json
import io
import pandas as pd
from services.data_service import data_service
from services.stats_service import descriptive_stats
from services.ml_service import get_model_results
from utils.helpers import validate_dataset_loaded

export_bp = Blueprint('export', __name__, url_prefix='/api')

@export_bp.route('/export', methods=['POST'])
def export_data():
    try:
        req_data = request.get_json()
        if not req_data or 'type' not in req_data:
            return Response(json.dumps({'success': False, 'error': 'Export type required'}), mimetype='application/json', status=400)
            
        export_type = req_data['type']
        
        if export_type == 'model':
            results = get_model_results()
            return Response(
                json.dumps(results, indent=2),
                mimetype='application/json',
                headers={'Content-Disposition': 'attachment;filename=model_results.json'}
            )
            
        # For data-dependent exports
        validate_dataset_loaded(data_service)
        df = data_service.get_df()
        
        if export_type == 'csv':
            csv_data = df.to_csv(index=False)
            return Response(
                csv_data,
                mimetype='text/csv',
                headers={'Content-Disposition': 'attachment;filename=cleaned_data.csv'}
            )
            
        elif export_type == 'stats':
            stats = descriptive_stats(df)
            return Response(
                json.dumps(stats, indent=2),
                mimetype='application/json',
                headers={'Content-Disposition': 'attachment;filename=statistics.json'}
            )
            
        elif export_type == 'report':
            # Create a simple text report
            summary = data_service.get_summary()
            report_lines = [
                f"Data Analysis Report for {summary['filename']}",
                "=" * 50,
                f"Rows: {summary['rows']}",
                f"Columns: {summary['columns']}",
                f"Missing Values: {summary['missing_values']}",
                f"Duplicates: {summary['duplicates']}",
                "",
                "Columns Overview:",
                "-" * 20
            ]
            
            for col, dtype in summary['dtypes'].items():
                report_lines.append(f"{col}: {dtype}")
                
            report_lines.append("\nSummary Statistics for Numerical Columns:")
            report_lines.append("-" * 20)
            
            stats = descriptive_stats(df)
            for col, col_stats in stats.items():
                report_lines.append(f"\n{col}:")
                for k, v in col_stats.items():
                    report_lines.append(f"  {k}: {v}")
                    
            report_content = "\n".join(report_lines)
            
            return Response(
                report_content,
                mimetype='text/plain',
                headers={'Content-Disposition': 'attachment;filename=analysis_report.txt'}
            )
            
        else:
            return Response(json.dumps({'success': False, 'error': f'Unknown export type: {export_type}'}), mimetype='application/json', status=400)
            
    except Exception as e:
        return Response(json.dumps({'success': False, 'error': str(e)}), mimetype='application/json', status=500)
