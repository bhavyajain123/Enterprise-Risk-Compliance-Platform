.PHONY: install run test train
install:
	pip install -r requirements-dev.txt
run:
	uvicorn app.main:app --reload --port 8001
test:
	pytest -q
train:
	python scripts/train_text_classifier.py
	python scripts/train_risk_model.py
