import React, { useContext, useState } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiCpuChip } from 'react-icons/hi2';
import { trainModel, predict as apiPredict } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ScatterChart, Scatter, Legend } from 'recharts';

const classificationModels = [
  { value: 'logistic_regression', label: 'Logistic Regression' },
  { value: 'decision_tree', label: 'Decision Tree' },
  { value: 'random_forest', label: 'Random Forest' },
  { value: 'knn', label: 'K-Nearest Neighbors' },
  { value: 'svm', label: 'SVM' },
  { value: 'naive_bayes', label: 'Naive Bayes' },
];

const regressionModels = [
  { value: 'linear_regression', label: 'Linear Regression' },
  { value: 'decision_tree', label: 'Decision Tree' },
  { value: 'random_forest', label: 'Random Forest' },
  { value: 'ridge', label: 'Ridge Regression' },
  { value: 'lasso', label: 'Lasso Regression' },
];

const MachineLearning = () => {
  const { datasetInfo, isDataLoaded, modelResults, setModelResults } = useContext(DataContext);
  const [problemType, setProblemType] = useState('classification');
  const [targetCol, setTargetCol] = useState('');
  const [features, setFeatures] = useState([]);
  const [modelType, setModelType] = useState('');
  const [testSize, setTestSize] = useState(0.2);
  const [randomState, setRandomState] = useState(42);
  const [nClusters, setNClusters] = useState(3);
  const [numScaler, setNumScaler] = useState('standard');
  const [catEncoder, setCatEncoder] = useState('onehot');
  const [missingStrategy, setMissingStrategy] = useState('mean');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [predInputs, setPredInputs] = useState({});
  const [prediction, setPrediction] = useState(null);

  if (!isDataLoaded) return <EmptyState icon={HiCpuChip} title="No Data" message="Upload a dataset first." />;

  const columnNames = datasetInfo?.column_names || [];

  const getModels = () => {
    if (problemType === 'classification') return classificationModels;
    if (problemType === 'regression') return regressionModels;
    return [{ value: 'kmeans', label: 'K-Means' }];
  };

  const handleSelectAll = () => {
    const available = columnNames.filter(c => c !== targetCol);
    setFeatures(features.length === available.length ? [] : available);
  };

  const toggleFeature = (c) => {
    setFeatures(features.includes(c) ? features.filter(f => f !== c) : [...features, c]);
  };

  const handleTrain = async () => {
    if (problemType !== 'clustering' && !targetCol) return toast.error('Select a target column');
    if (features.length === 0) return toast.error('Select at least one feature');
    if (!modelType) return toast.error('Select a model');

    setLoading(true);
    setResult(null);
    setPrediction(null);
    try {
      const config = {
        problem_type: problemType,
        target: problemType !== 'clustering' ? targetCol : null,
        features,
        model_type: modelType,
        test_size: testSize,
        random_state: randomState,
        preprocessing: {
          numerical_scaler: numScaler,
          categorical_encoding: catEncoder,
          missing_strategy: missingStrategy,
          n_clusters: nClusters,
        },
      };
      const res = await trainModel(config);
      if (res.data.success) {
        const modelResult = res.data.data;
        setResult(modelResult);
        setModelResults(prev => [...prev, modelResult]);
        // Initialize prediction inputs
        const inputs = {};
        features.forEach(f => { inputs[f] = ''; });
        setPredInputs(inputs);
        toast.success('Model trained successfully!');
      } else {
        toast.error(res.data.error || 'Training failed');
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Training failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePredict = async () => {
    if (!result?.model_id) return;
    const inputData = {};
    for (const [key, val] of Object.entries(predInputs)) {
      inputData[key] = isNaN(Number(val)) ? val : Number(val);
    }
    try {
      const res = await apiPredict(result.model_id, inputData);
      if (res.data.success) {
        setPrediction(res.data.data);
        toast.success('Prediction complete!');
      } else {
        toast.error(res.data.error || 'Prediction failed');
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Prediction failed');
    }
  };

  // Feature importance chart data
  const featureImportanceData = result?.feature_importance
    ? Object.entries(result.feature_importance)
        .map(([name, value]) => ({ name, value: Math.abs(Number(value)) }))
        .sort((a, b) => b.value - a.value)
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Machine Learning Studio</h1>

      {/* Configuration */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-6">
        {/* Problem Type */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Problem Type</h3>
          <div className="flex space-x-2">
            {['classification', 'regression', 'clustering'].map(type => (
              <button
                key={type}
                onClick={() => { setProblemType(type); setModelType(''); setResult(null); }}
                className={`px-5 py-2 rounded-lg font-medium capitalize transition-colors ${
                  problemType === type ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Target Column */}
        {problemType !== 'clustering' && (
          <div>
            <h3 className="text-lg font-semibold mb-2">Target Column</h3>
            <select className="w-full max-w-md border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={targetCol} onChange={e => { setTargetCol(e.target.value); setFeatures(features.filter(f => f !== e.target.value)); }}>
              <option value="">Select target column</option>
              {columnNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}

        {/* Features */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold">Features ({features.length} selected)</h3>
            <button onClick={handleSelectAll} className="text-sm text-blue-600 hover:underline">
              {features.length === columnNames.filter(c => c !== targetCol).length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 border dark:border-gray-600 rounded-lg">
            {columnNames.filter(c => c !== targetCol).map(c => (
              <label key={c} className={`flex items-center space-x-2 px-3 py-1.5 rounded-md cursor-pointer text-sm ${
                features.includes(c) ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'bg-gray-100 dark:bg-gray-700'
              }`}>
                <input type="checkbox" checked={features.includes(c)} onChange={() => toggleFeature(c)} className="rounded" />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Model & Config */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Model</label>
            <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={modelType} onChange={e => setModelType(e.target.value)}>
              <option value="">Select Model</option>
              {getModels().map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
          {problemType !== 'clustering' ? (
            <div>
              <label className="block text-sm font-medium mb-1">Test Size</label>
              <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={testSize} onChange={e => setTestSize(Number(e.target.value))}>
                <option value={0.2}>20%</option>
                <option value={0.25}>25%</option>
                <option value={0.3}>30%</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium mb-1">Number of Clusters</label>
              <input type="number" min={2} max={20} className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={nClusters} onChange={e => setNClusters(Number(e.target.value))} />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Random State</label>
            <input type="number" className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={randomState} onChange={e => setRandomState(Number(e.target.value))} />
          </div>
        </div>

        {/* Preprocessing */}
        <div>
          <h3 className="text-sm font-semibold mb-2 text-gray-500 uppercase">Preprocessing</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Numerical Scaling</label>
              <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={numScaler} onChange={e => setNumScaler(e.target.value)}>
                <option value="none">None</option>
                <option value="standard">StandardScaler</option>
                <option value="minmax">MinMaxScaler</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Categorical Encoding</label>
              <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={catEncoder} onChange={e => setCatEncoder(e.target.value)}>
                <option value="none">None</option>
                <option value="onehot">One-Hot Encoding</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Missing Values</label>
              <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={missingStrategy} onChange={e => setMissingStrategy(e.target.value)}>
                <option value="mean">Mean</option>
                <option value="median">Median</option>
                <option value="most_frequent">Most Frequent</option>
              </select>
            </div>
          </div>
        </div>

        <button
          onClick={handleTrain}
          disabled={loading}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold text-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? '⏳ Training Model...' : '🚀 Train Model'}
        </button>
      </div>

      {loading && <LoadingSpinner message="Training model... This may take a moment." />}

      {/* Results */}
      {result && !loading && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4">📊 Model Results — {getModels().find(m => m.value === result.model_type)?.label || result.model_type}</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {result.metrics && Object.entries(result.metrics).map(([key, val]) => (
                <div key={key} className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10 rounded-lg text-center">
                  <p className="text-sm text-gray-500 uppercase">{key}</p>
                  <p className="text-2xl font-bold text-blue-600">{Number(val).toFixed(4)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Feature Importance */}
          {featureImportanceData.length > 0 && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4">Feature Importance</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureImportanceData} layout="vertical" margin={{left: 80}}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" tick={{fontSize: 12}} width={80} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Confusion Matrix */}
          {result.confusion_matrix && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4">Confusion Matrix</h3>
              <div className="inline-block">
                <table className="border-collapse">
                  <thead>
                    <tr>
                      <th className="p-3 text-sm text-gray-500"></th>
                      {result.confusion_matrix[0].map((_, j) => (
                        <th key={j} className="p-3 text-sm font-medium text-center border dark:border-gray-600">Pred {j}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.confusion_matrix.map((row, i) => (
                      <tr key={i}>
                        <th className="p-3 text-sm font-medium border dark:border-gray-600">Actual {i}</th>
                        {row.map((val, j) => {
                          const isDiag = i === j;
                          return (
                            <td key={j} className={`p-3 text-center border dark:border-gray-600 font-mono font-bold ${isDiag ? 'bg-green-100 dark:bg-green-900/30 text-green-700' : 'bg-red-50 dark:bg-red-900/10 text-red-600'}`}>
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Classification Report */}
          {result.classification_report && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4">Classification Report</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-gray-50 dark:bg-gray-900"><th className="p-3 text-left">Class</th><th className="p-3 text-right">Precision</th><th className="p-3 text-right">Recall</th><th className="p-3 text-right">F1-Score</th><th className="p-3 text-right">Support</th></tr></thead>
                  <tbody>
                    {Object.entries(result.classification_report)
                      .filter(([k]) => !['accuracy', 'macro avg', 'weighted avg'].includes(k))
                      .map(([cls, vals]) => (
                        <tr key={cls} className="border-t dark:border-gray-700">
                          <td className="p-3 font-medium">{cls}</td>
                          <td className="p-3 text-right font-mono">{Number(vals.precision).toFixed(4)}</td>
                          <td className="p-3 text-right font-mono">{Number(vals.recall).toFixed(4)}</td>
                          <td className="p-3 text-right font-mono">{Number(vals['f1-score']).toFixed(4)}</td>
                          <td className="p-3 text-right font-mono">{vals.support}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Prediction Form */}
          {result.model_id && problemType !== 'clustering' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4">🔮 Make a Prediction</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
                {features.map(f => (
                  <div key={f}>
                    <label className="block text-sm font-medium mb-1">{f}</label>
                    <input
                      type="text"
                      className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg"
                      value={predInputs[f] || ''}
                      onChange={e => setPredInputs({...predInputs, [f]: e.target.value})}
                      placeholder={`Enter ${f}`}
                    />
                  </div>
                ))}
              </div>
              <button onClick={handlePredict} className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700">
                Predict
              </button>
              {prediction && (
                <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <p className="text-lg font-bold text-green-700 dark:text-green-400">
                    Prediction: {Array.isArray(prediction.prediction) ? prediction.prediction[0] : prediction.prediction}
                  </p>
                  {prediction.probability && (
                    <p className="text-sm text-gray-600 mt-1">
                      Confidence: {(Math.max(...prediction.probability[0]) * 100).toFixed(1)}%
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MachineLearning;
