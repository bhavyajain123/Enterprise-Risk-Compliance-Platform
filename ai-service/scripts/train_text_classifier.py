from pathlib import Path
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score,classification_report
from app.services.nlp.classifier import build_pipeline,save_pipeline
def main():
 df=pd.read_csv("data/datasets/risk_text_demo.csv")
 Xtr,Xte,ytr,yte=train_test_split(df.text,df.label,test_size=.25,random_state=42,stratify=df.label)
 model=build_pipeline();model.fit(Xtr,ytr);pred=model.predict(Xte)
 print("Accuracy:",round(accuracy_score(yte,pred),4));print(classification_report(yte,pred,zero_division=0))
 save_pipeline(model,"artifacts/models/risk_text_classifier.joblib")
if __name__=="__main__":main()
