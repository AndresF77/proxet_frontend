import React, { useState } from 'react';
import { fetchPropertyDetails } from './services/property';

// ── Types ────────────────────────────────────────────────────────────────────

interface PropertyData {
  normalizedAddress: string | null;
  squareFootage: number | null;
  lotSizeAcres: number | null;
  yearBuilt: number | null;
  propertyType: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  roomCount: number | null;
  septicSystem: boolean | null;
  lastSalePrice: number | null;
  cached: boolean;
}

interface ApiResponse {
  providers: {
    'Provider 1'?: PropertyData;
    'Provider 2'?: PropertyData;
  };
  errors?: {
    'Provider 1'?: string;
    'Provider 2'?: string;
  };
}

// ── Field definitions ────────────────────────────────────────────────────────

type FieldDef = {
  key: keyof PropertyData;
  label: string;
  format?: (v: PropertyData[keyof PropertyData]) => string;
};

const FIELDS: FieldDef[] = [
  { key: 'normalizedAddress', label: 'Normalized Address' },
  {
    key: 'squareFootage',
    label: 'Square Footage',
    format: (v) => (v != null ? (v as number).toLocaleString() + ' sq ft' : '—'),
  },
  {
    key: 'lotSizeAcres',
    label: 'Lot Size',
    format: (v) => (v != null ? (v as number).toFixed(2) + ' acres' : '—'),
  },
  { key: 'yearBuilt', label: 'Year Built' },
  { key: 'propertyType', label: 'Property Type' },
  { key: 'bedrooms', label: 'Bedrooms' },
  { key: 'bathrooms', label: 'Bathrooms' },
  { key: 'roomCount', label: 'Room Count' },
  {
    key: 'septicSystem',
    label: 'Septic System',
    format: (v) => (v == null ? '—' : v ? 'Yes' : 'No'),
  },
  {
    key: 'lastSalePrice',
    label: 'Last Sale Price',
    format: (v) =>
      v != null ? '$' + (v as number).toLocaleString() : '—',
  },
];

// ── Sub-components ───────────────────────────────────────────────────────────

interface ProviderCardProps {
  name: string;
  data?: PropertyData;
  error?: string;
}

const ProviderCard: React.FC<ProviderCardProps> = ({ name, data, error }) => (
  <div className="flex-1 min-w-0 rounded-xl shadow-md overflow-hidden border border-gray-200 bg-white">
    <div className="px-6 py-4 bg-emerald-700">
      <h2 className="text-lg font-semibold text-white tracking-wide">{name}</h2>
    </div>

    <div className="divide-y divide-gray-100">
      {error ? (
        <div className="px-6 py-8 text-center">
          <p className="text-sm font-medium text-red-600">Provider error</p>
          <p className="mt-1 text-xs text-gray-500">{error}</p>
        </div>
      ) : !data ? (
        <div className="px-6 py-8 text-center text-gray-400 text-sm">No data available</div>
      ) : (
        FIELDS.map(({ key, label, format }) => {
          const raw = data[key];
          const display = format ? format(raw) : raw != null ? String(raw) : '—';
          return (
            <div key={key} className="flex items-center px-6 py-3 hover:bg-gray-50 transition-colors">
              <span className="w-44 shrink-0 text-xs font-medium text-gray-500 uppercase tracking-wider">
                {label}
              </span>
              <span className="text-sm text-gray-900 font-medium">{display}</span>
            </div>
          );
        })
      )}
    </div>

    {data?.cached !== undefined && (
      <div className="px-6 py-2 bg-gray-50 border-t border-gray-100 text-right">
        <span
          className={`text-xs font-medium ${data.cached ? 'text-amber-600' : 'text-emerald-600'}`}
        >
          {data.cached ? 'Cached result' : 'Live result'}
        </span>
      </div>
    )}
  </div>
);

const Spinner: React.FC = () => (
  <div className="flex justify-center py-16">
    <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
  </div>
);

// ── Main App ─────────────────────────────────────────────────────────────────

const App: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const backendApiUrl = import.meta.env.VITE_BACKEND_API_URL ?? 'http://localhost:8000';

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setLoading(true);
    setGlobalError(null);
    setApiResponse(null);

    try {
      const data = await fetchPropertyDetails(backendApiUrl, searchTerm);
      setApiResponse(data);
    } catch {
      setGlobalError('Unable to reach the property service. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const hasResults =
    apiResponse &&
    (apiResponse.providers['Provider 1'] ||
      apiResponse.providers['Provider 2'] ||
      Object.keys(apiResponse.errors ?? {}).length > 0);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-emerald-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white leading-tight">
              Hometap Property Search
            </h1>
            <p className="text-emerald-300 text-sm mt-0.5">
              AVM data from multiple providers, side by side
            </p>
          </div>
        </div>
      </header>

      {/* Search bar */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter a full address — e.g. 5000 Main Street, Boston, MA 02134"
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder-gray-400"
          />
          <button
            onClick={handleSearch}
            disabled={loading || !searchTerm.trim()}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
          >
            {loading ? 'Searching…' : 'Search'}
          </button>
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {/* Global error */}
        {globalError && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {globalError}
          </div>
        )}

        {/* Loading spinner */}
        {loading && <Spinner />}

        {/* Results */}
        {hasResults && !loading && (
          <div className="flex gap-6">
            {(['Provider 1', 'Provider 2'] as const).map((name) => (
              <ProviderCard
                key={name}
                name={name}
                data={apiResponse!.providers[name]}
                error={apiResponse!.errors?.[name]}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !globalError && !hasResults && (
          <div className="text-center py-24 text-gray-400">
            <p className="text-lg font-medium">Enter an address above to look up property data</p>
            <p className="text-sm mt-1">Results from Provider 1 and Provider 2 will appear side by side</p>
          </div>
        )}
      </main>

      <footer className="text-center py-4 text-xs text-gray-400">
        Hometap Engineering Exercise · Property data cached up to 24 hours
      </footer>
    </div>
  );
};

export default App;
