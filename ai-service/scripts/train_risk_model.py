from pathlib import Path
import joblib,numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error,r2_score
def main():
 rng=np.random.default_rng(42);n=2500
 likelihood=rng.integers(1,6,n);impact=rng.integers(1,6,n);controls=rng.uniform(0,1,n)
 exposure=rng.uniform(0,900,n);incidents=rng.poisson(1.5,n);money=rng.lognormal(11,1.1,n)
 X=np.column_stack([likelihood,impact,controls,exposure,incidents,money])
 y=np.clip((likelihood*impact/25)*100*(1-.55*controls)*(1+exposure/365*.15)*(1+incidents*.03),0,100)
 a,b,c,d=train_test_split(X,y,test_size=.2,random_state=42)
 model=RandomForestRegressor(n_estimators=200,max_depth=12,min_samples_leaf=3,random_state=42,n_jobs=-1).fit(a,c)
 pred=model.predict(b);print("MAE",round(mean_absolute_error(d,pred),3),"R2",round(r2_score(d,pred),3))
 path=Path("artifacts/models/risk_regressor.joblib");path.parent.mkdir(parents=True,exist_ok=True)
 joblib.dump({"model":model,"feature_names":["likelihood","impact","control_effectiveness","exposure_days","incident_count","financial_exposure"]},path)
 print("Saved",path,"(synthetic demo data)")
if __name__=="__main__":main()
