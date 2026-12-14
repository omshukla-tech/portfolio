import copy
import datetime
import hashlib
import hmac
import json
import os
import re
import secrets
import jwt
from functools import wraps
from flask import Blueprint, request, jsonify, current_app, send_file
from werkzeug.security import check_password_hash
from backend.app.database import db
from backend.app.models import (
    AdminUser,
    AppSetting,
    LoginAttempt,
    Project,
    Skill,
    ContactMessage,
    SiteUpdate,
    SiteUpdateResponse,
)

api = Blueprint('api', __name__)

_TOKEN_ISSUER = 'portfolio-admin'
_MAX_LOGIN_FAILURES = 5
_LOCKOUT_SECONDS = 15 * 60
_DUMMY_HASH = 'scrypt:32768:8:1$dummySaltForTiming$0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
_EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
_SAFE_URL_RE = re.compile(r'^(https?://|/|#)', re.IGNORECASE)
_CACHED_JWT_SECRET = None


def _utc_now():
    return datetime.datetime.now(datetime.timezone.utc)


def _as_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=datetime.timezone.utc)
    return dt.astimezone(datetime.timezone.utc)


def _get_jwt_secret():
    global _CACHED_JWT_SECRET
    env_secret = current_app.config.get('JWT_SECRET_KEY') or ''
    if _CACHED_JWT_SECRET:
        return _CACHED_JWT_SECRET

    setting = db.session.get(AppSetting, 'jwt_pepper')
    if not setting:
        setting = AppSetting(key='jwt_pepper', value=secrets.token_hex(32))
        db.session.add(setting)
        try:
            db.session.commit()
        except Exception:
            db.session.rollback()
            setting = db.session.get(AppSetting, 'jwt_pepper')
    pepper = setting.value if setting else current_app.config['SECRET_KEY']
    _CACHED_JWT_SECRET = hashlib.sha256(f"{env_secret}:{pepper}".encode('utf-8')).hexdigest()
    return _CACHED_JWT_SECRET


def _password_version(password_hash, signing_secret):
    return hmac.new(
        signing_secret.encode('utf-8'),
        password_hash.encode('utf-8'),
        hashlib.sha256,
    ).hexdigest()[:24]


def _client_ip():
    forwarded = request.headers.get('X-Forwarded-For', '')
    if forwarded:
        return forwarded.split(',')[0].strip()[:64]
    return (request.remote_addr or 'unknown')[:64]


def _is_safe_url(value, allow_empty=True):
    if value is None or value == '':
        return allow_empty
    if not isinstance(value, str):
        return False
    return bool(_SAFE_URL_RE.match(value.strip()))


def _safe_int(value, default=0):
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ", 1)[1].strip()

        if not token:
            return jsonify({'message': 'Token is missing!'}), 401

        try:
            signing_secret = _get_jwt_secret()
            data = jwt.decode(
                token,
                signing_secret,
                algorithms=["HS256"],
                issuer=_TOKEN_ISSUER,
            )
            user_id = data.get('id')
            if not isinstance(user_id, int):
                return jsonify({'message': 'Token is invalid!'}), 401
            current_user = db.session.get(AdminUser, user_id)
            if not current_user:
                return jsonify({'message': 'Invalid user token!'}), 401
            expected_ver = _password_version(current_user.password_hash, signing_secret)
            token_ver = data.get('ver') or ''
            if not isinstance(token_ver, str) or not hmac.compare_digest(token_ver, expected_ver):
                return jsonify({'message': 'Session invalidated!'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired!'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Token is invalid!'}), 401

        return f(current_user, *args, **kwargs)

    return decorated


# --- AUTH ROUTES ---

