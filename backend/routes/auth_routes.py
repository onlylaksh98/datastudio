from flask import Blueprint, request
from services.auth_service import (
    register_user, login_user, get_user_from_token, logout_user,
    get_all_users, get_active_sessions_list, get_login_history_records,
    record_session_heartbeat
)
from services.mongo_service import mongo_service
from services.history_service import get_all_dataset_history
from utils.helpers import make_response

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

def _get_client_meta():
    """Extract client IP and user-agent from request."""
    ip = request.headers.get('X-Forwarded-For', request.remote_addr or '127.0.0.1')
    if ',' in ip:
        ip = ip.split(',')[0].strip()
    ua = request.headers.get('User-Agent', '')
    return ip, ua

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        if not data:
            return make_response(False, error="Request body required")
        
        email = data.get('email', '')
        password = data.get('password', '')
        name = data.get('name', '')
        provider = data.get('provider', 'email')
        
        ip, ua = _get_client_meta()
        result = register_user(email, password, name, provider, ip_address=ip, user_agent=ua)
        return make_response(True, data=result)
    except ValueError as e:
        return make_response(False, error=str(e))
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        if not data:
            return make_response(False, error="Request body required")
        
        email = data.get('email', '')
        password = data.get('password', '')
        
        ip, ua = _get_client_meta()
        result = login_user(email, password, ip_address=ip, user_agent=ua)
        return make_response(True, data=result)
    except ValueError as e:
        return make_response(False, error=str(e))
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/me', methods=['GET'])
def me():
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '') if auth_header.startswith('Bearer ') else ''
    
    user = get_user_from_token(token)
    if user:
        return make_response(True, data=user)
    return make_response(False, error="Not authenticated")

@auth_bp.route('/logout', methods=['POST'])
def logout():
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '') if auth_header.startswith('Bearer ') else ''
    ip, ua = _get_client_meta()
    logout_user(token, ip_address=ip, user_agent=ua)
    return make_response(True, data={"message": "Logged out"})

def _check_admin():
    """Verify that the request is authenticated with an admin user."""
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '') if auth_header.startswith('Bearer ') else ''
    user = get_user_from_token(token)
    if not user:
        return False, "Authentication required"
    if user.get('role') != 'admin' and user.get('email') != 'admin@datasci.com':
        return False, "Access denied: Administrator privileges required to view user monitoring data"
    return True, None

@auth_bp.route('/users', methods=['GET'])
def list_users():
    """Return list of registered users (Admin only)."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        exclude_admin = request.args.get('exclude_admin', 'false').lower() == 'true'
        users = get_all_users()
        if exclude_admin:
            users = [u for u in users if u.get('role') != 'admin' and u.get('email') != 'admin@datasci.com']
        return make_response(True, data=users)
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/active', methods=['GET'])
def list_active_users():
    """Return currently active / online user sessions (Admin only)."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        exclude_admin = request.args.get('exclude_admin', 'false').lower() == 'true'
        active = get_active_sessions_list()
        if exclude_admin:
            active = [u for u in active if u.get('role') != 'admin' and u.get('email') != 'admin@datasci.com']
        return make_response(True, data=active)
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/activity', methods=['GET'])
def list_activity():
    """Return login/logout activity log (Admin only)."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        limit = int(request.args.get('limit', 50))
        exclude_admin = request.args.get('exclude_admin', 'false').lower() == 'true'
        history = get_login_history_records(limit=limit)
        if exclude_admin:
            history = [h for h in history if h.get('role') != 'admin' and h.get('email') != 'admin@datasci.com']
        return make_response(True, data=history)
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/heartbeat', methods=['POST'])
def heartbeat():
    """Update active heartbeat for the current authenticated user session."""
    auth_header = request.headers.get('Authorization', '')
    token = auth_header.replace('Bearer ', '') if auth_header.startswith('Bearer ') else ''
    ip, ua = _get_client_meta()
    success = record_session_heartbeat(token, ip_address=ip, user_agent=ua)
    return make_response(success, data={"active": success})

@auth_bp.route('/admin/status', methods=['GET'])
def get_admin_status():
    """Return MongoDB status, total active users, and system stats for admin."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        mongo_status = mongo_service.get_status()
        active_users = get_active_sessions_list()
        all_users = get_all_users()
        all_datasets = get_all_dataset_history()
        
        return make_response(True, data={
            'mongo': mongo_status,
            'active_count': len(active_users),
            'user_count': len(all_users),
            'dataset_count': len(all_datasets),
            'active_users': active_users
        })
    except Exception as e:
        return make_response(False, error=str(e))

@auth_bp.route('/admin/mongo-uri', methods=['POST'])
def update_mongo_uri():
    """Update MongoDB connection URI, test it, and save to backend config."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        data = request.get_json() or {}
        new_uri = data.get('uri', '').strip()
        if not new_uri:
            return make_response(False, error="MongoDB connection URI is required")
            
        status = mongo_service.set_mongo_uri(new_uri)
        return make_response(True, data=status)
    except ValueError as ve:
        return make_response(False, error=str(ve))
    except Exception as e:
        return make_response(False, error=f"Failed to update MongoDB URI: {str(e)}")

@auth_bp.route('/admin/user-uploads', methods=['GET'])
def get_user_uploads():
    """Return all dataset uploads with uploader information (Admin only)."""
    is_admin, err = _check_admin()
    if not is_admin:
        return make_response(False, error=err), 403
    try:
        datasets = get_all_dataset_history()
        exclude_admin = request.args.get('exclude_admin', 'false').lower() == 'true'
        if exclude_admin:
            datasets = [
                d for d in datasets 
                if (d.get('uploaded_by') or {}).get('role') != 'admin' and (d.get('uploaded_by') or {}).get('email') != 'admin@datasci.com'
            ]
        return make_response(True, data=datasets)
    except Exception as e:
        return make_response(False, error=str(e))
