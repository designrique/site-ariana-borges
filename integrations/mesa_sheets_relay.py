"""Private, event-driven Mesa -> Sheets bridge. Google credentials never leave this host."""
import hmac
import importlib
import json
import os
import re
import sys
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from typing import cast
from urllib.parse import quote
from uuid import UUID
from zoneinfo import ZoneInfo

SHEET = '1H7NplClJU5YTaCscpAehDxnLOpVoAT9Zf_nI9rd6DUY'
TAB = 'Pagamentos confirmados'
API = 'https://sheets.googleapis.com/v4/spreadsheets/' + SHEET
HEADERS = ['Nome', 'E-mail', 'Cadastro do pedido (Recife)', 'Valor do pedido (R$)', 'Status do pagamento', 'ID do pedido', 'ID da transação', 'Fatura', 'Status do envio do e-mail', 'Observações']

def row_for(order):
    if not isinstance(order, dict) or order.get('paid') is not True or order.get('product') != 'mesa-salomao-2026' or order.get('amount') != 69800:
        raise ValueError('Not a verified Mesa payment')
    oid = order.get('id', '')
    if not isinstance(oid, str) or not oid.startswith('mesa-salomao-2026-'):
        raise ValueError('Invalid order')
    uid = oid.removeprefix('mesa-salomao-2026-')
    parsed = UUID(uid)
    if parsed.version != 4 or str(parsed) != uid:
        raise ValueError('Invalid order UUID')
    customer = order.get('customer')
    if not isinstance(customer, dict):
        raise ValueError('Invalid customer')
    name, email = customer.get('name'), customer.get('email')
    if not isinstance(name, str) or not 2 <= len(name) <= 120 or not isinstance(email, str) or len(email) > 254 or not re.fullmatch(r'[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+', email):
        raise ValueError('Invalid customer')
    for key in ('transaction', 'slug'):
        if not isinstance(order.get(key), str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,160}', order[key]):
            raise ValueError('Invalid payment reference')
    created = order.get('createdAt')
    if not isinstance(created, str) or len(created) > 64:
        raise ValueError('Invalid creation date')
    at = datetime.fromisoformat(created.replace('Z', '+00:00'))
    if at.utcoffset() is None:
        raise ValueError('Creation date needs timezone')
    notification = {'sent': 'Enviado ao provedor', 'failed': 'Falhou', 'sending': 'Entrega incerta', 'uncertain': 'Entrega incerta'}.get(order.get('notification'), 'Não configurado')
    return [name, email, at.astimezone(ZoneInfo('America/Recife')).strftime('%d/%m/%Y %H:%M:%S'), order['amount'] / 100, 'Pagamento confirmado', oid, order['transaction'], order['slug'], notification, '']

def sync_row(order, session, tab=TAB):
    row = row_for(order)
    if tab != TAB:
        row[-1] = 'TESTE TECNICO, SEM PAGAMENTO REAL; aba temporaria'
    values = API + '/values/'
    response = session.get(values + quote(f"'{tab}'!F2:F", safe=''), timeout=10, allow_redirects=False, params={'valueRenderOption': 'UNFORMATTED_VALUE'})
    response.raise_for_status()
    if any(v and v[0] == order['id'] for v in response.json().get('values', [])):
        return {'synced': True, 'order_id': order['id'], 'existing': True}
    response = session.post(values + quote(f"'{tab}'!A:J", safe='') + ':append', timeout=10, allow_redirects=False, params={'valueInputOption': 'RAW', 'insertDataOption': 'INSERT_ROWS'}, json={'values': [row]})
    response.raise_for_status()
    target = response.json()['updates']['updatedRange']
    checked = session.get(values + quote(target, safe=''), timeout=10, allow_redirects=False, params={'valueRenderOption': 'UNFORMATTED_VALUE'})
    checked.raise_for_status()
    actual = checked.json().get('values', [[]])[0]
    if actual + [''] * (len(row) - len(actual)) != row:
        raise RuntimeError('Sheet write readback mismatch')
    return {'synced': True, 'order_id': order['id'], 'existing': False}

class Handler(BaseHTTPRequestHandler):
    @property
    def relay(self) -> 'RelayServer':
        return cast('RelayServer', self.server)
    def respond(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The producer reconciles a timed-out append by order ID.
    def do_GET(self):
        self.respond(200 if self.path == '/health' else 404, {'ok': self.path == '/health', 'release': Path(__file__).parent.name})
    def do_POST(self):
        if self.path != '/mesa-paid':
            return self.respond(404, {'error': 'Not found'})
        if not hmac.compare_digest(self.headers.get('Authorization', '').encode(), ('Bearer ' + self.relay.token).encode()):
            return self.respond(401, {'error': 'Unauthorized'})
        try:
            self.connection.settimeout(5)
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 8192 or self.headers.get('Content-Type', '').split(';')[0] != 'application/json':
                raise ValueError('Invalid body')
            order = json.loads(self.rfile.read(length))
            row_for(order)
        except (ValueError, TypeError, TimeoutError):
            return self.respond(422, {'error': 'Invalid verified-payment event'})
        # ponytail: one bridge instance serializes lookup+append; IDs scan is O(n), use a database only if volume warrants it.
        if not self.relay.sync_lock.acquire(timeout=2):
            return self.respond(503, {'error': 'Retry later'})
        try:
            self.respond(200, sync_row(order, self.relay.session, self.relay.tab))
        except Exception as error:
            print('MESA_SHEETS_RETRY', type(error).__name__, flush=True)
            self.respond(503, {'error': 'Sheet sync pending'})
        finally:
            self.relay.sync_lock.release()
    def log_message(self, format, *args):
        pass  # Do not log request bodies, tokens, names or emails.

class RelayServer(ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, address, token, session, tab=TAB):
        super().__init__(address, Handler)
        self.token, self.session, self.tab = token, session, tab
        self.sync_lock = Lock()

if __name__ == '__main__':
    token = os.environ['MESA_RELAY_TOKEN']
    if len(token) < 32:
        raise RuntimeError('A dedicated strong token is required')
    sys.path.insert(0, '/root/.hermes/skills/productivity/google-workspace/scripts')
    get_credentials = importlib.import_module('google_api').get_credentials
    from google.auth.transport.requests import AuthorizedSession
    session = AuthorizedSession(get_credentials())
    check = session.get(API + '/values/' + quote(f"'{TAB}'!A1:J1", safe=''), timeout=10)
    check.raise_for_status()
    if check.json().get('values') != [HEADERS]:
        raise RuntimeError('Unexpected destination sheet schema')
    print('MESA_SHEETS_READY', Path(__file__).parent.name, flush=True)
    RelayServer(('100.101.198.46', 9148), token, session).serve_forever()