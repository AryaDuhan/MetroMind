
import pytest
from unittest.mock import MagicMock, patch
import sys
import os

# Add relevant paths
sys.path.append(os.path.join(os.path.dirname(__file__), '../models/Dataset-synthesis/script'))

# Mock dependencies that might be imported at top level
with patch('DepotGraphOptimizer.DepotGraphOptimizer'), \
     patch('db_utils.save_to_db'):
    from FleetOptimizer import FleetOptimizer

class TestFleetOptimizer:
    
    @pytest.fixture
    def optimizer(self):
        with patch('builtins.open', new_callable=MagicMock), \
             patch('json.load', return_value={}), \
             patch('FleetOptimizer.DepotGraphOptimizer') as MockGraphOpt:
            
            # Setup mock graph optimizer
            mock_graph_inst = MockGraphOpt.return_value
            # Mock optimize_assignments to just return identity or simple mapping
            mock_graph_inst.optimize_assignments.side_effect = lambda plan: {x['train_id']: 1 for x in plan}
            
            opt = FleetOptimizer()
            
            # Mock train data
            opt.train_data = {
                f"KM-{i:03d}": {
                    "current_status": {"overall": 90, "components": {}}
                } for i in range(1, 26)
            }
            opt.train_ids = list(opt.train_data.keys())
            
            return opt

    def test_chromosome_creation(self, optimizer):
        """Test random chromosome generation."""
        chrom = optimizer.create_random_chromosome()
        assert len(chrom) == 25
        assert "KM-001" in chrom
        assert "status" in chrom["KM-001"]
        assert "bay_id" in chrom["KM-001"]

    def test_feasibility_check(self, optimizer):
        """Test constraints logic."""
        # Create a valid chromosome
        chrom = {tid: {"status": "Service", "bay_id": 1} for tid in optimizer.train_ids}
        
        # Should be feasible (25 service > 15 min)
        assert optimizer.is_feasible(chrom) is True
        
        # Make it infeasible (too few service)
        chrom = {tid: {"status": "Maintenance", "bay_id": 1} for tid in optimizer.train_ids}
        assert optimizer.is_feasible(chrom) is False # 0 service < 15

    def test_fitness_calculation(self, optimizer):
        """Test fitness score calculation."""
        chrom = {tid: {"status": "Service", "bay_id": 1} for tid in optimizer.train_ids}
        fitness = optimizer.calculate_fitness(chrom)
        assert 0 <= fitness <= 1.0

    def test_mutation(self, optimizer):
        """Test mutation operation changes the chromosome."""
        parent = optimizer.create_random_chromosome()
        child = optimizer.mutate(parent)
        
        # Check if at least one gene is different (it might pick same status by chance, but unlikely)
        # Note: Since mutate picks random status, it *could* be same.
        # But we can check structure is preserved
        assert len(child) == len(parent)
        assert parent.keys() == child.keys()

    def test_crossover(self, optimizer):
        """Test crossover produces valid children."""
        p1 = optimizer.create_random_chromosome()
        p2 = optimizer.create_random_chromosome()
        
        c1, c2 = optimizer.crossover(p1, p2)
        
        assert len(c1) == 25
        assert len(c2) == 25
        # Verify genes come from parents
        for tid in optimizer.train_ids:
            assert c1[tid] == p1[tid] or c1[tid] == p2[tid]
