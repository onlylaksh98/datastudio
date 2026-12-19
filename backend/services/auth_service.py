import os
import json
import hashlib
import secrets
import re
from datetime import datetime
from services.mongo_service import mongo_service

USERS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'users.json')
LOGIN_HISTORY_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'login_history.json')

# In-memory session store: token -> { email, name, role, provider, login_time, last_active, ip_address, user_agent }
active_sessions = {}

# Admin credentials
ADMIN_EMAIL = "admin@datasci.com"
ADMIN_PASSWORD = "admin123"
ADMIN_NAME = "Admin"

def _ensure_admin():
    """Create default admin user if it doesn't exist."""
    users = _load_users()
    if ADMIN_EMAIL not in users:
        admin_data = {
            'name': ADMIN_NAME,
            'password_hash': _hash_password(ADMIN_PASSWORD),
            'provider': 'email',
            'role': 'admin',
            'created_at': datetime.now().isoformat(),
            'last_login': None
        }
        mongo_service.save_user(ADMIN_EMAIL, admin_data)
        print(f"[Auth] Admin user created: {ADMIN_EMAIL}")

def _load_users():
    """Load users from MongoDB or fallback to local JSON file."""
    return mongo_service.load_users()

def _save_users(users):
    """Save all users to MongoDB and local JSON file."""
    for email, udata in users.items():
        mongo_service.save_user(email, udata)

def _load_history():
    """Load login activity history from MongoDB or local JSON file."""
    return mongo_service.get_activities(limit=200)

def record_activity(email, name, action, ip_address='127.0.0.1', user_agent=''):
    """Record an authentication activity event (login, logout, register, upload)."""
    event = {
        'id': f"act_{secrets.token_hex(6)}",
        'email': email,
        'name': name,
        'action': action, # 'login', 'logout', 'register', 'upload'
        'timestamp': datetime.now().isoformat(),
        'ip_address': ip_address or '127.0.0.1',
        'user_agent': (user_agent[:120] if user_agent else 'Unknown Browser')
    }
    mongo_service.record_activity(event)
    return event

def _hash_password(password, salt=None):
    """Hash password with salt using SHA-256."""
    if salt is None:
        salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"{salt}:{hashed}"

def _verify_password(password, stored_hash):
    """Verify password against stored hash."""
    salt, expected_hash = stored_hash.split(':', 1)
    actual_hash = hashlib.sha256((salt + password).encode()).hexdigest()
    return actual_hash == expected_hash

def _validate_email(email):
    """Basic email validation."""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def register_user(email, password, name, provider='email', ip_address='127.0.0.1', user_agent=''):
    """Register a new user. Returns token on success."""
    email = email.strip().lower()
    
    if not email:
        raise ValueError("Email is required")
    if not _validate_email(email):
        raise ValueError("Invalid email format")
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters")
    if not name or len(name.strip()) < 2:
        raise ValueError("Name must be at least 2 characters")
    
    users = _load_users()
    
    if email in users:
        raise ValueError("An account with this email already exists")
    
    now_iso = datetime.now().isoformat()
    role = 'admin' if email == ADMIN_EMAIL else 'user'
    users[email] = {
        'name': name.strip(),
        'password_hash': _hash_password(password),
        'provider': provider,
        'role': role,
        'created_at': now_iso,
        'last_login': now_iso
    }
    
    _save_users(users)
    
    # Generate session token
    token = secrets.token_urlsafe(32)
    active_sessions[token] = {
        'email': email,
        'name': name.strip(),
        'role': role,
        'provider': provider,
        'login_time': now_iso,
        'last_active': now_iso,
        'ip_address': ip_address
    }
    
    # Record registration & login event
    record_activity(email, name.strip(), 'register', ip_address, user_agent)
    record_activity(email, name.strip(), 'login', ip_address, user_agent)
    
    return {
        'token': token,
        'user': {
            'email': email,
            'name': name.strip(),
            'role': role,
            'provider': provider
        }
    }

