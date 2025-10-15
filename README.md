# Hoax News Detection App

A full-stack workspace for analysing misinformation content, training a hoax classifier, and serving predictions through Streamlit and a modern React dashboard. The project combines exploratory notebooks, classical ML pipelines, a FastAPI inference service, and a Tailwind-driven frontend to surface insights about misinformation narratives.

## Repository Layout

```
.
├── application/
│   ├── backend/           # FastAPI service that hosts the trained classifier
│   └── frontend/          # Vite + React + Tailwind SPA for analysts/stakeholders
├── data/                  # Hoax datasets (e.g., idn-turnbackhoax-2025.csv)
├── models/                # Serialized ML artifacts (ignored by git via .gitignore)
├── notebook/              # Jupyter notebooks for EDA, sentiment, topics, network study
├── streamlit/             # Streamlit prototype for interactive exploration
├── requirements.txt       # Python dependencies for notebooks/backend/streamlit
└── venv/                  # Local Python virtual environment (ignored by git)
```

## Prerequisites

- Python 3.9+ (recommended to use `venv` or `conda`)
- Node.js 18+ and npm 9+
- Optional: GPU support for Transformers-based sentiment analysis (PyTorch)

## Getting Started

### 1. Python Environment

```bash
python -m venv venv
venv\Scripts\activate            # On Windows
# source venv/bin/activate       # On macOS/Linux
pip install -r requirements.txt
```

Install any notebook-specific extras with `%pip` cells inside the notebooks when prompted (e.g., `transformers`, `wordcloud`, `bertopic`).

### 2. Prepare the Trained Model

Inside `notebook/hoax-detection.ipynb`, run the classification section that trains the TF-IDF + Logistic Regression pipeline. Persist the artifacts:

```python
from pathlib import Path
import joblib

model_dir = Path("../models")
model_dir.mkdir(exist_ok=True)

joblib.dump(clf_pipeline, model_dir / "hoax_classifier.joblib")
# joblib.dump(label_encoder, model_dir / "hoax_label_encoder.joblib")  # if you used one
```

Copy or symlink the exported files into `application/backend/models/` if you prefer to keep service assets co-located with the API (the backend looks for `../models/hoax_classifier.joblib` by default).

### 3. Run the FastAPI Backend

```bash
cd application/backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The service exposes:

- `GET /healthz` — health probe
- `POST /predict` — classify a single text (`{"text": "..."}`)
- `POST /predict/batch` — classify a list of texts (`{"texts": [...]}`)

If you rely on a label encoder dump, ensure the file is accessible at `../models/hoax_label_encoder.joblib`.

### 4. Run the React Frontend

```bash
cd application/frontend
npm install
npm run dev
```

Create an `.env` file (already ignored) with the API endpoint if it differs from the default:

```
VITE_API_BASE_URL=http://localhost:8000
```

The single-page app offers:

- Real-time text classification with probability bars
- CSV batch upload (up to 15 preview rows; wire the batch endpoint for full output)
- Animated insights cards that mirror the analytical workflow

### 5. Streamlit Prototype (Optional)

```bash
cd streamlit
streamlit run app.py
```

This interface mimics the notebook pipeline and is useful for quick demos or sanity checks.

### 6. Working with the Notebooks

Launch Jupyter (inside the virtual environment):

```bash
jupyter notebook
# or
jupyter lab
```

Key analyses already scripted in `notebook/hoax-detection.ipynb`:

- Data quality & exploratory stats
- Sentiment analysis with IndoBERTweet
- TF-IDF / n-gram frequencies + word clouds
- Temporal trends (daily, weekly, monthly)
- Topic modelling with scikit-learn LDA
- Network analysis to trace frequent hoax amplifiers
- Classifier training + evaluation

Feel free to duplicate the notebook when experimenting so you keep the baseline version intact.

## Data

- `data/idn-turnbackhoax-2025.csv` serves as the primary corpus.
- Place additional datasets in `data/` and update paths inside notebooks or services accordingly.
- Large raw files and generated artifacts are ignored by `.gitignore`; adjust if you need to track specific assets.

## Testing & Quality

- Python: add tests with `pytest` and lint with `ruff`/`flake8`/`black` as desired.
- Frontend: leverage `npm run lint` or `npm run test` (configure in `package.json`).
- FastAPI: integrate `pytest` or `httpx` client tests to validate endpoints and model wiring.

## Deployment Notes

- Backend: containerise with Uvicorn or serve via ASGI-compatible hosting (e.g., FastAPI + Gunicorn + Uvicorn workers).
- Frontend: build with `npm run build` and deploy the static bundle to any CDN or static host.
- Streamlit: redeploy to Streamlit Cloud or similar for rapid sharing.
- Remember to add authentication, request limits, and monitoring before exposing the classifier publicly.

## Contributing

1. Fork or create a new branch.
2. Add or update notebooks, backend, or frontend features.
3. Ensure formats/tests pass (`npm run lint`, `pytest`, etc.).
4. Document changes in this README or inline as appropriate.

## License

Specify a license (e.g., MIT/Apache-2/BSD) if the project will be shared publicly. Create a `LICENSE` file and reference it here once decided.
