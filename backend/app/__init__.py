
from flask import Flask
from flask_cors import CORS

from app.routes.health import health_bp
from app.routes.resume import resume_bp

def create_app():

    app = Flask(__name__)

    app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": ["http://localhost:5173"]
            }
        }
    )

    app.register_blueprint(
        health_bp,
        url_prefix="/api"
    )

    app.register_blueprint(
        resume_bp,
        url_prefix="/api/resume"
    )

    return app
