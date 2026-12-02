from app.services.ml.risk_engine import score_risk
def test_higher_risk_inputs_increase_score():
 low=score_risk(1,1,.8);high=score_risk(5,5,.1)
 assert high["score"]>low["score"]
