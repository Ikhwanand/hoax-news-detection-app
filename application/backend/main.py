from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Optional 

import joblib
import numpy as np 
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


MODEL_PATH = Path("./models/lr_model.joblib")
ENCODER_PATH = Path("./models/lr_encoder.joblib") # optional

ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

# --- Pydantic Schemas ---
class PredictRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Raw or cleaned hoax text")
    
class PredictResponse(BaseModel):
    prediction: str 
    probabilities: Dict[str, float]
    
class BatchPredictRequest(BaseModel):
    texts: List[str] = Field(..., min_items=1, description="List of texts to classify")
    return_probabilities: bool = Field(
        default=True,
        description="Include per-class probabilities in the response.",
    )

class BatchItem(BaseModel):
    prediction: str 
    probabilities: Optional[Dict[str, float]] = None 
    confidence: float 
    

class BatchPredictResponse(BaseModel):
    predictions: List[BatchItem]
    
    
    
# --- Application Factory ---
def create_app() -> FastAPI:
    app = FastAPI(
        title='Hoax Navigator API',
        description="FastAPI backend serving hoax classification endpoints.",
        version='1.0.0',
    )
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ORIGINS,
        allow_credentials=True,
        allow_methods=['*'],
        allow_headers=['*'],
    )
    
    @app.on_event("startup")
    def load_artifacts() -> None:
        if not MODEL_PATH.exists():
            raise RuntimeError(f"Missing classifier pipeline at {MODEL_PATH}")
        
        app.state.pipeline = joblib.load(MODEL_PATH)
        
        if ENCODER_PATH.exists():
            app.state.label_encoder = joblib.load(ENCODER_PATH)
            app.state.class_labels = list(app.state.label_encoder.classes_)
        else: 
            app.state.label_encoder = None 
            app.state.class_labels = list(app.state.pipeline.classes_)
    
    @app.get("/health", tags=['infra'])
    async def health() -> Dict[str, str]:
        return {'status': 'ok'}
    
    @app.post("/predict", response_model=PredictResponse, tags=['inference'])
    async def predict(request: PredictRequest) -> PredictResponse:
        pipeline = app.state.pipeline 
        label_encoder = app.state.label_encoder 
        class_labels = app.state.class_labels 
        
        try:
            probabilities = pipeline.predict_proba([request.text])[0]
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Inference failed: {exc}") from exc 
        
        prediction_idx = int(np.argmax(probabilities))
        prediction = (
            label_encoder.inverse_transform([prediction_idx])[0]
            if label_encoder is not None 
            else class_labels[prediction_idx]
        )
        
        prob_dict = {
            (label_encoder.inverse_transform([idx])[0] if label_encoder is not None else class_labels[idx]): float(prob)
            for idx, prob in enumerate(probabilities)
        }
        
        return PredictResponse(prediction=prediction, probabilities=prob_dict)
    
    
    @app.post("/predict/batch", response_model=BatchPredictResponse, tags=['inference'])
    async def predict_batch(request: BatchPredictRequest) -> BatchPredictResponse:
        pipeline = app.state.pipeline 
        label_encoder = app.state.label_encoder
        class_labels = app.state.class_labels
        
        texts = [text.strip() for text in request.texts if text and text.strip()]
        if not texts: 
            raise HTTPException(status_code=400, detail="All texts are empty after trimming.")
        
        try:
            proba_matrix = pipeline.predict_proba(texts)
        except Exception as exc: 
            raise HTTPException(status_code=400, detail=f"Batch inference failed: {exc}") from exc 
        
        results: List[BatchItem] = []
        for idx, probabilities in enumerate(proba_matrix):
            prediction_idx = int(np.argmax(probabilities))
            prediction = (
                label_encoder.inverse_transform([prediction_idx])[0]
                if label_encoder is not None 
                else class_labels[prediction_idx]
            )
            
            prob_dict = None 
            if request.return_probabilities:
                prob_dict = {
                    (
                        label_encoder.inverse_transform([class_idx])[0]
                        if label_encoder is not None 
                        else class_labels[class_idx]
                    ): float(prob)
                    for class_idx, prob in enumerate(probabilities)
                }

            results.append(
                BatchItem(
                    prediction=prediction,
                    probabilities=prob_dict,
                    confidence=float(probabilities[prediction_idx]),
                )
            )
        
        return BatchPredictResponse(predictions=results)
    
    return app 


app = create_app()