def login_user(email, password, ip_address='127.0.0.1', user_agent=''):
    """Log in an existing user. Returns token on success."""
    email = email.strip().lower()
    
    if not email:
        raise ValueError("Email is required")
    if not password:
        raise ValueError("Password is required")
    
    users = _load_users()
    
    if email not in users:
        raise ValueError("No account found with this email. Please sign up first.")
    
    user = users[email]
    
    if not _verify_password(password, user['password_hash']):
        raise ValueError("Incorrect password. Please try again.")
    
    now_iso = datetime.now().isoformat()
    users[email]['last_login'] = now_iso
    _save_users(users)
    
    # Generate session token
    token = secrets.token_urlsafe(32)
    role = user.get('role', 'admin' if email == ADMIN_EMAIL else 'user')
    active_sessions[token] = {
        'email': email,
        'name': user['name'],
        'role': role,
        'provider': user.get('provider', 'email'),
        'login_time': now_iso,
        'last_active': now_iso,
        'ip_address': ip_address
    }
    
    # Record login activity & session in MongoDB
    record_activity(email, user['name'], 'login', ip_address, user_agent)
    mongo_service.record_session_heartbeat(token, email, user['name'], role, user.get('provider', 'email'), ip_address, user_agent)
    
    return {
        'token': token,
        'user': {
            'email': email,
            'name': user['name'],
            'role': role,
            'provider': user.get('provider', 'email')
        }
    }

def record_session_heartbeat(token, ip_address='127.0.0.1', user_agent=''):
    """Record heartbeat for an active session to keep online status fresh in MongoDB."""
    user = get_user_from_token(token)
    if user:
        user['last_active'] = datetime.now().isoformat()
        user['ip_address'] = ip_address
        mongo_service.record_session_heartbeat(
            token, user['email'], user['name'], user.get('role', 'user'),
            user.get('provider', 'email'), ip_address, user_agent
        )
        return True
    return False

def get_user_from_token(token):
    """Get user info from session token and touch last_active."""
    if token and token in active_sessions:
        active_sessions[token]['last_active'] = datetime.now().isoformat()
        return active_sessions[token]
    return None

def logout_user(token, ip_address='127.0.0.1', user_agent=''):
    """Remove session token and log logout event."""
    if token and token in active_sessions:
        session = active_sessions.pop(token)
        record_activity(session['email'], session['name'], 'logout', ip_address, user_agent)
        mongo_service.remove_session(session['email'])
        return True
    return False

def get_all_users():
    """Return all registered users with their status and upload count."""
    users = _load_users()
    active_emails = {s['email'] for s in active_sessions.values()}
    
    # Also check MongoDB active sessions
    if mongo_service.is_connected() and mongo_service.db is not None:
        try:
            for doc in mongo_service.db.active_sessions.find():
                if doc.get('email'):
                    active_emails.add(doc.get('email'))
        except Exception:
            pass
            
    # Calculate dataset upload count per user
    datasets = mongo_service.get_all_dataset_history()
    upload_counts = {}
    for d in datasets:
        u_email = d.get('uploaded_by', {}).get('email')
        if u_email:
            upload_counts[u_email] = upload_counts.get(u_email, 0) + 1

    user_list = []
    for email, info in users.items():
        user_list.append({
            'email': email,
            'name': info.get('name', 'User'),
            'role': info.get('role', 'user'),
            'provider': info.get('provider', 'email'),
            'created_at': info.get('created_at'),
            'last_login': info.get('last_login'),
            'is_online': email in active_emails,
            'datasets_count': upload_counts.get(email, 0)
        })
    # Sort with online users first, then by last_login descending
    user_list.sort(key=lambda u: (1 if u['is_online'] else 0, u.get('last_login') or ''), reverse=True)
    return user_list

def get_active_sessions_list():
    """Return list of distinct online users and active sessions."""
    seen_emails = {}
    now = datetime.now()
    
    # 1. From in-memory active sessions
    for token, session in active_sessions.items():
        email = session['email']
        seen_emails[email] = {
            'email': email,
            'name': session.get('name'),
            'role': session.get('role', 'user'),
            'provider': session.get('provider', 'email'),
            'login_time': session.get('login_time'),
            'last_active': session.get('last_active'),
            'ip_address': session.get('ip_address', '127.0.0.1'),
            'user_agent': session.get('user_agent', 'Browser Session')
        }
        
    # 2. From MongoDB active_sessions collection
    if mongo_service.is_connected() and mongo_service.db is not None:
        try:
            for doc in mongo_service.db.active_sessions.find():
                email = doc.get('email')
                if email and email not in seen_emails:
                    seen_emails[email] = {
                        'email': email,
                        'name': doc.get('name'),
                        'role': doc.get('role', 'user'),
                        'provider': doc.get('provider', 'email'),
                        'login_time': doc.get('last_active'),
                        'last_active': doc.get('last_active'),
                        'ip_address': doc.get('ip_address', '127.0.0.1'),
                        'user_agent': doc.get('user_agent', 'Active Web Client')
                    }
        except Exception:
            pass
            
    return list(seen_emails.values())

def get_login_history_records(limit=50):
    """Return recent login activity history from MongoDB or fallback."""
    return mongo_service.get_activities(limit=limit)

# Seed admin user on startup
_ensure_admin()
