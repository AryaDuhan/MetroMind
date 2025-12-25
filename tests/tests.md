# Unit Testing Suite

This directory contains unit tests to verify the logic of the backend services, specifically the Predictive Maintenance algorithms.

## Prerequisites

The tests are written in Python using `pytest`. You need to install the test dependencies:

```bash
pip install pytest
```
*(Note: `pytest` has been added to `backend/requirements.txt`, so `pip install -r backend/requirements.txt` also works)*

## Running Tests

To run the tests, execute the following command from the project root:

```bash
pytest tests/
```

## Test Descriptions

### `tests/test_maintenance_logic.py`
This file tests the mathematical core of the **Predictive Maintenance Service** (`MaintenanceService`), verifying the Weibull survival analysis logic.

-   **`test_calculate_train_survival_curve_structure`**: 
    -   **Goal**: Ensure the generated survival curve contains exactly 25 data points (0 to 24 hours).
    -   **Check**: Verifies that time offset 0 matches the current health exactly.
    
-   **`test_decay_logic_bad_health`**:
    -   **Goal**: Verify the "thermodynamic decay" principle.
    -   **Check**: Ensures that component health strictly decreases over time (monotonicity).

-   **`test_mock_health_data_generation`**:
    -   **Goal**: Validate the fallback mechanism.
    -   **Check**: Ensures that if the DB is down, the system correctly generates mock data for all 25 trains to prevent UI crashes.

## Future Tests (Recommended)
-   **Frontend Tests**: Add Jest/React Testing Library to `package.json` to test the `InteractiveMap` component rendering.
-   **Integration Tests**: Add a test that spins up the FastAPI `TestClient` and mocks the Redis connection to verify API endpoints return `200 OK`.
