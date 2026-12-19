<<<<<<< HEAD
# DataSci Studio — Data Science & Machine Learning Web Application

A complete, full-stack interactive data analysis platform where users can upload datasets, explore data, visualize it, perform statistical analysis, and train machine learning models — all from the browser.

## ✨ Features

- **CSV Upload** — Drag-and-drop CSV files or load built-in sample datasets (Iris, Titanic, Wine, Breast Cancer, Diabetes)
- **Data Explorer** — Interactive paginated table with search, sort, filter, and per-column statistics
- **Data Cleaning** — Handle missing values, remove duplicates, convert data types, detect/remove outliers (IQR/Z-Score)
- **Statistical Analysis** — Descriptive statistics, Pearson/Spearman correlation matrix, distribution analysis with histograms
- **Visualization Studio** — Interactive charts (Bar, Line, Scatter, Pie, Histogram, Area, Box Plot) + server-side Matplotlib visualizations (Heatmap, Pair Plot, Violin, Distribution)
- **Machine Learning** — Classification (LogReg, DT, RF, KNN, SVM, NB), Regression (Linear, DT, RF, Ridge, Lasso), Clustering (K-Means)
- **Model Evaluation** — Metrics, confusion matrix, classification report, feature importance, model comparison
- **Predictions** — Auto-generated input forms for real-time predictions with trained models
- **Auto Analysis** — One-click automated insights from your dataset
- **Export** — Download cleaned CSV, statistics, analysis reports, and model results
- **Dark/Light Mode** — Full theme support
- **Responsive Design** — Works on desktop and tablet screens

## 🛠️ Technology Stack

### Frontend
- **React 18** with Vite
- **Tailwind CSS 4** for styling
- **Recharts** for interactive charts
- **React Router** for navigation
- **Axios** for HTTP requests
- **React Hot Toast** for notifications
- **React Icons** for icons

### Backend
- **Flask** (Python web framework)
- **Pandas** for data manipulation
- **NumPy** for numerical operations
- **Scikit-learn** for machine learning
- **SciPy** for scientific computing
- **Matplotlib** + **Seaborn** for server-side visualizations

## 📁 Folder Structure

```
NLP project/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── DataTable.jsx
│   │   │   ├── FileDropzone.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   └── EmptyState.jsx
│   │   ├── pages/            # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Upload.jsx
│   │   │   ├── DataExplorer.jsx
│   │   │   ├── DataCleaning.jsx
│   │   │   ├── Statistics.jsx
│   │   │   ├── Visualization.jsx
│   │   │   ├── MachineLearning.jsx
│   │   │   ├── ModelEvaluation.jsx
│   │   │   ├── Export.jsx
│   │   │   └── Settings.jsx
│   │   ├── services/         # API client
│   │   │   └── api.js
│   │   ├── context/          # React context
│   │   │   └── DataContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app.py                # Flask entry point
│   ├── routes/               # API route handlers
│   │   ├── upload_routes.py
│   │   ├── data_routes.py
│   │   ├── cleaning_routes.py
│   │   ├── statistics_routes.py
│   │   ├── visualization_routes.py
│   │   ├── ml_routes.py
│   │   ├── export_routes.py
│   │   └── auto_analysis_routes.py
│   ├── services/             # Business logic
│   │   ├── data_service.py
│   │   ├── cleaning_service.py
│   │   ├── stats_service.py
│   │   ├── ml_service.py
│   │   └── viz_service.py
│   ├── utils/                # Helpers
│   │   └── helpers.py
│   └── requirements.txt
│
└── README.md
```

## 🚀 Installation & Running

### Prerequisites
- **Node.js** (v18+)
- **Python** (v3.9+)
- **pip**

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
python app.py
```

The backend will start on **http://localhost:5000**.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on **http://localhost:5173**.

### Open the Application

Navigate to **http://localhost:5173** in your browser.

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload CSV file |
| GET | `/api/sample-datasets` | List sample datasets |
| POST | `/api/load-sample` | Load a sample dataset |
| GET | `/api/data` | Get paginated data |
| GET | `/api/summary` | Get dataset summary |
| GET | `/api/columns` | Get column information |
| POST | `/api/clean` | Perform data cleaning |
| POST | `/api/statistics` | Get statistical analysis |
| POST | `/api/auto-analyze` | Run auto analysis |
| POST | `/api/visualization` | Generate chart data |
| POST | `/api/train` | Train ML model |
| POST | `/api/predict` | Make prediction |
| POST | `/api/compare-models` | Compare trained models |
| GET | `/api/model-results` | Get all model results |
| POST | `/api/export` | Export data/results |

## 📊 Sample Datasets

| Dataset | Rows | Columns | Task |
|---------|------|---------|------|
| Iris | 150 | 5 | Classification |
| Titanic | 891 | 11 | Classification |
| Wine | 178 | 14 | Classification |
| Breast Cancer | 569 | 31 | Classification |
| Diabetes | 442 | 11 | Regression |

## 📋 Required Python Packages

```
flask==3.1.1
flask-cors==5.0.1
pandas==2.2.3
numpy==2.2.6
matplotlib==3.10.3
scikit-learn==1.7.0
scipy==1.15.3
seaborn==0.13.2
```
=======
# datastudio
>>>>>>> cc7c3a187b70d6ef7ad928e414d99f36264b08c1
