import numpy as np
from sklearn.ensemble import IsolationForest
def detect(records):
 if len(records)<5: raise ValueError("At least 5 records required.")
 keys=sorted({k for row in records for k,v in row.items() if isinstance(v,(int,float)) and not isinstance(v,bool)})
 if not keys: raise ValueError("Numeric features required.")
 matrix=np.array([[float(row.get(k,0) or 0) for k in keys] for row in records])
 model=IsolationForest(n_estimators=150,contamination="auto",random_state=42).fit(matrix)
 labels=model.predict(matrix); scores=-model.decision_function(matrix)
 return [{"index":i,"is_anomaly":bool(labels[i]==-1),"anomaly_score":round(float(scores[i]),4),"features":records[i]} for i in range(len(records))]
