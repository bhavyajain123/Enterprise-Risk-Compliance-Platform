from pathlib import Path
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
def build_pipeline():
 return Pipeline([("tfidf",TfidfVectorizer(ngram_range=(1,2),max_features=30000,sublinear_tf=True)),
                  ("classifier",LogisticRegression(max_iter=1000,class_weight="balanced"))])
def save_pipeline(model,path):
 Path(path).parent.mkdir(parents=True,exist_ok=True); joblib.dump(model,path)
def load_pipeline(path):
 return joblib.load(path) if Path(path).exists() else None
