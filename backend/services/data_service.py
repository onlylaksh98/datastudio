import pandas as pd
import numpy as np
from sklearn import datasets
import io

class DataService:
    def __init__(self):
        self.current_df = None
        self.original_df = None
        self.filename = None

    def load_csv(self, file_storage):
        self.filename = file_storage.filename
        self.current_df = pd.read_csv(file_storage)
        self.original_df = self.current_df.copy()

    def load_sample(self, name):
        self.filename = f"{name}.csv"
        if name == "iris":
            data = datasets.load_iris(as_frame=True)
            self.current_df = data.frame
        elif name == "wine":
            data = datasets.load_wine(as_frame=True)
            self.current_df = data.frame
        elif name == "breast_cancer":
            data = datasets.load_breast_cancer(as_frame=True)
            self.current_df = data.frame
        elif name == "diabetes":
            data = datasets.load_diabetes(as_frame=True)
            self.current_df = data.frame
        elif name == "titanic":
            # Generate synthetic titanic dataset
            np.random.seed(42)
            n_rows = 891
            self.current_df = pd.DataFrame({
                'PassengerId': np.arange(1, n_rows + 1),
                'Survived': np.random.choice([0, 1], size=n_rows, p=[0.62, 0.38]),
                'Pclass': np.random.choice([1, 2, 3], size=n_rows, p=[0.24, 0.21, 0.55]),
                'Name': [f"Passenger_{i}" for i in range(n_rows)],
                'Sex': np.random.choice(['male', 'female'], size=n_rows, p=[0.65, 0.35]),
                'Age': np.random.normal(30, 13, size=n_rows),
                'SibSp': np.random.choice(range(9), size=n_rows, p=[0.68, 0.23, 0.03, 0.02, 0.02, 0.01, 0.005, 0.003, 0.002]),
                'Parch': np.random.choice(range(7), size=n_rows, p=[0.76, 0.13, 0.09, 0.01, 0.005, 0.003, 0.002]),
                'Ticket': [f"TKT{np.random.randint(1000, 9999)}" for _ in range(n_rows)],
                'Fare': np.random.exponential(32, size=n_rows),
                'Embarked': np.random.choice(['S', 'C', 'Q'], size=n_rows, p=[0.72, 0.19, 0.09])
            })
            # Introduce missing values
            self.current_df.loc[np.random.choice(self.current_df.index, size=177, replace=False), 'Age'] = np.nan
            self.current_df.loc[np.random.choice(self.current_df.index, size=2, replace=False), 'Embarked'] = np.nan
        else:
            raise ValueError(f"Unknown sample dataset: {name}")
        
        self.original_df = self.current_df.copy()

    def get_data(self, page=1, per_page=10, search=None, sort_by=None, sort_order='asc', filters=None):
        if self.current_df is None:
            return None
            
        df = self.current_df.copy()
        
        if search:
            mask = pd.Series(False, index=df.index)
            for col in df.columns:
                mask |= df[col].astype(str).str.contains(search, case=False, na=False)
            df = df[mask]
            
        if filters:
            # filters is expected to be a dict of col -> value
            for col, val in filters.items():
                if col in df.columns:
                    df = df[df[col] == val]
                    
        if sort_by and sort_by in df.columns:
            df = df.sort_values(by=sort_by, ascending=(sort_order == 'asc'))
            
        total_rows = len(df)
        total_pages = int(np.ceil(total_rows / per_page)) if per_page > 0 else 1
        
        if per_page > 0:
            start_idx = (page - 1) * per_page
            end_idx = start_idx + per_page
            df_page = df.iloc[start_idx:end_idx]
        else:
            df_page = df
            
        return {
            'data': df_page.replace({np.nan: None}).to_dict(orient='records'),
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total_rows': total_rows,
                'total_pages': total_pages
            }
        }

    def get_summary(self):
        if self.current_df is None:
            return None
            
        df = self.current_df
        return {
            'filename': self.filename,
            'rows': len(df),
            'columns': len(df.columns),
            'missing_values': int(df.isnull().sum().sum()),
            'duplicates': int(df.duplicated().sum()),
            'numerical_columns': len(df.select_dtypes(include=[np.number]).columns),
            'categorical_columns': len(df.select_dtypes(exclude=[np.number]).columns),
            'memory_usage': int(df.memory_usage(deep=True).sum()),
            'dtypes': {col: str(dtype) for col, dtype in df.dtypes.items()},
            'column_names': df.columns.tolist()
        }
        
    def get_columns_info(self):
        if self.current_df is None:
            return None
        
        from utils.helpers import get_column_info
        return [get_column_info(self.current_df, col) for col in self.current_df.columns]

    def get_df(self):
        return self.current_df
        
    def set_df(self, df):
        self.current_df = df

data_service = DataService()
