"""Explicit real-Google capability check in a temporary technical tab, never customer rows."""
import importlib
import importlib.util
import json
from pathlib import Path
import sys
from threading import Thread
from urllib.parse import quote
from urllib.request import Request, urlopen
from uuid import uuid4

sys.path.insert(0, '/root/.hermes/skills/productivity/google-workspace/scripts')
get_credentials = importlib.import_module('google_api').get_credentials
from google.auth.transport.requests import AuthorizedSession

spec = importlib.util.spec_from_file_location('relay', Path(__file__).resolve().parents[1] / 'integrations/mesa_sheets_relay.py')
assert spec and spec.loader
relay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(relay)
session = AuthorizedSession(get_credentials())

def api(method, suffix, **kwargs):
    r = session.request(method, relay.API + suffix, timeout=30, **kwargs)
    r.raise_for_status()
    return r.json()

before = api('GET', '/values/' + quote("'Pagamentos confirmados'!A:J", safe=''))
tab = 'TESTE TECNICO ' + uuid4().hex[:12]
created = api('POST', ':batchUpdate', json={'requests': [{'addSheet': {'properties': {'title': tab}}}]})
sheet_id = created['replies'][0]['addSheet']['properties']['sheetId']
server = None
try:
    api('PUT', '/values/' + quote(f"'{tab}'!A1:J1", safe=''), params={'valueInputOption': 'RAW'}, json={'values': [relay.HEADERS]})
    token = uuid4().hex + uuid4().hex
    server = relay.RelayServer(('127.0.0.1', 0), token, session, tab=tab)
    Thread(target=server.serve_forever, daemon=True).start()
    payload = {'id': 'mesa-salomao-2026-' + str(uuid4()), 'product': 'mesa-salomao-2026', 'paid': True, 'amount': 69800, 'customer': {'name': '=TESTE TECNICO SEM CLIENTE', 'email': 'teste@example.invalid'}, 'transaction': 'TESTE_SEM_PAGAMENTO', 'slug': 'TESTE_SEM_FATURA', 'createdAt': '2026-12-16T18:00:00Z', 'notification': 'not_configured'}
    def send():
        assert server is not None
        req = Request(f'http://127.0.0.1:{server.server_port}/mesa-paid', data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token})
        with urlopen(req, timeout=60) as response:
            return json.load(response)
    assert send()['existing'] is False
    assert send()['existing'] is True
    rows = api('GET', '/values/' + quote(f"'{tab}'!A2:J", safe=''), params={'valueRenderOption': 'UNFORMATTED_VALUE'})['values']
    assert len(rows) == 1 and rows[0][0] == '=TESTE TECNICO SEM CLIENTE'
    assert rows[0][5] == payload['id'] and 'SEM PAGAMENTO REAL' in rows[0][9]
    print('GOOGLE_CAPABILITY_OK real-write=readback RAW=literal duplicate=prevented technical-tab-only')
finally:
    if server:
        server.shutdown()
        server.server_close()
    api('POST', ':batchUpdate', json={'requests': [{'deleteSheet': {'sheetId': sheet_id}}]})
    metadata = api('GET', '', params={'fields': 'sheets.properties'})
    assert all(s['properties']['sheetId'] != sheet_id for s in metadata['sheets'])
    after = api('GET', '/values/' + quote("'Pagamentos confirmados'!A:J", safe=''))
    assert before == after, 'Customer tab changed during capability check'
    print('GOOGLE_CLEANUP_OK technical-tab-removed customer-tab=unchanged')
