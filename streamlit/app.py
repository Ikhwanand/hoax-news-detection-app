import re 
from pathlib import Path 

import joblib
import numpy as np 
import streamlit as st 

MODEL_PATH = Path("../models/lr_model.joblib")
ENCODER_PATH = Path("../models/label_encoder.joblib") # Opsional
USER_CLEAN_TEXT = False # Set to True if you want to clean the text input

st.set_page_config(page_title='Hoax News Classifier', page_icon=':newspaper:', layout='centered')

@st.cache_resource(show_spinner=False)
def load_artifacts():
    if not MODEL_PATH.exists():
        st.error(f"Model {MODEL_PATH} not found. Please train the model first.")
        st.stop()
    pipeline = joblib.load(MODEL_PATH)
    
    if ENCODER_PATH.exists():
        encoder = joblib.load(ENCODER_PATH)
    else: 
        label_encoder = None 
        
    class_labels = (
        label_encoder.inverse_transform(np.arange(len(label_encoder.classes_)))
        if label_encoder is not None 
        else pipeline.classes_
    )
    
    return pipeline, label_encoder, np.array(class_labels)


def clean_text(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r"http\\S+|www\\.\\S+", " ", text)
    text = re.sub(r"[^a-z0-9\\s]", " ", text)
    text = re.sub(r"\\s+", " ", text).strip()
    return text 


pipeline, label_encoder, class_labels = load_artifacts()


st.title("📰 Hoax News Classifier")
st.markdown(
    """
    Enter a news article or claim, and the app will predict whether it is a hoax or not.
    (mis. **SATIR**, **SALAH**, **MISLEADING**, **MANIPULATED**).
    """
)

with st.form(key='prediction_form'):
    user_input = st.text_area("News Article or Claim:", height=220, placeholder="Enter your text here...")
    submit_btn = st.form_submit_button("Classify")
    
if submit_btn:
    if not user_input.strip():
        st.warning("Please enter some text.")
    else:
        processed_text = clean_text(user_input) if USER_CLEAN_TEXT else user_input
        probs = pipeline.predict_proba([processed_text])[0]
        pred_idx = int(np.argmax(probs))
        
        if label_encoder is not None:
            predicted_label = label_encoder.inverse_transform([pred_idx])[0]
            proba_dict = {
                label_encoder.inverse_transform([i])[0]: float(prob)
                for i, prob in enumerate(probs)
            }
        else: 
            predicted_label = pipeline.classes_[pred_idx]
            proba_dict = {cls: float(prob) for cls, prob in zip(pipeline.classes_, probs)}
        
        st.success(f"Predicted Category: **{predicted_label}**")
        
        st.subheader("Prediction Probabilities:")
        st.write(
            {label: f"{prob*100:.2f}%" for label, prob in sorted(proba_dict.items(), key=lambda x: x[1], reverse=True)}
        )
        st.caption(
            "Interpretation: The model predicts the category based on the highest probability. "
            "For example, if the model predicts 'SATIR' with 80% probability, it means the news article is 80% likely to be satirical."
        )
        
st.markdown("---")
st.subheader("Classification Batch (opsional)")
uploaded_file = st.file_uploader("Upload a CSV file with 'text' column for classification", type=["csv"])

if uploaded_file is not None:
    import pandas as pd 
    
    batch_df = pd.read_csv(uploaded_file)
    if "text" not in batch_df.columns:
        st.error("CSV file must have a 'text' column for classification.")
    else:
        texts = batch_df['text'].fillna("").astype(str)
        processed = texts.map(clean_text) if USER_CLEAN_TEXT else texts 
        batch_preds = pipeline.predict(processed)
        
        if label_encoder is not None and np.issubdtype(batch_preds.dtype, np.number):
            batch_preds = label_encoder.inverse_transform(batch_preds)
            
        batch_probs = pipeline.predict_proba(processed)
        top_conf = batch_probs.max(axis=1)
        
        result_df = batch_df.copy()
        result_df['predicted_label'] = batch_preds
        result_df['confidence'] = top_conf
        
        st.dataframe(result_df.head(20))
        st.download_button(
            label='Download Results',
            data=result_df.to_csv(index=False).encode("utf-8"),
            file_name='hoax_prediction.csv',
            mime='text/csv',
        )