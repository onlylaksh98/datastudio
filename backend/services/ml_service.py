import pandas as pd
import numpy as np
import uuid
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, MinMaxScaler, OneHotEncoder, LabelEncoder
from sklearn.linear_model import LogisticRegression, LinearRegression, Ridge, Lasso
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.naive_bayes import GaussianNB
from sklearn.cluster import KMeans
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report, roc_curve
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.metrics import silhouette_score
from utils.helpers import safe_json

# Dictionary to store trained models
trained_models = {}

def get_preprocessor(df, features, preprocessing_params):
    num_features = [f for f in features if pd.api.types.is_numeric_dtype(df[f])]
    cat_features = [f for f in features if f not in num_features]
    
    transformers = []
    
    # Numerical pipeline
    if num_features:
        num_steps = []
        missing_strategy = preprocessing_params.get('missing_strategy', 'mean')
        # Always impute numeric features (use mean if strategy is 'none')
        impute_strategy = missing_strategy if missing_strategy != 'none' else 'mean'
        num_steps.append(('imputer', SimpleImputer(strategy=impute_strategy)))
            
        scaler_type = preprocessing_params.get('numerical_scaler', 'none')
        if scaler_type == 'standard':
            num_steps.append(('scaler', StandardScaler()))
        elif scaler_type == 'minmax':
            num_steps.append(('scaler', MinMaxScaler()))
            
        transformers.append(('num', Pipeline(num_steps), num_features))
            
    # Categorical pipeline
    if cat_features:
        cat_steps = []
        cat_steps.append(('imputer', SimpleImputer(strategy='most_frequent')))
        
        encoder_type = preprocessing_params.get('categorical_encoding', 'onehot')
        if encoder_type == 'onehot':
            cat_steps.append(('encoder', OneHotEncoder(handle_unknown='ignore', sparse_output=False)))
        # If no encoder, just impute (passthrough-like)
            
        transformers.append(('cat', Pipeline(cat_steps), cat_features))
            
    if transformers:
        return ColumnTransformer(transformers=transformers, remainder='passthrough')
    return None

