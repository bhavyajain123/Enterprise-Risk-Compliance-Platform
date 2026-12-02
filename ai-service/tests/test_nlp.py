from app.services.nlp.pipeline import analyze
def test_vendor_risk_detected():
 r=analyze("Critical suspicious vendor payments in New Delhi")
 assert r["severity"] in {"High","Critical"}
 assert r["entities"]
