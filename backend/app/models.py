from datetime import datetime, timezone
from backend.app.database import db
from werkzeug.security import generate_password_hash, check_password_hash

class AdminUser(db.Model):
    __tablename__ = 'admin_users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Project(db.Model):
    __tablename__ = 'projects'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    bio = db.Column(db.Text, nullable=False)
    img = db.Column(db.String(300), nullable=False)
    previewLink = db.Column(db.String(300), nullable=True)
    codeLink = db.Column(db.String(300), nullable=True)
    display_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'bio': self.bio,
            'img': self.img,
            'previewLink': self.previewLink,
            'codeLink': self.codeLink,
            'display_order': self.display_order
        }

class Skill(db.Model):
    __tablename__ = 'skills'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(50), nullable=False)  # 'primary', 'secondary', 'strength', 'goal'
    icon_class = db.Column(db.String(100), nullable=True)
    display_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'icon_class': self.icon_class,
            'display_order': self.display_order
        }

class ContactMessage(db.Model):
    __tablename__ = 'contact_messages'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    read = db.Column(db.Boolean, default=False)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'message': self.message,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'read': self.read
        }


class AppSetting(db.Model):
    __tablename__ = 'app_settings'

    key = db.Column(db.String(64), primary_key=True)
    value = db.Column(db.Text, nullable=False)


class LoginAttempt(db.Model):
    __tablename__ = 'login_attempts'

    id = db.Column(db.Integer, primary_key=True)
    bucket = db.Column(db.String(200), unique=True, nullable=False)
    failures = db.Column(db.Integer, default=0, nullable=False)
    window_start = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    locked_until = db.Column(db.DateTime, nullable=True)


class SiteUpdate(db.Model):
    __tablename__ = 'site_updates'

    id = db.Column(db.Integer, primary_key=True)
    message = db.Column(db.Text, nullable=False)
    update_type = db.Column(db.String(32), nullable=False, default='blocking')  # 'blocking', 'dismissible', 'question'
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'message': self.message,
            'update_type': self.update_type,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class SiteUpdateResponse(db.Model):
    __tablename__ = 'site_update_responses'

    id = db.Column(db.Integer, primary_key=True)
    update_id = db.Column(db.Integer, nullable=True)
    question_text = db.Column(db.Text, nullable=True)
    responder_name = db.Column(db.String(100), nullable=True)
    answer = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'update_id': self.update_id,
            'question_text': self.question_text,
            'responder_name': self.responder_name,
            'answer': self.answer,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