def train_model(df, problem_type, target, features, model_type, test_size=0.2, random_state=42, preprocessing=None):
    if preprocessing is None:
        preprocessing = {}
        
    model_id = str(uuid.uuid4())
    
    # Ensure target is NOT in features
    if target and target in features:
        features = [f for f in features if f != target]
    
    if len(features) == 0:
        raise ValueError("No features selected. Please select at least one feature column (different from target).")
    
    # Validate that selected features exist in the DataFrame
    missing_cols = [f for f in features if f not in df.columns]
    if missing_cols:
        raise ValueError(f"Columns not found in dataset: {missing_cols}")
    
    X = df[features].copy()
    
    if problem_type in ['classification', 'regression']:
        if not target or target not in df.columns:
            raise ValueError(f"Target column '{target}' not found in dataset.")
            
        y = df[target].copy()
        
        # Drop rows where target is NaN
        valid_mask = y.notna()
        X = X[valid_mask]
        y = y[valid_mask]
        
        if len(X) == 0:
            raise ValueError("No valid samples after removing NaN target values. Check your data.")
        
        # For numerical-only features, also drop rows that are ALL NaN
        all_nan_mask = X.isna().all(axis=1)
        if all_nan_mask.any():
            X = X[~all_nan_mask]
            y = y[~all_nan_mask]
        
        if len(X) < 5:
            raise ValueError(f"Only {len(X)} valid samples. Need at least 5 to train a model.")
        
        # Handle label encoding for classification target if needed
        label_encoder = None
        if problem_type == 'classification' and not pd.api.types.is_numeric_dtype(y):
            label_encoder = LabelEncoder()
            y = label_encoder.fit_transform(y.astype(str))
        
        # Ensure test_size produces at least 1 sample in both train and test
        min_test = max(1, int(len(X) * test_size))
        if min_test >= len(X):
            raise ValueError(f"Dataset too small ({len(X)} rows) for test_size={test_size}. Reduce test size or add more data.")
            
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size, random_state=random_state)
        
        preprocessor = get_preprocessor(df, features, preprocessing)
        
        # Select model
        if problem_type == 'classification':
            if model_type == 'logistic_regression':
                clf = LogisticRegression(random_state=random_state, max_iter=1000)
            elif model_type == 'decision_tree':
                clf = DecisionTreeClassifier(random_state=random_state)
            elif model_type == 'random_forest':
                clf = RandomForestClassifier(random_state=random_state)
            elif model_type == 'knn':
                clf = KNeighborsClassifier()
            elif model_type == 'svm':
                clf = SVC(probability=True, random_state=random_state)
            elif model_type == 'naive_bayes':
                clf = GaussianNB()
            else:
                raise ValueError(f"Unknown model type: {model_type}")
        else: # regression
            if model_type == 'linear_regression':
                clf = LinearRegression()
            elif model_type == 'decision_tree':
                clf = DecisionTreeRegressor(random_state=random_state)
            elif model_type == 'random_forest':
                clf = RandomForestRegressor(random_state=random_state)
            elif model_type == 'ridge':
                clf = Ridge(random_state=random_state)
            elif model_type == 'lasso':
                clf = Lasso(random_state=random_state)
            else:
                raise ValueError(f"Unknown model type: {model_type}")
                
        # Build and train pipeline
        steps = []
        if preprocessor:
            # Preprocessor already handles imputation
            steps.append(('preprocessor', preprocessor))
        else:
            # All features are passthrough - just impute missing values
            impute_strat = preprocessing.get('missing_strategy', 'mean')
            if impute_strat == 'none':
                impute_strat = 'mean'
            steps.append(('imputer', SimpleImputer(strategy=impute_strat)))
        steps.append(('model', clf))
        
        pipeline = Pipeline(steps)
        pipeline.fit(X_train, y_train)
        
        # Predictions
        y_pred = pipeline.predict(X_test)
        
        # Calculate metrics
        metrics = {}
        result = {
            'model_id': model_id,
            'problem_type': problem_type,
            'model_type': model_type,
            'target': target,
            'features': features
        }
        
        if problem_type == 'classification':
            is_binary = len(np.unique(y)) == 2
            
            metrics = {
                'accuracy': safe_json(accuracy_score(y_test, y_pred)),
                'precision': safe_json(precision_score(y_test, y_pred, average='weighted', zero_division=0)),
                'recall': safe_json(recall_score(y_test, y_pred, average='weighted', zero_division=0)),
                'f1': safe_json(f1_score(y_test, y_pred, average='weighted', zero_division=0))
            }
            result['confusion_matrix'] = confusion_matrix(y_test, y_pred).tolist()
            report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
            result['classification_report'] = {str(k): v for k, v in report.items()}
            
            if is_binary and hasattr(pipeline.named_steps['model'], 'predict_proba'):
                y_prob = pipeline.predict_proba(X_test)[:, 1]
                fpr, tpr, _ = roc_curve(y_test, y_prob)
                result['roc_curve'] = {
                    'fpr': [safe_json(v) for v in fpr],
                    'tpr': [safe_json(v) for v in tpr]
                }
        else: # regression
            metrics = {
                'mae': safe_json(mean_absolute_error(y_test, y_pred)),
                'mse': safe_json(mean_squared_error(y_test, y_pred)),
                'rmse': safe_json(np.sqrt(mean_squared_error(y_test, y_pred))),
                'r2': safe_json(r2_score(y_test, y_pred))
            }
            
        result['metrics'] = metrics
        
        # Feature importance - extract for numeric-only or when count matches
        try:
            model = pipeline.named_steps['model']
            if hasattr(model, 'feature_importances_'):
                importances = model.feature_importances_
                # Only map back if counts match (no categorical expansion via one-hot)
                if len(importances) == len(features):
                    result['feature_importance'] = {feat: safe_json(imp) for feat, imp in zip(features, importances)}
                else:
                    # Just show top N raw importances labeled generically
                    result['feature_importance'] = {f'feature_{i}': safe_json(v) for i, v in enumerate(importances[:len(features)])}
            elif hasattr(model, 'coef_'):
                coefs = model.coef_
                if coefs.ndim > 1:
                    coefs = coefs[0]
                if len(coefs) == len(features):
                    result['feature_importance'] = {feat: safe_json(abs(imp)) for feat, imp in zip(features, coefs)}
        except Exception:
            pass
                
        # Store model
        trained_models[model_id] = {
            'pipeline': pipeline,
            'info': result,
            'label_encoder': label_encoder
        }
        return result
        
    elif problem_type == 'clustering':
        if model_type != 'kmeans':
            raise ValueError(f"Unknown clustering model: {model_type}")
        
        # Drop rows with all NaN in features
        valid_mask = ~X.isna().all(axis=1)
        X = X[valid_mask]
        
        if len(X) < 3:
            raise ValueError(f"Need at least 3 samples for clustering, got {len(X)}")
            
        preprocessor = get_preprocessor(df, features, preprocessing)
        
        n_clusters = preprocessing.get('n_clusters', 3)
        if n_clusters >= len(X):
            n_clusters = max(2, len(X) - 1)
            
        clf = KMeans(n_clusters=n_clusters, random_state=random_state, n_init=10)
        
        steps = []
        if preprocessor:
            steps.append(('preprocessor', preprocessor))
        else:
            steps.append(('imputer', SimpleImputer(strategy='mean')))
        steps.append(('model', clf))
        
        pipeline = Pipeline(steps)
        pipeline.fit(X)
        
        labels = pipeline.predict(X)
        
        metrics = {}
        if len(features) >= 2 and len(np.unique(labels)) > 1:
            try:
                if preprocessor:
                    X_processed = preprocessor.transform(X)
                else:
                    X_processed = pipeline.named_steps['imputer'].transform(X)
                metrics['silhouette_score'] = safe_json(silhouette_score(X_processed, labels))
            except Exception:
                pass
                
        result = {
            'model_id': model_id,
            'problem_type': problem_type,
            'model_type': model_type,
            'features': features,
            'metrics': metrics,
            'cluster_centers': pipeline.named_steps['model'].cluster_centers_.tolist()
        }
        
        trained_models[model_id] = {
            'pipeline': pipeline,
            'info': result,
            'labels': labels.tolist()
        }
        
        return result
    else:
        raise ValueError(f"Unknown problem type: {problem_type}")

def predict(model_id, input_data):
    if model_id not in trained_models:
        raise ValueError("Model not found")
        
    model_data = trained_models[model_id]
    pipeline = model_data['pipeline']
    
    if isinstance(input_data, dict):
        df_input = pd.DataFrame([input_data])
    else:
        df_input = pd.DataFrame(input_data)
        
    prediction = pipeline.predict(df_input)
    
    result = {'prediction': [safe_json(p) for p in prediction]}
    
    if model_data.get('label_encoder'):
        result['prediction'] = model_data['label_encoder'].inverse_transform(prediction).tolist()
        
    if hasattr(pipeline.named_steps['model'], 'predict_proba'):
        proba = pipeline.predict_proba(df_input)
        result['probability'] = proba.tolist()
        
    return result

def get_model_results():
    return [model['info'] for model in trained_models.values()]

def compare_models():
    results = get_model_results()
    comparison = []
    for res in results:
        comp = {
            'model_id': res['model_id'],
            'problem_type': res['problem_type'],
            'model_type': res['model_type'],
            'target': res.get('target', 'N/A')
        }
        comp.update(res.get('metrics', {}))
        comparison.append(comp)
    return comparison
