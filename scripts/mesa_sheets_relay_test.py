"""python3 scripts/mesa_sheets_relay_test.py: real local HTTP, fake Google only."""
import importlib.util
import json
from pathlib import Path
from threading import Thread
from types import SimpleNamespace
from urllib.request import Request, urlopen
from urllib.error import HTTPError

source = Path(__file__).resolve().parents[1] / 'integrations/mesa_sheets_relay.py'
assert source.exists(), 'Private Sheets relay is not implemented'
spec = importlib.util.spec_from_file_location('relay', source)
assert spec is not None and spec.loader is not None
relay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(relay)

class FakeGoogle:
    def __init__(self):
        self.rows = []
        self.appends = 0
        self.timeout_after_append = False
    def get(self, url, **kwargs):
        assert url.startswith(relay.API)
        rows = [[r[5]] for r in self.rows] if 'F2%3AF' in url else self.rows[-1:]
        return SimpleNamespace(raise_for_status=lambda: None, json=lambda: {'values': rows})
    def post(self, url, **kwargs):
        assert kwargs['params']['valueInputOption'] == 'RAW'
        self.rows.extend(kwargs['json']['values'])
        self.appends += 1
        if self.timeout_after_append:
            self.timeout_after_append = False
            raise TimeoutError('response lost after append')
        return SimpleNamespace(raise_for_status=lambda: None, json=lambda: {'updates': {'updatedRange': "'Pagamentos confirmados'!A2:J2"}})

order = {'id': 'mesa-salomao-2026-00000000-0000-4000-8000-000000000001', 'product': 'mesa-salomao-2026', 'paid': True, 'amount': 69800, 'customer': {'name': '=TESTE, NAO CLIENTE', 'email': 'fixture@example.invalid'}, 'createdAt': '2026-12-16T15:00:00.000Z', 'transaction': 'fixture-transaction', 'slug': 'fixture-invoice', 'notification': 'sent'}
google = FakeGoogle()
server = relay.RelayServer(('127.0.0.1', 0), 'fixture-private-token', google)
thread = Thread(target=server.serve_forever, daemon=True); thread.start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/mesa-paid'
def send(payload, token='fixture-private-token'):
    req = Request(url, data=json.dumps(payload).encode(), headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
    try:
        with urlopen(req, timeout=5) as r: return r.status, json.load(r)
    except HTTPError as e: return e.code, json.load(e)
try:
    assert send(order, 'wrong-token')[0] == 401
    assert google.appends == 0
    for change in [{'paid': False}, {'paid': 1}, {'amount': 1}, {'product': 'clube'}, {'id': '../bad'}, {'transaction': ''}, {'slug': '../invoice'}, {'createdAt': '2026-12-16T15:00:00'}, {'customer': {'name': 'Teste', 'email': 'invalid'}}]:
        assert send({**order, **change})[0] == 422, change
        assert google.appends == 0
    status, result = send({**order, 'spreadsheetId': 'other', 'tab': 'other'})
    assert status == 200 and result['synced'] is True and result['order_id'] == order['id']
    assert google.appends == 1 and google.rows[0][0] == order['customer']['name']
    assert google.rows[0][3:6] == [698.0, 'Pagamento confirmado', order['id']]
    assert google.rows[0][8] == 'Enviado ao provedor'
    assert send(order)[0] == 200 and google.appends == 1
    equivalent = {**order, 'createdAt': '2026-12-16T18:00:00+03:00'}
    assert relay.row_for(equivalent)[2] == relay.row_for(order)[2]
    second = {**order, 'id': 'mesa-salomao-2026-00000000-0000-4000-8000-000000000002'}
    google.timeout_after_append = True
    assert send(second)[0] == 503
    assert google.appends == 2
    assert send(second)[0] == 200 and google.appends == 2
    print('RELAY_OK auth=blocked unpaid=blocked RAW=literal duplicate=0 timeout=reconciled timezone=consistent')
finally:
    server.shutdown(); server.server_close(); thread.join(timeout=3)
