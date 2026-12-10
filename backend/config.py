import os
import ssl
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from sqlalchemy.pool import NullPool


def _has_module(name):
    try:
        __import__(name)
        return True
    except ImportError:
        return False


def _configure_database():
    default_db = "postgresql://neondb_owner:npg_9nVGJgI2fitQ@ep-long-smoke-at1guqmu-pooler.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require"
    db_url = os.environ.get('DATABASE_URL', default_db)

    if db_url and db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)

    engine_options = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
    }
    if os.environ.get('VERCEL'):
        engine_options = {"poolclass": NullPool}

    # Prefer psycopg2 if present locally, otherwise pure-Python pg8000 (Vercel serverless safe).
    if db_url and db_url.startswith("postgresql://"):
        parsed = urlparse(db_url)
        use_pg8000 = not _has_module('psycopg2') and _has_module('pg8000')
        if use_pg8000:
            query_pairs = [
                (k, v)
                for k, v in parse_qsl(parsed.query, keep_blank_values=True)
                if k not in ('sslmode', 'channel_binding')
            ]
            db_url = urlunparse(parsed._replace(scheme='postgresql+pg8000', query=urlencode(query_pairs)))
            engine_options["connect_args"] = {"ssl_context": ssl.create_default_context()}
        else:
            query_pairs = [
                (k, v)
                for k, v in parse_qsl(parsed.query, keep_blank_values=True)
                if k != 'channel_binding'
            ]
            db_url = urlunparse(parsed._replace(query=urlencode(query_pairs)))

    return db_url, engine_options


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or os.urandom(32).hex()
    SQLALCHEMY_DATABASE_URI, SQLALCHEMY_ENGINE_OPTIONS = _configure_database()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', '')
