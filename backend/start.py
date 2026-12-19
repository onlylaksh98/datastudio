import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from app import create_app

app = create_app()
app.run(host='0.0.0.0', port=5001, debug=False)
