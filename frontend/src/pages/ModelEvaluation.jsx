import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiClipboardDocumentCheck, HiTrophy } from 'react-icons/hi2';
import { compareModels } from '../services/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const ModelEvaluation = () => {
  const { modelResults } = useContext(DataContext);
  const [selectedModel, setSelectedModel] = useState(null);

  if (modelResults.length === 0) {
    return <EmptyState icon={HiClipboardDocumentCheck} title="No Models Trained" message="Go to Machine Learning to train a model first." />;
  }

  // Group models by problem type
  const classModels = modelResults.filter(m => m.problem_type === 'classification');
  const regModels = modelResults.filter(m => m.problem_type === 'regression');
  const clusterModels = modelResults.filter(m => m.problem_type === 'clustering');

  // Find best models
  const findBest = (models, metric, higher = true) => {
    if (models.length === 0) return null;
    return models.reduce((best, m) => {
      const bestVal = best?.metrics?.[metric] || (higher ? -Infinity : Infinity);
      const curVal = m?.metrics?.[metric] || (higher ? -Infinity : Infinity);
      return higher ? (curVal > bestVal ? m : best) : (curVal < bestVal ? m : best);
    });
  };

  const bestClass = findBest(classModels, 'accuracy');
  const bestReg = findBest(regModels, 'r2');

  const renderModelTable = (models, metrics, title) => {
    if (models.length === 0) return null;
    const bestModel = title.includes('Classification') ? bestClass : bestReg;

    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-900">
                <th className="p-3 text-left"></th>
                <th className="p-3 text-left">Model</th>
                <th className="p-3 text-left">Target</th>
                {metrics.map(m => <th key={m} className="p-3 text-right uppercase">{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {models.map((m, i) => {
                const isBest = m.model_id === bestModel?.model_id;
                return (
                  <tr
                    key={i}
                    onClick={() => setSelectedModel(m)}
                    className={`border-t dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 ${isBest ? 'bg-green-50 dark:bg-green-900/10' : ''}`}
                  >
                    <td className="p-3">{isBest && <HiTrophy className="w-5 h-5 text-amber-500" />}</td>
                    <td className="p-3 font-medium capitalize">{m.model_type?.replace(/_/g, ' ')}</td>
                    <td className="p-3 text-gray-500">{m.target || '—'}</td>
                    {metrics.map(metric => (
                      <td key={metric} className={`p-3 text-right font-mono ${isBest ? 'font-bold text-green-600' : ''}`}>
                        {m.metrics?.[metric] != null ? Number(m.metrics[metric]).toFixed(4) : '—'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Model Evaluation & Comparison</h1>
      <p className="text-gray-500">{modelResults.length} model(s) trained. Click a row to see details.</p>

      {renderModelTable(classModels, ['accuracy', 'precision', 'recall', 'f1'], '📋 Classification Models')}
      {renderModelTable(regModels, ['mae', 'mse', 'rmse', 'r2'], '📈 Regression Models')}

      {clusterModels.length > 0 && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-4">🔵 Clustering Models</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 dark:bg-gray-900"><th className="p-3 text-left">Model</th><th className="p-3 text-right">Silhouette Score</th></tr></thead>
              <tbody>
                {clusterModels.map((m, i) => (
                  <tr key={i} className="border-t dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50" onClick={() => setSelectedModel(m)}>
                    <td className="p-3 font-medium capitalize">{m.model_type}</td>
                    <td className="p-3 text-right font-mono">{m.metrics?.silhouette_score != null ? Number(m.metrics.silhouette_score).toFixed(4) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Selected Model Details */}
      {selectedModel && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-blue-200 dark:border-blue-800">
          <h3 className="text-lg font-semibold mb-4">
            Detailed View: <span className="capitalize text-blue-600">{selectedModel.model_type?.replace(/_/g, ' ')}</span>
          </h3>

          {/* Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {selectedModel.metrics && Object.entries(selectedModel.metrics).map(([key, val]) => (
              <div key={key} className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                <p className="text-xs text-gray-500 uppercase">{key}</p>
                <p className="text-xl font-bold text-blue-600">{val != null ? Number(val).toFixed(4) : '—'}</p>
              </div>
            ))}
          </div>

          {/* Feature Importance */}
          {selectedModel.feature_importance && (
            <div className="mb-6">
              <h4 className="font-semibold mb-2">Feature Importance</h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={Object.entries(selectedModel.feature_importance)
                      .map(([name, value]) => ({ name, value: Math.abs(Number(value)) }))
                      .sort((a, b) => b.value - a.value)}
                    layout="vertical"
                    margin={{left: 80}}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" tick={{fontSize: 11}} width={80} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Confusion Matrix */}
          {selectedModel.confusion_matrix && (
            <div className="mb-6">
              <h4 className="font-semibold mb-2">Confusion Matrix</h4>
              <div className="inline-block">
                <table className="border-collapse text-sm">
                  <tbody>
                    {selectedModel.confusion_matrix.map((row, i) => (
                      <tr key={i}>
                        {row.map((val, j) => (
                          <td key={j} className={`p-3 border dark:border-gray-600 text-center font-mono font-bold min-w-[50px] ${i === j ? 'bg-green-100 dark:bg-green-900/30 text-green-700' : 'bg-red-50 dark:bg-red-900/10 text-red-600'}`}>
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button onClick={() => setSelectedModel(null)} className="text-sm text-gray-500 hover:text-gray-700 underline">
            Close details
          </button>
        </div>
      )}
    </div>
  );
};

export default ModelEvaluation;
