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
-- (Fabricated seed data removed to enforce strict reliance on real historical data or simulation)
