from fastapi import APIRouter,HTTPException
from app.schemas.requests import RiskRequest
from app.services.ml.risk_engine import score_risk
from app.services.ml.anomaly import detect
router=APIRouter()
@router.post("/score")
def score(req:RiskRequest): return score_risk(req.likelihood,req.impact,req.control_effectiveness,req.exposure_days,req.financial_exposure,req.incident_count)
@router.post("/batch-score")
def batch(reqs:list[RiskRequest]): return {"results":[score_risk(x.likelihood,x.impact,x.control_effectiveness,x.exposure_days,x.financial_exposure,x.incident_count) for x in reqs]}
@router.post("/anomalies")
def anomalies(records:list[dict]):
 try:return {"results":detect(records)}
 except ValueError as e:raise HTTPException(422,str(e)) from e
