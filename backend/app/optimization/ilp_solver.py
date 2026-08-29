import pulp
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class SelectedControl(BaseModel):
    id: str
    name: str
    category: str
    cost_inr: float
    efficacy: float
    projected_eal_reduction_inr: float
    rosi_percent: float
    mitre_technique_ids: List[str] = []

class OptimizationRecommendationResult(BaseModel):
    budget_inr: float
    total_cost_inr: float
    total_eal_reduction_inr: float
    portfolio_rosi_percent: float
    selected_controls_count: int
    selected_controls: List[SelectedControl]
    unselected_controls: List[SelectedControl]
    solver_status: str

class EfficientFrontierPoint(BaseModel):
    budget_inr: float
    total_cost_inr: float
    total_eal_reduction_inr: float
    portfolio_rosi_percent: float
    selected_controls_count: int

def calculate_rosi(eal_reduction_inr: float, cost_inr: float) -> float:
    """Calculates Return on Security Investment (ROSI %) per PRD FR-10/FR-11.
    Formula: ROSI (%) = ((Projected Risk Reduction - Cost) / Cost) * 100
    """
    if cost_inr <= 0:
        return 0.0
    return round(((eal_reduction_inr - cost_inr) / cost_inr) * 100.0, 2)

class PuLPOptimizationEngine:
    def __init__(self, baseline_eal_inr: float = 5000000.0):
        self.baseline_eal_inr = baseline_eal_inr

    def solve_knapsack(
        self,
        controls: List[Dict[str, Any]],
        budget_inr: float
    ) -> OptimizationRecommendationResult:
        """Solves 0-1 Knapsack ILP maximizing EAL reduction subject to budget constraint using PuLP."""
        if not controls or budget_inr <= 0:
            return OptimizationRecommendationResult(
                budget_inr=budget_inr,
                total_cost_inr=0.0,
                total_eal_reduction_inr=0.0,
                portfolio_rosi_percent=0.0,
                selected_controls_count=0,
                selected_controls=[],
                unselected_controls=[],
                solver_status="Optimal (Empty)"
            )

        # 1. Define ILP Problem
        prob = pulp.LpProblem("CyberLens_Control_Knapsack", pulp.LpMaximize)

        # 2. Decision Variables: x[i] = 1 if control i is selected, 0 otherwise
        var_keys = [str(c.get("id", idx)) for idx, c in enumerate(controls)]
        x = {cid: pulp.LpVariable(f"select_control_{cid}", cat=pulp.LpBinary) for cid in var_keys}

        # 3. Calculate projected EAL reduction per control
        control_data_map = {}
        for idx, c in enumerate(controls):
            cid = str(c.get("id", idx))
            cost = float(c.get("cost_inr", 0.0))
            efficacy = float(c.get("efficacy", 0.5))
            
            # Projected EAL reduction: portion of baseline EAL mitigated by this control
            # Weight scaled by efficacy and category coverage factor (0.25 baseline per initiative)
            projected_reduction = self.baseline_eal_inr * (efficacy * 0.35)
            rosi_ind = calculate_rosi(projected_reduction, cost)

            control_data_map[cid] = {
                "raw": c,
                "cost": cost,
                "reduction": projected_reduction,
                "rosi": rosi_ind
            }

        # 4. Objective Function: Maximize sum(x[i] * projected_reduction[i])
        prob += pulp.lpSum([x[cid] * control_data_map[cid]["reduction"] for cid in var_keys]), "Total_EAL_Reduction"

        # 5. Budget Constraint: sum(x[i] * cost[i]) <= budget_inr (PRD FR-10 / FR-11 invariant)
        prob += pulp.lpSum([x[cid] * control_data_map[cid]["cost"] for cid in var_keys]) <= budget_inr, "Budget_Constraint"

        # 6. Solve ILP
        prob.solve(pulp.PULP_CBC_CMD(msg=False))
        status_str = pulp.LpStatus[prob.status]

        # 7. Extract Selected and Unselected Controls
        selected_list = []
        unselected_list = []
        total_cost = 0.0
        total_reduction = 0.0

        for cid in var_keys:
            c_info = control_data_map[cid]
            raw_c = c_info["raw"]
            
            sc = SelectedControl(
                id=cid,
                name=raw_c.get("name", "Unnamed Control"),
                category=raw_c.get("category", "GENERAL"),
                cost_inr=c_info["cost"],
                efficacy=float(raw_c.get("efficacy", 0.5)),
                projected_eal_reduction_inr=round(c_info["reduction"], 2),
                rosi_percent=c_info["rosi"],
                mitre_technique_ids=raw_c.get("mitre_technique_ids", [])
            )

            if pulp.value(x[cid]) == 1.0:
                selected_list.append(sc)
                total_cost += c_info["cost"]
                total_reduction += c_info["reduction"]
            else:
                unselected_list.append(sc)

        portfolio_rosi = calculate_rosi(total_reduction, total_cost)

        return OptimizationRecommendationResult(
            budget_inr=budget_inr,
            total_cost_inr=round(total_cost, 2),
            total_eal_reduction_inr=round(total_reduction, 2),
            portfolio_rosi_percent=portfolio_rosi,
            selected_controls_count=len(selected_list),
            selected_controls=selected_list,
            unselected_controls=unselected_list,
            solver_status=status_str
        )

    def generate_efficient_frontier(
        self,
        controls: List[Dict[str, Any]],
        max_budget_inr: float,
        steps: int = 10
    ) -> List[EfficientFrontierPoint]:
        """Generates Investment-vs-Risk-Reduction Efficient Frontier curve (PRD FR-12)."""
        if max_budget_inr <= 0 or steps <= 0:
            return []

        step_size = max_budget_inr / float(steps)
        points = []

        for i in range(1, steps + 1):
            budget_step = step_size * i
            res = self.solve_knapsack(controls, budget_step)
            points.append(EfficientFrontierPoint(
                budget_inr=round(budget_step, 2),
                total_cost_inr=res.total_cost_inr,
                total_eal_reduction_inr=res.total_eal_reduction_inr,
                portfolio_rosi_percent=res.portfolio_rosi_percent,
                selected_controls_count=res.selected_controls_count
            ))

        return points
