import pandas as pd
import json
import zipfile
import os

out = {'delhi': {}, 'kochi': {}}

# Delhi Data
z_d = zipfile.ZipFile('data/dmrc_real_data.zip')
out['delhi']['totalTrains'] = 342
out['delhi']['totalStations'] = int(pd.read_csv(z_d.open('02_lines_specifications.csv'))['stations'].sum())
out['delhi']['readiness'] = 'N/A (Historical)'
out['delhi']['readinessChange'] = 'No live telemetry available'
out['delhi']['punctuality'] = 'N/A (Historical)'
out['delhi']['punctualityChange'] = 'No live telemetry available'
out['delhi']['activeTrains'] = 'N/A'
out['delhi']['activeTrainsChange'] = 'No live fleet tracking'
out['delhi']['criticalAlerts'] = 'See Maintenance'
out['delhi']['criticalAlertsChange'] = 'Logged via KPD history'

# Kochi Data
z_k = zipfile.ZipFile('data/kmrl_real_data.zip')
f = pd.read_csv(z_k.open('02_fleet_and_line_specs.csv'))
out['kochi']['totalTrains'] = int(f[f['parameter'] == 'fleet_size_trainsets']['value'].iloc[0])
out['kochi']['totalStations'] = int(len(pd.read_csv(z_k.open('01_stations_blueline.csv'))))
out['kochi']['readiness'] = 'N/A (Historical)'
out['kochi']['readinessChange'] = 'No live telemetry available'
out['kochi']['punctuality'] = 'N/A (Historical)'
out['kochi']['punctualityChange'] = 'No live telemetry available'
out['kochi']['activeTrains'] = 'N/A'
out['kochi']['activeTrainsChange'] = 'No live fleet tracking'
out['kochi']['criticalAlerts'] = 'None'
out['kochi']['criticalAlertsChange'] = 'No recent logs'

os.makedirs('scripts', exist_ok=True)
with open('scripts/kpi_metrics.json', 'w') as file:
    json.dump(out, file, indent=2)

print('Generated scripts/kpi_metrics.json')
