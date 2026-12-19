import os
import re
import sys

# Ensure the backend directory is in the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

# Import Blueprints
from routes.upload_routes import upload_bp
from routes.data_routes import data_bp
from routes.cleaning_routes import cleaning_bp
from routes.statistics_routes import stats_bp
from routes.visualization_routes import viz_bp
from routes.ml_routes import ml_bp
from routes.export_routes import export_bp
from routes.auto_analysis_routes import auto_bp
from routes.ai_routes import ai_bp
from routes.auth_routes import auth_bp

def create_app():
    app = Flask(__name__)
    
    # Configure CORS - allow local dev and deployed frontend origins
    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    frontend_url = os.environ.get("FRONTEND_URL")
    if frontend_url:
        allowed_origins.append(frontend_url.rstrip("/"))
    CORS(app, resources={r"/api/*": {"origins": allowed_origins + [re.compile(r"^https://.*\.netlify\.app$")]}},
         supports_credentials=True,
         allow_headers=["Content-Type", "Authorization"],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])
    
    # Set max content length to 100MB
    app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024
    
    # Create uploads directory if it doesn't exist
    os.makedirs('uploads', exist_ok=True)
    
    # Register blueprints
    app.register_blueprint(upload_bp)
    app.register_blueprint(data_bp)
    app.register_blueprint(cleaning_bp)
    app.register_blueprint(stats_bp)
    app.register_blueprint(viz_bp)
    app.register_blueprint(ml_bp)
    app.register_blueprint(export_bp)
    app.register_blueprint(auto_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(auth_bp)
    
    # Health check route
    @app.route('/', methods=['GET'])
    def health_check():
        return jsonify({"status": "running", "message": "DataSci Studio Backend API"})
        
    # Global error handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"success": False, "error": "Resource not found"}), 404
        
    @app.errorhandler(413)
    def request_entity_too_large(e):
        return jsonify({"success": False, "error": "File exceeds 100MB limit"}), 413
        
    @app.errorhandler(Exception)
    def handle_exception(e):
        import traceback
        traceback.print_exc()
        if isinstance(e, HTTPException):
            return jsonify({"success": False, "error": str(e.description)}), e.code
        return jsonify({"success": False, "error": str(e)}), 500
        
    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)
