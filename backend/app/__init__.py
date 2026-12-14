import os
import re
from flask import Flask, send_from_directory, request
from flask_cors import CORS
from backend.app.database import db
from backend.app.routes import api
from backend.config import Config

def create_app(config_class=Config):
    # Set static and template folders pointing to the Vite build directory
    frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../frontend/dist'))
    
    app = Flask(__name__, 
                static_folder=os.path.join(frontend_dist, 'assets'),
                template_folder=frontend_dist)
                
    app.config.from_object(config_class)

    allowed_origins = [
        re.compile(r"^https://om-shukla[\w-]*\.vercel\.app$"),
        re.compile(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"),
    ]
    extra_origins = os.environ.get('CORS_ORIGINS', '')
    for origin in extra_origins.split(','):
        origin = origin.strip()
        if origin:
            allowed_origins.append(origin)

    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )
    
    db.init_app(app)

    tables_ready = False

    @app.before_request
    def ensure_tables():
        nonlocal tables_ready
        if tables_ready or not request.path.startswith('/api'):
            return
        db.create_all()
        tables_ready = True

    app.register_blueprint(api, url_prefix='/api')

    @app.after_request
    def apply_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = (
            'SAMEORIGIN' if request.path == '/api/resume/file' else 'DENY'
        )
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        if request.path.startswith('/api/auth') or (
            request.path.startswith('/api/contact') and request.method == 'GET'
        ):
            response.headers['Cache-Control'] = 'no-store'
        return response
    
    # Catch-all route to serve the React application for any frontend route
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/'):
            return {"message": "API endpoint not found"}, 404
            
        # Serve root-level files like favicon.jpg, robots.txt, sitemap.xml
        if path != "" and os.path.exists(os.path.join(frontend_dist, path)):
            return send_from_directory(frontend_dist, path)
        else:
            return send_from_directory(frontend_dist, 'index.html')
        
    return app
