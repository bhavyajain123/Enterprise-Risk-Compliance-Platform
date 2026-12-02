import pandas as pd
from sklearn.metrics import classification_report,confusion_matrix
from sklearn.model_selection import train_test_split
import joblib
def main():
 df=pd.read_csv("data/datasets/risk_text_demo.csv")
 _,X,_,y=train_test_split(df.text,df.label,test_size=.25,random_state=42,stratify=df.label)
 model=joblib.load("artifacts/models/risk_text_classifier.joblib")
 pred=model.predict(X);print(classification_report(y,pred,zero_division=0));print(confusion_matrix(y,pred))
if __name__=="__main__":main()