@api.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip().lower()
    password = data.get('password') or ''
    if not username or not isinstance(password, str) or not password:
        return jsonify({'message': 'Username and password are required!'}), 400

    now = _utc_now()
    bucket = f"login:{_client_ip()}:{username}"[:200]
    attempt = LoginAttempt.query.filter_by(bucket=bucket).first()

    if attempt and attempt.locked_until and _as_utc(attempt.locked_until) > now:
        remaining_mins = max(1, int((_as_utc(attempt.locked_until) - now).total_seconds() // 60) + 1)
        return jsonify({'message': f'Too many failed login attempts. Try again in {remaining_mins} minute(s).'}), 429

    user = AdminUser.query.filter_by(username=username).first()
    if not user:
        # Run dummy hash check so timing does not leak whether the username exists.
        try:
            check_password_hash(_DUMMY_HASH, password)
        except Exception:
            pass
        valid = False
    else:
        valid = user.check_password(password)

    if not valid:
        if not attempt:
            attempt = LoginAttempt(bucket=bucket, failures=1, window_start=now)
            db.session.add(attempt)
        else:
            window_age = (now - _as_utc(attempt.window_start)).total_seconds()
            if window_age > _LOCKOUT_SECONDS:
                attempt.failures = 1
                attempt.window_start = now
                attempt.locked_until = None
            else:
                attempt.failures += 1
            if attempt.failures >= _MAX_LOGIN_FAILURES:
                attempt.locked_until = now + datetime.timedelta(seconds=_LOCKOUT_SECONDS)
        db.session.commit()
        return jsonify({'message': 'Invalid credentials!'}), 401

    if attempt:
        db.session.delete(attempt)
        db.session.commit()

    signing_secret = _get_jwt_secret()
    token = jwt.encode({
        'id': user.id,
        'username': user.username,
        'ver': _password_version(user.password_hash, signing_secret),
        'iss': _TOKEN_ISSUER,
        'jti': secrets.token_hex(12),
        'exp': now + datetime.timedelta(hours=8),
    }, signing_secret, algorithm="HS256")

    return jsonify({
        'token': token,
        'username': user.username
    }), 200

@api.route('/auth/verify', methods=['GET'])
@token_required
def verify_token(current_user):
    return jsonify({
        'status': 'valid',
        'username': current_user.username
    }), 200


# --- PROJECT ROUTES ---

@api.route('/projects', methods=['GET'])
def get_projects():
    projects = Project.query.order_by(Project.display_order.asc(), Project.id.asc()).all()
    return jsonify([p.to_dict() for p in projects]), 200

@api.route('/projects', methods=['POST'])
@token_required
def add_project(current_user):
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    bio = (data.get('bio') or '').strip()
    img = (data.get('img') or '').strip()
    preview_link = (data.get('previewLink') or '').strip() or None
    code_link = (data.get('codeLink') or '').strip() or None

    if not name or not bio or not img:
        return jsonify({'message': 'Name, bio, and img are required!'}), 400
    if not (_is_safe_url(img, False) and _is_safe_url(preview_link) and _is_safe_url(code_link)):
        return jsonify({'message': 'Invalid URL protocol!'}), 400

    new_project = Project(
        name=name[:150],
        bio=bio[:4000],
        img=img[:300],
        previewLink=preview_link[:300] if preview_link else None,
        codeLink=code_link[:300] if code_link else None,
        display_order=_safe_int(data.get('display_order'), 0)
    )
    db.session.add(new_project)
    db.session.commit()
    return jsonify(new_project.to_dict()), 201

@api.route('/projects/<int:project_id>', methods=['PUT'])
@token_required
def update_project(current_user, project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'message': 'Project not found!'}), 404

    data = request.get_json(silent=True)
    if not data:
        return jsonify({'message': 'No input data provided!'}), 400

    img = data.get('img', project.img)
    preview_link = data.get('previewLink', project.previewLink)
    code_link = data.get('codeLink', project.codeLink)
    if not (_is_safe_url(img, False) and _is_safe_url(preview_link) and _is_safe_url(code_link)):
        return jsonify({'message': 'Invalid URL protocol!'}), 400

    project.name = (data.get('name', project.name) or project.name).strip()[:150]
    project.bio = (data.get('bio', project.bio) or project.bio).strip()[:4000]
    project.img = img.strip()[:300]
    project.previewLink = preview_link.strip()[:300] if isinstance(preview_link, str) and preview_link.strip() else None
    project.codeLink = code_link.strip()[:300] if isinstance(code_link, str) and code_link.strip() else None
    project.display_order = _safe_int(data.get('display_order'), project.display_order)

    db.session.commit()
    return jsonify(project.to_dict()), 200

@api.route('/projects/<int:project_id>', methods=['DELETE'])
@token_required
def delete_project(current_user, project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({'message': 'Project not found!'}), 404
        
    db.session.delete(project)
    db.session.commit()
    return jsonify({'message': 'Project deleted successfully!'}), 200


# --- SKILL ROUTES ---

@api.route('/skills', methods=['GET'])
def get_skills():
    skills = Skill.query.order_by(Skill.display_order.asc(), Skill.id.asc()).all()
    return jsonify([s.to_dict() for s in skills]), 200

@api.route('/skills', methods=['POST'])
@token_required
def add_skill(current_user):
    data = request.get_json()
    if not data or not data.get('name') or not data.get('category'):
        return jsonify({'message': 'Name and category are required!'}), 400
        
    new_skill = Skill(
        name=data.get('name'),
        category=data.get('category'),
        icon_class=data.get('icon_class'),
        display_order=data.get('display_order', 0)
    )
    db.session.add(new_skill)
    db.session.commit()
    return jsonify(new_skill.to_dict()), 201

@api.route('/skills/<int:skill_id>', methods=['PUT'])
@token_required
def update_skill(current_user, skill_id):
    skill = db.session.get(Skill, skill_id)
    if not skill:
        return jsonify({'message': 'Skill not found!'}), 404
        
    data = request.get_json()
    if not data:
        return jsonify({'message': 'No input data provided!'}), 400
        
    skill.name = data.get('name', skill.name)
    skill.category = data.get('category', skill.category)
    skill.icon_class = data.get('icon_class', skill.icon_class)
    skill.display_order = data.get('display_order', skill.display_order)
    
    db.session.commit()
    return jsonify(skill.to_dict()), 200

@api.route('/skills/<int:skill_id>', methods=['DELETE'])
@token_required
def delete_skill(current_user, skill_id):
    skill = db.session.get(Skill, skill_id)
    if not skill:
        return jsonify({'message': 'Skill not found!'}), 404
        
    db.session.delete(skill)
    db.session.commit()
    return jsonify({'message': 'Skill deleted successfully!'}), 200


# --- CONTACT ROUTES ---

@api.route('/contact', methods=['POST'])
def create_message():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip()
    message = (data.get('message') or '').strip()
    if not name or not email or not message:
        return jsonify({'message': 'Name, email, and message are required!'}), 400
    if not _EMAIL_RE.match(email):
        return jsonify({'message': 'Please enter a valid email address.'}), 400

    new_message = ContactMessage(
        name=name[:100],
        email=email[:120],
        message=message[:4000]
    )
    db.session.add(new_message)
    db.session.commit()
    return jsonify({'message': 'Message sent successfully!'}), 201

@api.route('/contact', methods=['GET'])
@token_required
def get_messages(current_user):
    messages = ContactMessage.query.order_by(ContactMessage.created_at.desc()).all()
    return jsonify([m.to_dict() for m in messages]), 200

@api.route('/contact/<int:msg_id>', methods=['DELETE'])
@token_required
def delete_message(current_user, msg_id):
    msg = db.session.get(ContactMessage, msg_id)
    if not msg:
        return jsonify({'message': 'Message not found!'}), 404
        
    db.session.delete(msg)
    db.session.commit()
    return jsonify({'message': 'Message deleted successfully!'}), 200

@api.route('/contact/<int:msg_id>/read', methods=['PUT'])
@token_required
def mark_message_read(current_user, msg_id):
    msg = db.session.get(ContactMessage, msg_id)
    if not msg:
        return jsonify({'message': 'Message not found!'}), 404
        
    data = request.get_json()
    msg.read = data.get('read', True)
    db.session.commit()
    return jsonify(msg.to_dict()), 200


# --- SITE UPDATE & VISITOR ANSWER ROUTES ---

_ALLOWED_UPDATE_TYPES = {'blocking', 'dismissible', 'question'}


@api.route('/site-update', methods=['GET'])
def get_active_site_update():
    active = SiteUpdate.query.filter_by(is_active=True).order_by(SiteUpdate.id.desc()).first()
    if not active:
        return jsonify({'active': False, 'update': None}), 200
    return jsonify({'active': True, 'update': active.to_dict()}), 200


@api.route('/site-update/answer', methods=['POST'])
def submit_site_update_answer():
    data = request.get_json(silent=True) or {}
    answer = (data.get('answer') or '').strip()
    responder_name = (data.get('responder_name') or '').strip()[:100] or None
    update_id = _safe_int(data.get('update_id'), 0) or None

    if not answer:
        return jsonify({'message': 'Please enter an answer before submitting.'}), 400

    question_text = None
    if update_id:
        upd = db.session.get(SiteUpdate, update_id)
        if upd:
            question_text = upd.message

    if not question_text:
        active = SiteUpdate.query.filter_by(is_active=True).order_by(SiteUpdate.id.desc()).first()
        if active:
            update_id = active.id
            question_text = active.message

    resp = SiteUpdateResponse(
        update_id=update_id,
        question_text=question_text,
        responder_name=responder_name,
        answer=answer[:2000],
    )
    db.session.add(resp)
    db.session.commit()
    return jsonify({'message': 'Answer submitted successfully!', 'response': resp.to_dict()}), 201


@api.route('/admin/site-update', methods=['GET'])
@token_required
def admin_get_site_update(current_user):
    active = SiteUpdate.query.filter_by(is_active=True).order_by(SiteUpdate.id.desc()).first()
    responses = SiteUpdateResponse.query.order_by(SiteUpdateResponse.created_at.desc(), SiteUpdateResponse.id.desc()).all()
    return jsonify({
        'active_update': active.to_dict() if active else None,
        'responses': [r.to_dict() for r in responses],
    }), 200


@api.route('/admin/site-update', methods=['POST'])
@token_required
def admin_set_site_update(current_user):
    data = request.get_json(silent=True) or {}
    message = (data.get('message') or '').strip()
    update_type = (data.get('update_type') or 'blocking').strip().lower()

    if not message:
        return jsonify({'message': 'Update message is required!'}), 400
    if update_type not in _ALLOWED_UPDATE_TYPES:
        return jsonify({'message': 'Invalid update type!'}), 400

    SiteUpdate.query.filter_by(is_active=True).update({'is_active': False})
    new_update = SiteUpdate(
        message=message[:2000],
        update_type=update_type,
        is_active=True,
    )
    db.session.add(new_update)
    db.session.commit()
    return jsonify({'active_update': new_update.to_dict()}), 201


@api.route('/admin/site-update', methods=['DELETE'])
@token_required
def admin_clear_site_update(current_user):
    SiteUpdate.query.filter_by(is_active=True).update({'is_active': False})
    db.session.commit()
    return jsonify({'message': 'Site update cleared! Website is back to normal.'}), 200


@api.route('/admin/site-update/responses/<int:resp_id>', methods=['DELETE'])
@token_required
def admin_delete_site_update_response(current_user, resp_id):
    resp = db.session.get(SiteUpdateResponse, resp_id)
    if not resp:
        return jsonify({'message': 'Answer not found!'}), 404
    db.session.delete(resp)
    db.session.commit()
    return jsonify({'message': 'Answer deleted!'}), 200


# --- EDITABLE SITE CONTENT (HERO, ABOUT, JOURNEY) ---

_DEFAULT_SITE_CONTENT = {
    'hero': {
        'wordmark': 'OM SHUKLA',
        'kicker': 'Om Shukla',
        'title': 'Full Stack Backend Developer & Python Engineer',
        'desc': 'Developing clean, secure server architectures. Crafting dynamic RESTful APIs and modern frontend interfaces.',
    },
    'about': {
        'lead': 'Dedicated software engineer focused on building robust backends, secure APIs, and responsive layouts.',
        'location': 'Akbarpur, Kanpur Dehat, Uttar Pradesh',
        'paragraph1': 'I am a Full Stack Backend Developer specializing in Python, Flask, SQL, and database design. I focus heavily on building scalable server structures, implementing secure session handling loops, and writing structured RESTful APIs that connect seamlessly to modern frontend layouts.',
        'paragraph2': 'My educational and professional internships have equipped me with hands-on experience in dynamic routing, database modeling (SQLAlchemy, PostgreSQL, SQLite), and web security simulations (including cyber simulations from Deloitte). I hold a passion for clean, modular code bases and 100% optimized rendering performance.',
    },
    'journey': [
        {
            'id': 'cognevance',
            'date': 'Jun 2026 — Present',
            'year': '26',
            'title': 'Full Stack Backend Developer Intern',
            'org': 'Cognevance Technology',
            'desc': 'Developing full-stack web applications utilizing Python, Flask, and SQL. Focusing on building secure authentication filters, session handling validation loops, and crafting robust RESTful APIs.',
        },
        {
            'id': 'codec',
            'date': 'Jun 2026 — Jul 2026',
            'year': '26',
            'title': 'Python Developer Intern',
            'org': 'Codec Technologies',
            'desc': 'Engineered Flask web applications utilizing dynamic routing structures and Jinja2 templates. Designed relational database schemas with SQLite, and managed backend CRUD operations cleanly.',
        },
    ],
}


def _merge_site_content(raw):
    merged = copy.deepcopy(_DEFAULT_SITE_CONTENT)
    if not isinstance(raw, dict):
        return merged

    for section in ('hero', 'about'):
        if isinstance(raw.get(section), dict):
            for k, default_val in merged[section].items():
                val = raw[section].get(k)
                if isinstance(val, str) and val.strip():
                    merged[section][k] = val.strip()

    if isinstance(raw.get('journey'), list):
        cleaned = []
        for idx, item in enumerate(raw['journey']):
            if not isinstance(item, dict):
                continue
            title = str(item.get('title') or '').strip()
            org = str(item.get('org') or '').strip()
            if not title and not org:
                continue
            cleaned.append({
                'id': str(item.get('id') or f'entry-{idx + 1}').strip(),
                'date': str(item.get('date') or '').strip(),
                'year': str(item.get('year') or '').strip()[:6],
                'title': title,
                'org': org,
                'desc': str(item.get('desc') or '').strip(),
            })
        if cleaned:
            merged['journey'] = cleaned

    return merged


def _load_site_content():
    row = db.session.get(AppSetting, 'site_content')
    if not row or not row.value:
        return copy.deepcopy(_DEFAULT_SITE_CONTENT)
    try:
        parsed = json.loads(row.value)
        return _merge_site_content(parsed)
    except Exception:
        return copy.deepcopy(_DEFAULT_SITE_CONTENT)


@api.route('/site-content', methods=['GET'])
def get_site_content():
    return jsonify(_load_site_content()), 200


@api.route('/admin/site-content', methods=['PUT'])
@token_required
def admin_update_site_content(current_user):
    data = request.get_json(silent=True) or {}
    merged = _merge_site_content(data)
    serialized = json.dumps(merged)

    row = db.session.get(AppSetting, 'site_content')
    if row:
        row.value = serialized
    else:
        row = AppSetting(key='site_content', value=serialized)
        db.session.add(row)
    db.session.commit()
    return jsonify({'message': 'Site content saved!', 'content': merged}), 200


@api.route('/admin/site-content/reset', methods=['POST'])
@token_required
def admin_reset_site_content(current_user):
    row = db.session.get(AppSetting, 'site_content')
    if row:
        db.session.delete(row)
        db.session.commit()
    return jsonify({'message': 'Site content reset to defaults!', 'content': copy.deepcopy(_DEFAULT_SITE_CONTENT)}), 200


# --- RESUME (PDF UPLOAD OR EXTERNAL URL) ---

_MAX_RESUME_BYTES = 8 * 1024 * 1024


def _resume_file_path():
    uploads_dir = os.path.join(current_app.instance_path, 'uploads')
    os.makedirs(uploads_dir, exist_ok=True)
    return os.path.join(uploads_dir, 'resume.pdf')


def _load_resume_config():
    row = db.session.get(AppSetting, 'resume_config')
    cfg = {'has_pdf': False, 'url': '', 'filename': 'Om_Shukla_Resume.pdf', 'is_uploaded': False, 'updated_at': None}
    if row and row.value:
        try:
            parsed = json.loads(row.value)
            if isinstance(parsed, dict):
                cfg.update(parsed)
        except Exception:
            pass
    if cfg.get('is_uploaded') and not os.path.exists(_resume_file_path()):
        cfg['has_pdf'] = False
        cfg['url'] = ''
        cfg['is_uploaded'] = False
    return cfg


def _save_resume_config(cfg):
    serialized = json.dumps(cfg)
    row = db.session.get(AppSetting, 'resume_config')
    if row:
        row.value = serialized
    else:
        row = AppSetting(key='resume_config', value=serialized)
        db.session.add(row)
    db.session.commit()


@api.route('/resume', methods=['GET'])
def get_resume_info():
    return jsonify(_load_resume_config()), 200


@api.route('/resume/file', methods=['GET'])
def serve_resume_file():
    path = _resume_file_path()
    if not os.path.exists(path):
        return jsonify({'message': 'No uploaded resume found.'}), 404
    cfg = _load_resume_config()
    as_download = request.args.get('download') == '1'
    return send_file(
        path,
        mimetype='application/pdf',
        as_attachment=as_download,
        download_name=cfg.get('filename') or 'Om_Shukla_Resume.pdf',
    )


@api.route('/admin/resume/upload', methods=['POST'])
@token_required
def admin_upload_resume(current_user):
    file = request.files.get('file')
    if not file or not file.filename:
        return jsonify({'message': 'Please select a PDF file.'}), 400
    data = file.read(_MAX_RESUME_BYTES + 1)
    if len(data) > _MAX_RESUME_BYTES:
        return jsonify({'message': 'PDF file must be 8 MB or smaller.'}), 400
    if not data.startswith(b'%PDF-'):
        return jsonify({'message': 'Invalid file format. Please upload a valid PDF.'}), 400

    path = _resume_file_path()
    with open(path, 'wb') as f:
        f.write(data)

    safe_name = os.path.basename(file.filename).strip() or 'Om_Shukla_Resume.pdf'
    if not safe_name.lower().endswith('.pdf'):
        safe_name = f'{safe_name}.pdf'

    cfg = {
        'has_pdf': True,
        'url': '/api/resume/file',
        'filename': safe_name,
        'is_uploaded': True,
        'updated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    _save_resume_config(cfg)
    return jsonify({'message': 'Resume PDF uploaded!', 'resume': cfg}), 201


@api.route('/admin/resume', methods=['PUT'])
@token_required
def admin_set_resume_url(current_user):
    data = request.get_json(silent=True) or {}
    url = (data.get('url') or '').strip()
    filename = (data.get('filename') or 'Om_Shukla_Resume.pdf').strip() or 'Om_Shukla_Resume.pdf'
    if not url or not (url.startswith('https://') or url.startswith('http://') or url.startswith('/')):
        return jsonify({'message': 'Please provide a valid http(s):// or / path URL.'}), 400

    cfg = {
        'has_pdf': True,
        'url': url,
        'filename': filename,
        'is_uploaded': False,
        'updated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    _save_resume_config(cfg)
    return jsonify({'message': 'Resume link saved!', 'resume': cfg}), 200


@api.route('/admin/resume', methods=['DELETE'])
@token_required
def admin_clear_resume(current_user):
    path = _resume_file_path()
    if os.path.exists(path):
        try:
            os.remove(path)
        except OSError:
            pass
    row = db.session.get(AppSetting, 'resume_config')
    if row:
        db.session.delete(row)
        db.session.commit()
    return jsonify({'message': 'Custom resume removed. Live ATS resume view is active.'}), 200
