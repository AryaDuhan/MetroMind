-- Create Tables

CREATE TABLE IF NOT EXISTS train_health (
    train_id VARCHAR(50) PRIMARY KEY,
    overall_health FLOAT,
    components JSONB,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fleet_plan (
    id SERIAL PRIMARY KEY,
    train_id VARCHAR(50),
    current_station VARCHAR(100),
    next_station VARCHAR(100),
    status VARCHAR(50), -- Service, Standby, Maintenance
    bay_id INT,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS esg_metrics (
    id SERIAL PRIMARY KEY,
    carbon_avoided_tons FLOAT,
    energy_efficiency FLOAT,
    regenerated_mwh FLOAT,
    green_score FLOAT,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS passenger_demand (
    id SERIAL PRIMARY KEY,
    station_name VARCHAR(100),
    crowd_level INT,
    passenger_count INT,
    avg_wait_time FLOAT,
    trend VARCHAR(20),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_train_health_updated ON train_health(last_updated);
CREATE INDEX IF NOT EXISTS idx_fleet_plan_generated ON fleet_plan(generated_at);

CREATE TABLE IF NOT EXISTS advertiser_contracts (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    contracted_hours INT,
    exposed_hours INT,
    revenue_target FLOAT,
    revenue_earned FLOAT
);

CREATE TABLE IF NOT EXISTS ad_campaigns (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    advertiser_id VARCHAR(50),
    status VARCHAR(20),
    achieved_percent INT,
    in_charge VARCHAR(100),
    ad_type VARCHAR(50),
    trains TEXT[],
    prediction_target_date DATE,
    alerts TEXT[]
);

CREATE TABLE IF NOT EXISTS maintenance_work_orders (
    work_order_id VARCHAR(50) PRIMARY KEY,
    train_id VARCHAR(50),
    component VARCHAR(50),
    description TEXT,
    status VARCHAR(50),
    priority VARCHAR(20),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scheduled_date TIMESTAMP,
    assigned_to VARCHAR(100)
);

-- Seed Data Insertion

-- 1. Train Health Seed Data
INSERT INTO train_health (train_id, overall_health, components) VALUES
('T-001', 94.5, '{"brakes": 96, "doors": 92, "hvac": 95, "motor": 98, "suspension": 91, "signaling": 95}'::jsonb),
('T-002', 88.0, '{"brakes": 85, "doors": 90, "hvac": 88, "motor": 92, "suspension": 84, "signaling": 89}'::jsonb),
('T-003', 64.0, '{"brakes": 42, "doors": 88, "hvac": 70, "motor": 65, "suspension": 60, "signaling": 59}'::jsonb),
('T-004', 92.0, '{"brakes": 94, "doors": 90, "hvac": 91, "motor": 95, "suspension": 88, "signaling": 94}'::jsonb),
('T-005', 78.5, '{"brakes": 72, "doors": 82, "hvac": 79, "motor": 85, "suspension": 76, "signaling": 77}'::jsonb),
('T-006', 96.0, '{"brakes": 98, "doors": 95, "hvac": 96, "motor": 97, "suspension": 94, "signaling": 96}'::jsonb),
('T-007', 55.0, '{"brakes": 38, "doors": 65, "hvac": 50, "motor": 58, "suspension": 52, "signaling": 67}'::jsonb),
('T-008', 91.0, '{"brakes": 90, "doors": 93, "hvac": 89, "motor": 94, "suspension": 90, "signaling": 90}'::jsonb),
('T-009', 89.5, '{"brakes": 88, "doors": 91, "hvac": 90, "motor": 92, "suspension": 87, "signaling": 89}'::jsonb),
('T-010', 95.0, '{"brakes": 96, "doors": 94, "hvac": 95, "motor": 96, "suspension": 93, "signaling": 96}'::jsonb)
ON CONFLICT (train_id) DO UPDATE SET overall_health = EXCLUDED.overall_health, components = EXCLUDED.components;

-- 2. Fleet Plan Seed Data
INSERT INTO fleet_plan (train_id, current_station, next_station, status, bay_id) VALUES
('T-001', 'Aluva', 'Pulinchodu', 'Service', 1),
('T-002', 'Kalamassery', 'CUSAT', 'Service', 2),
('T-003', 'Muttom Depot', 'Muttom Depot', 'Maintenance', 5),
('T-004', 'Edapally', 'Changampuzha Park', 'Service', 3),
('T-005', 'Palarivattom', 'JLN Stadium', 'Standby', 4),
('T-006', 'MG Road', 'Maharajas College', 'Service', 1),
('T-007', 'Muttom Depot', 'Muttom Depot', 'Maintenance', 6),
('T-008', 'Vytila', 'Thykoodam', 'Service', 2),
('T-009', 'Pettah', 'Vadakkekotta', 'Service', 3),
('T-010', 'SN Junction', 'Tripunithura', 'Service', 4);

-- 3. ESG Metrics Seed Data
INSERT INTO esg_metrics (carbon_avoided_tons, energy_efficiency, regenerated_mwh, green_score) VALUES
(1250.5, 92.4, 450.2, 88.5);

-- 4. Passenger Demand Seed Data
INSERT INTO passenger_demand (station_name, crowd_level, passenger_count, avg_wait_time, trend) VALUES
('Aluva', 4, 3420, 2.5, 'UP'),
('Edapally', 5, 5180, 3.8, 'UP'),
('MG Road', 4, 4290, 2.8, 'STABLE'),
('Vytila', 3, 2850, 2.1, 'DOWN'),
('Maharajas College', 4, 3810, 2.6, 'UP'),
('Pettah', 2, 1640, 1.8, 'STABLE');

-- 5. Advertiser Contracts Seed Data
INSERT INTO advertiser_contracts (id, name, contracted_hours, exposed_hours, revenue_target, revenue_earned) VALUES
('C-101', 'Kochi Smart City Corp', 1200, 1080, 500000, 465000),
('C-102', 'LuLu International Mall', 2000, 1940, 850000, 825000),
('C-103', 'Federal Bank Ltd', 1500, 1420, 600000, 570000);

-- 6. Ad Campaigns Seed Data
INSERT INTO ad_campaigns (id, name, advertiser_id, status, achieved_percent, in_charge, ad_type, trains, prediction_target_date, alerts) VALUES
('CAMP-01', 'LuLu Monsoon Shopping Festival', 'C-102', 'Active', 92, 'Ananya Nair', 'Wrap Ad', ARRAY['T-001', 'T-004', 'T-006'], '2026-08-15', ARRAY['High peak exposure achieved']),
('CAMP-02', 'Federal Bank Digital Banking', 'C-103', 'Active', 87, 'Rohan Verma', 'Internal Digital Display', ARRAY['T-002', 'T-008'], '2026-09-01', ARRAY[]::TEXT[]);

-- 7. Maintenance Work Orders Seed Data
INSERT INTO maintenance_work_orders (work_order_id, train_id, component, description, status, priority, scheduled_date, assigned_to) VALUES
('WO-901', 'T-003', 'Brakes', 'Replace front pneumatic friction brake pads', 'In Progress', 'High', CURRENT_TIMESTAMP + INTERVAL '1 day', 'K. Suresh (Lead Tech)'),
('WO-902', 'T-007', 'Brakes', 'Calibrate brake pressure sensor unit', 'Pending', 'Critical', CURRENT_TIMESTAMP + INTERVAL '2 days', 'M. Rahul');
