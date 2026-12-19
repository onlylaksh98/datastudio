import os
import time
import json
import re
from datetime import datetime
try:
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError, ServerSelectionTimeoutError
    HAS_PYMONGO = True
except ImportError:
    MongoClient = None
    PyMongoError = Exception
    ServerSelectionTimeoutError = Exception
    HAS_PYMONGO = False

ENV_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
USERS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'users.json')
LOGIN_HISTORY_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'login_history.json')
DATASET_HISTORY_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dataset_history.json')

DEFAULT_MONGO_URI = "mongodb://localhost:27017/"
DEFAULT_DB_NAME = "datasci_studio"

def _load_env_var(var_name, default_val=""):
    """Load a specific environment variable directly from .env or os.environ."""
    val = os.environ.get(var_name)
    if val:
        return val
    if os.path.exists(ENV_FILE):
        try:
            with open(ENV_FILE, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line.startswith(f"{var_name}="):
                        return line.split('=', 1)[1].strip()
        except Exception:
            pass
    return default_val

def _save_env_var(var_name, val):
    """Save or update variable in .env."""
    lines = []
    found = False
    if os.path.exists(ENV_FILE):
        try:
            with open(ENV_FILE, 'r', encoding='utf-8') as f:
                lines = f.readlines()
        except Exception:
            lines = []
    
    new_lines = []
    for line in lines:
        if line.strip().startswith(f"{var_name}="):
            new_lines.append(f"{var_name}={val}\n")
            found = True
        else:
            new_lines.append(line)
    if not found:
        if new_lines and not new_lines[-1].endswith('\n'):
            new_lines.append('\n')
        new_lines.append(f"{var_name}={val}\n")
        
    with open(ENV_FILE, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    os.environ[var_name] = val

def _mask_uri(uri):
    """Mask password in MongoDB connection URI for safe UI display."""
    if not uri:
        return ""
    return re.sub(r':([^@]+)@', r':****@', uri)

class MongoService:
    def __init__(self):
        self.uri = _load_env_var('MONGODB_URI', _load_env_var('MONGO_URI', DEFAULT_MONGO_URI))
        self.db_name = _load_env_var('MONGODB_DB_NAME', DEFAULT_DB_NAME)
        self.client = None
        self.db = None
        self._is_connected = False
        self._last_check_time = 0
        self._connect()

    def _connect(self):
        """Attempt to establish MongoDB client connection."""
        if not HAS_PYMONGO:
            self._is_connected = False
            self.db = None
            print("[MongoDB] Notice: pymongo not installed. Using persistent local store fallback.")
            return
        try:
            # Short timeout to avoid hanging if MongoDB server is offline
            self.client = MongoClient(self.uri, serverSelectionTimeoutMS=2000, connectTimeoutMS=2000)
            self.client.admin.command('ping')
            self.db = self.client[self.db_name]
            self._is_connected = True
            print(f"[MongoDB] Successfully connected to database '{self.db_name}' at {_mask_uri(self.uri)}")
            self._auto_migrate_local_data()
        except Exception as e:
            self._is_connected = False
            self.db = None
            print(f"[MongoDB] Notice: MongoDB not reachable ({e}). Using persistent local store fallback.")

    def is_connected(self):
        """Check if MongoDB is reachable, refreshing every 10 seconds if disconnected."""
        now = time.time()
        if not self._is_connected and (now - self._last_check_time > 10):
            self._last_check_time = now
            self._connect()
        elif self._is_connected and (now - self._last_check_time > 30):
            self._last_check_time = now
            try:
                self.client.admin.command('ping')
            except Exception:
                self._is_connected = False
        return self._is_connected

    def set_mongo_uri(self, new_uri):
        """Update MongoDB URI, test connection, and save to .env if successful."""
        new_uri = new_uri.strip()
        if not new_uri:
            raise ValueError("MongoDB URI cannot be empty")
        
        if not HAS_PYMONGO:
            raise ValueError("pymongo package is not installed. Run 'pip install pymongo' to connect to MongoDB.")
        test_client = None
        try:
            test_client = MongoClient(new_uri, serverSelectionTimeoutMS=4000, connectTimeoutMS=4000)
            test_client.admin.command('ping')
            test_db = test_client[self.db_name]
        except Exception as e:
            if test_client:
                test_client.close()
            raise ValueError(f"Could not connect to MongoDB with provided URI: {str(e)}")
            
        if test_client:
            test_client.close()
            
        self.uri = new_uri
        _save_env_var('MONGODB_URI', new_uri)
        self._connect()
        return self.get_status()

    def get_status(self):
        """Return MongoDB connection details and document counts."""
        connected = self.is_connected()
        latency_ms = None
        counts = {'users': 0, 'dataset_history': 0, 'login_activity': 0, 'active_sessions': 0}
        
        if connected and self.db is not None:
            try:
                start_t = time.time()
                self.client.admin.command('ping')
                latency_ms = round((time.time() - start_t) * 1000, 1)
                
                counts['users'] = self.db.users.count_documents({})
                counts['dataset_history'] = self.db.dataset_history.count_documents({})
                counts['login_activity'] = self.db.login_activity.count_documents({})
                counts['active_sessions'] = self.db.active_sessions.count_documents({})
            except Exception:
                connected = False

        if not connected:
            # Pull local counts
            try:
                if os.path.exists(USERS_FILE):
                    with open(USERS_FILE, 'r') as f:
                        counts['users'] = len(json.load(f))
                if os.path.exists(DATASET_HISTORY_FILE):
                    with open(DATASET_HISTORY_FILE, 'r') as f:
                        counts['dataset_history'] = len(json.load(f))
                if os.path.exists(LOGIN_HISTORY_FILE):
                    with open(LOGIN_HISTORY_FILE, 'r') as f:
                        counts['login_activity'] = len(json.load(f))
            except Exception:
                pass

        return {
            'connected': connected,
            'mode': 'mongodb' if connected else 'local_fallback',
            'uri': _mask_uri(self.uri),
            'database': self.db_name,
            'latency_ms': latency_ms,
            'counts': counts,
            'message': 'Connected to MongoDB' if connected else 'Using local storage (MongoDB offline/unreachable)'
        }

    def _auto_migrate_local_data(self):
        """Import local JSON records into MongoDB if MongoDB collections are currently empty."""
        if not self._is_connected or self.db is None:
            return
        try:
            # 1. Migrate users
            if self.db.users.count_documents({}) == 0 and os.path.exists(USERS_FILE):
                with open(USERS_FILE, 'r') as f:
                    local_users = json.load(f)
                if local_users:
                    docs = []
                    for email, udata in local_users.items():
                        doc = dict(udata)
                        doc['email'] = email
                        doc['_id'] = email
                        docs.append(doc)
                    if docs:
                        self.db.users.insert_many(docs)
                        print(f"[MongoDB Migration] Migrated {len(docs)} users into MongoDB")

            # 2. Migrate dataset history
            if self.db.dataset_history.count_documents({}) == 0 and os.path.exists(DATASET_HISTORY_FILE):
                with open(DATASET_HISTORY_FILE, 'r') as f:
                    local_datasets = json.load(f)
                if local_datasets:
                    docs = []
                    for item in local_datasets:
                        doc = dict(item)
                        doc['_id'] = item.get('id')
                        docs.append(doc)
                    if docs:
                        self.db.dataset_history.insert_many(docs)
                        print(f"[MongoDB Migration] Migrated {len(docs)} datasets into MongoDB")

            # 3. Migrate login activity
            if self.db.login_activity.count_documents({}) == 0 and os.path.exists(LOGIN_HISTORY_FILE):
                with open(LOGIN_HISTORY_FILE, 'r') as f:
                    local_activity = json.load(f)
                if local_activity:
                    docs = []
                    for item in local_activity:
                        doc = dict(item)
                        doc['_id'] = item.get('id')
                        docs.append(doc)
                    if docs:
                        self.db.login_activity.insert_many(docs)
                        print(f"[MongoDB Migration] Migrated {len(docs)} activity records into MongoDB")
        except Exception as e:
            print(f"[MongoDB Migration] Warning during migration: {e}")

    # ==================== DATASET HISTORY ====================
    def save_dataset_history(self, record):
        """Save dataset record to MongoDB and local JSON."""
        ds_id = record.get('id')
        if self.is_connected() and self.db is not None:
            try:
                doc = dict(record)
                doc['_id'] = ds_id
                self.db.dataset_history.replace_one({'_id': ds_id}, doc, upsert=True)
            except Exception as e:
                print(f"[MongoDB] Error saving dataset history: {e}")
        # Always maintain local JSON sync
        self._sync_dataset_local(record)

    def _sync_dataset_local(self, record):
        try:
            items = []
            if os.path.exists(DATASET_HISTORY_FILE):
                with open(DATASET_HISTORY_FILE, 'r') as f:
                    items = json.load(f)
            # Prepend or update
            items = [i for i in items if i.get('id') != record.get('id')]
            items.insert(0, record)
            with open(DATASET_HISTORY_FILE, 'w') as f:
                json.dump(items[:100], f, indent=2, default=str)
        except Exception as e:
            print(f"[MongoDB] Local dataset sync error: {e}")

    def get_all_dataset_history(self):
        """Retrieve dataset history list, sorted newest first."""
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db.dataset_history.find().sort('timestamp', -1).limit(100)
                results = []
                for doc in cursor:
                    doc.pop('_id', None)
                    results.append(doc)
                return results
            except Exception as e:
                print(f"[MongoDB] Error fetching dataset history: {e}")
        # Local fallback
        if os.path.exists(DATASET_HISTORY_FILE):
            try:
                with open(DATASET_HISTORY_FILE, 'r') as f:
                    return json.load(f)
            except Exception:
                return []
        return []

    def delete_dataset_history(self, dataset_id):
        """Delete dataset entry from MongoDB and local JSON."""
        deleted = False
        if self.is_connected() and self.db is not None:
            try:
                res = self.db.dataset_history.delete_one({'_id': dataset_id})
                deleted = res.deleted_count > 0
            except Exception as e:
                print(f"[MongoDB] Error deleting dataset history: {e}")
        # Sync local JSON
        if os.path.exists(DATASET_HISTORY_FILE):
            try:
                with open(DATASET_HISTORY_FILE, 'r') as f:
                    items = json.load(f)
                new_items = [i for i in items if i.get('id') != dataset_id]
                if len(new_items) != len(items):
                    deleted = True
                with open(DATASET_HISTORY_FILE, 'w') as f:
                    json.dump(new_items, f, indent=2, default=str)
            except Exception:
                pass
        return deleted

    # ==================== USERS ====================
    def load_users(self):
        """Load all registered users as a dict {email: user_info}."""
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db.users.find()
                users_map = {}
                for doc in cursor:
                    email = doc.get('email')
                    doc.pop('_id', None)
                    if email:
                        users_map[email] = doc
                if users_map:
                    return users_map
            except Exception as e:
                print(f"[MongoDB] Error loading users: {e}")
        # Local fallback
        if os.path.exists(USERS_FILE):
            try:
                with open(USERS_FILE, 'r') as f:
                    return json.load(f)
            except Exception:
                return {}
        return {}

    def save_user(self, email, user_data):
        """Save or update user in MongoDB and local JSON."""
        email = email.strip().lower()
        if self.is_connected() and self.db is not None:
            try:
                doc = dict(user_data)
                doc['email'] = email
                doc['_id'] = email
                self.db.users.replace_one({'_id': email}, doc, upsert=True)
            except Exception as e:
                print(f"[MongoDB] Error saving user {email}: {e}")
        # Local sync
        try:
            users = {}
            if os.path.exists(USERS_FILE):
                with open(USERS_FILE, 'r') as f:
                    users = json.load(f)
            users[email] = dict(user_data)
            with open(USERS_FILE, 'w') as f:
                json.dump(users, f, indent=2, default=str)
        except Exception as e:
            print(f"[MongoDB] Error local sync user: {e}")

    # ==================== LOGIN / AUDIT ACTIVITY ====================
    def record_activity(self, event):
        """Record activity event in MongoDB and local JSON."""
        event_id = event.get('id')
        if self.is_connected() and self.db is not None:
            try:
                doc = dict(event)
                doc['_id'] = event_id
                self.db.login_activity.insert_one(doc)
            except Exception as e:
                print(f"[MongoDB] Error recording activity: {e}")
        # Local sync
        try:
            history = []
            if os.path.exists(LOGIN_HISTORY_FILE):
                with open(LOGIN_HISTORY_FILE, 'r') as f:
                    history = json.load(f)
            history.insert(0, event)
            with open(LOGIN_HISTORY_FILE, 'w') as f:
                json.dump(history[:200], f, indent=2, default=str)
        except Exception as e:
            print(f"[MongoDB] Error local sync activity: {e}")

    def get_activities(self, limit=50):
        """Retrieve recent activity logs, newest first."""
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db.login_activity.find().sort('timestamp', -1).limit(limit)
                events = []
                for doc in cursor:
                    doc.pop('_id', None)
                    events.append(doc)
                return events
            except Exception as e:
                print(f"[MongoDB] Error reading activities: {e}")
        # Local fallback
        if os.path.exists(LOGIN_HISTORY_FILE):
            try:
                with open(LOGIN_HISTORY_FILE, 'r') as f:
                    history = json.load(f)
                return history[:limit]
            except Exception:
                return []
        return []

    # ==================== ACTIVE SESSIONS / PRESENCE ====================
    def record_session_heartbeat(self, token, email, name, role, provider, ip_address, user_agent):
        """Record user heartbeat/presence in MongoDB active_sessions collection."""
        now_iso = datetime.now().isoformat()
        session_data = {
            'email': email,
            'name': name,
            'role': role,
            'provider': provider,
            'last_active': now_iso,
            'ip_address': ip_address or '127.0.0.1',
            'user_agent': (user_agent[:120] if user_agent else 'Unknown Browser')
        }
        if self.is_connected() and self.db is not None:
            try:
                doc = dict(session_data)
                doc['_id'] = email # 1 active record per user email
                doc['token'] = token
                self.db.active_sessions.replace_one({'_id': email}, doc, upsert=True)
            except Exception as e:
                print(f"[MongoDB] Error updating heartbeat: {e}")
        return session_data

    def remove_session(self, email):
        """Remove active session from MongoDB on logout."""
        if self.is_connected() and self.db is not None:
            try:
                self.db.active_sessions.delete_one({'_id': email})
            except Exception as e:
                print(f"[MongoDB] Error removing session: {e}")

# Global singleton instance
mongo_service = MongoService()
