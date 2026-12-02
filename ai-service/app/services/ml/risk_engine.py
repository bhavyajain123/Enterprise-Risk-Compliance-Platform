def score_risk(likelihood, impact, control_effectiveness=.5, exposure_days=0,
               financial_exposure=0, incident_count=0):
 base=(likelihood*impact/25)*100
 control=1-.55*control_effectiveness
 exposure=min(1.25,1+max(0,exposure_days)/365*.15)
 incidents=min(1.2,1+max(0,incident_count)*.03)
 money=min(1.15,1+max(0,financial_exposure)/10_000_000*.05)
 score=round(min(100,base*control*exposure*incidents*money),1)
 level="Critical" if score>=80 else "High" if score>=60 else "Medium" if score>=35 else "Low"
 return {"score":score,"level":level,"factors":[
  {"factor":"Likelihood × impact","contribution":round(base,1)},
  {"factor":"Control effectiveness","contribution":round((1-control_effectiveness)*100,1)},
  {"factor":"Exposure duration","contribution":round(exposure,3)},
  {"factor":"Incident history","contribution":round(incidents,3)}]}
