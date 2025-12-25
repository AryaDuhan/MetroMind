# 🚇 MetroMind AI: Advanced Fleet Intelligence Platform

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.127-green)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11-blue)](https://www.python.org/)

> A mission-critical fleet intelligence platform designed for Next-Generation Metro Operations. Integrates real-time data ingestion, predictive analytics, and evolutionary algorithms to optimize train deployment, predict crowd surges, and forecast maintenance needs.

## 📋 Table of Contents

- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Core Modules](#-core-modules)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Installation & Setup](#-installation--setup)
- [API Documentation](#-api-documentation)

## ✨ Features

### 🎯 Core Capabilities

- **Real-Time Fleet Monitoring**: Live tracking of train positions, status, and health metrics
- **Predictive Analytics**: AI-powered crowd forecasting and demand prediction
- **Maintenance Intelligence**: Predictive maintenance using Weibull Survival Analysis
- **Fleet Optimization**: Genetic Algorithm-based deployment optimization
- **ESG Tracking**: Real-time sustainability metrics and carbon footprint analysis
- **Interactive 3D Visualization**: 3D fleet shadow and depot visualization
- **Branding & Revenue Management**: Campaign tracking and revenue optimization

### 🎨 User Interface

- **Modern Design**: Beautiful, responsive UI with dark/light mode support
- **Interactive Maps**: Real-time metro map with station details
- **Dashboard Analytics**: Comprehensive KPI dashboards and metrics
- **Real-Time Updates**: Server-Sent Events (SSE) for live data streaming
- **3D Visualizations**: Spline-based 3D fleet shadow viewer

## 🏗️ System Architecture

The platform operates on a decoupled microservices architecture where data ingestion, processing, and presentation layers are separated for maximum efficiency and scalability.

![System Architecture](./public/graph.png)

### Architecture Components

- **Frontend Layer**: Next.js 15 with React and TypeScript
- **API Gateway**: FastAPI RESTful API with rate limiting
- **Data Processing**: Python-based ML models and algorithms
- **Database Layer**: PostgreSQL for persistent storage
- **Caching Layer**: Redis for real-time data and session management
- **Real-Time Communication**: Server-Sent Events for live updates

## 🧠 Core Modules

### 1. Fleet Optimization Engine

- **Algorithm**: Frequency-Based Deployment Genetic Algorithm (FDGA-v2)
- **Objective**: Minimize passenger wait times while maximizing operational efficiency and ad revenue
- **Mechanism**: Uses evolutionary strategies (selection, crossover, mutation) to evolve optimal train schedules based on demand forecasts
- **Output**: Optimized deployment plans with efficiency metrics

### 2. Predictive Maintenance

- **Model**: Weibull Survival Analysis
- **Function**: Calculates the survival probability $S(t) = e^{-(t/\lambda)^k}$ of critical components (Brakes, HVAC, Signaling)
- **Features**:
  - Real-time health decay curves
  - Time-to-Failure predictions
  - Component health matrix
  - Maintenance schedule optimization
- **Output**: Predictive alerts and maintenance recommendations

### 3. Crowd Analytics & Forecasting

- **Model**: Bi-directional LSTM with Attention Mechanism
- **Input**: Historical ridership data, temporal features (hour, day), and real-time sensor feeds
- **Features**:
  - 4-hour forward-looking predictions
  - Confidence intervals
  - Heatmap visualization
  - Passenger flow analytics
- **Output**: Crowd density predictions with actionable insights

### 4. Sustainability & ESG Tracking

- **Metrics**:
  - Carbon Avoided (tons)
  - Energy Efficiency
  - Regenerative Braking (MWh)
- **Logic**: Compares metro energy consumption against equivalent private vehicle emissions
- **Output**: Real-time ESG dashboard with environmental impact metrics

## 🛠️ Technology Stack

| Component       | Technology                              | Description                                                |
| :-------------- | :-------------------------------------- | :--------------------------------------------------------- |
| **Frontend**    | **Next.js 15**, React 19, TypeScript 5  | High-performance, server-rendered UI with App Router       |
| **Styling**     | **Tailwind CSS**, Radix UI              | Modern, accessible component library                       |
| **3D Graphics** | **Spline**, Three.js, React Three Fiber | Interactive 3D visualizations                              |
| **Backend**     | **FastAPI**, Python 3.11                | Asynchronous API server and AI model inference             |
| **Database**    | **PostgreSQL 15**                       | Relational storage for fleet, demand, and maintenance data |
| **Caching**     | **Redis 7**                             | Real-time data caching and pub/sub messaging               |
| **Real-Time**   | **Server-Sent Events (SSE)**            | Live train updates and alerts                              |
| **AI/ML**       | **PyTorch**, Scikit-learn, NumPy        | Deep learning and statistical modeling libraries           |
| **DevOps**      | **Docker Compose**                      | Container orchestration for reproducible deployments       |

## 📁 Project Structure

```
sih-v2-frontend-main/
├── app/                      # Next.js App Router pages
│   ├── analytics/            # Analytics dashboard
│   ├── api/                  # API routes (Next.js API)
│   ├── dashboard/            # Main dashboard
│   ├── esg/                  # ESG tracking page
│   ├── fleet-shadow/         # 3D fleet visualization
│   ├── induction-review/     # AI induction review
│   ├── maintenance/          # Maintenance hub
│   ├── metro-map/            # Interactive metro map
│   └── branding-monitor/     # Revenue monitoring
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── api/              # API endpoints
│   │   ├── core/              # Configuration
│   │   └── services/          # Business logic
│   └── main.py               # FastAPI application
├── components/               # React components
│   ├── analytics/            # Analytics components
│   ├── common/               # Shared components
│   ├── esg/                  # ESG components
│   ├── fleet/                # Fleet management
│   ├── fleet-shadow/         # 3D visualization
│   ├── maintenance/          # Maintenance components
│   ├── metro-map/            # Map components
│   └── ui/                   # UI primitives
├── lib/                      # Utility functions
├── models/                   # ML models and data synthesis
├── types/                    # TypeScript type definitions
├── public/                   # Static assets
└── tests/                    # Test files
```

## 🚀 Installation & Setup

### Prerequisites

- **Node.js** 18+ and npm/pnpm
- **Python** 3.10+ and pip
- **Docker Desktop** (for database and Redis)
- **Git**

### Step 1: Clone the Repository

```bash
git clone https://github.com/Katakuri004/sih-MetroMind.git
cd sih-MetroMind
```

### Step 2: Install Frontend Dependencies

```bash
# Using npm
npm install

# Or using pnpm (recommended)
pnpm install
```

### Step 3: Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
cd ..
```

### Step 4: Start Support Services (Docker)

Start PostgreSQL and Redis using Docker Compose:

```bash
docker compose up -d db redis
```

This will start:

- PostgreSQL on port `5432`
- Redis on port `6379`

### Step 5: Launch Backend API

**Option A: Using Docker (Recommended)**

```bash
docker compose build backend-api
docker compose up -d backend-api
```

**Option B: Direct Python Execution**

```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

The API will be available at `http://127.0.0.1:8000`

### Step 6: Start Data Simulator (Optional)

For real-time data flow, run the data simulator in a separate terminal:

```bash
python models/Dataset-synthesis/script/StreamSimulator.py
```

### Step 7: Run Frontend

```bash
# Development mode
npm run dev
# or
pnpm dev

# Production build
npm run build
npm start
```

### Analytics Endpoints

- `GET /api/v1/analytics/predict/{station_name}` - Returns crowd predictions and historical trends
- `GET /api/v1/stream/trains` - SSE endpoint for real-time fleet positions

### Optimization Endpoints

- `POST /api/v1/optimization/deploy` - Triggers the Genetic Algorithm to generate a new fleet deployment plan
- `GET /api/v1/optimization/plan` - Retrieves the current active deployment plan

### Maintenance Endpoints

- `GET /api/v1/maintenance/health` - Returns current health status matrix for the entire fleet
- `GET /api/v1/maintenance/survival/{train_id}` - Returns the calculated survival curves for a specific train

### ESG Endpoints

- `GET /api/v1/esg/metrics` - Returns ESG metrics and sustainability data

### Branding Endpoints

- `GET /api/v1/branding/campaigns` - Returns active advertising campaigns
- `GET /api/v1/branding/contracts` - Returns advertiser contracts

This project is part of the Smart India Hackathon (SIH) initiative.
