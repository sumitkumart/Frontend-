import { useMemo, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { AlertCircle, ArrowUpRight, Compass, Layers, MapPinned, Search, Settings } from 'lucide-react'
import clsx from 'clsx'
import MapView from './components/MapView'
import { useMapStore } from './store/mapStore'

const Sidebar = () => {
  const nav = [
    { icon: <Compass size={18} />, label: 'Mission' },
    { icon: <MapPinned size={18} />, label: 'AOI Builder', active: true },
    { icon: <Layers size={18} />, label: 'Layers' },
    { icon: <Settings size={18} />, label: 'Settings' },
  ]

  return (
    <aside className="hidden h-[calc(100vh-48px)] w-16 flex-col justify-between rounded-3xl border border-white/10 bg-slate-950/70 p-3 shadow-glass backdrop-blur lg:flex">
      <div className="flex flex-col gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 font-bold text-slate-900 shadow-lg">
          AOI
        </div>
        <div className="h-px bg-white/10" />
        <div className="flex flex-col gap-2">
          {nav.map((item) => (
            <button
              key={item.label}
              className={clsx(
                'flex h-11 w-11 items-center justify-center rounded-2xl text-slate-300 transition hover:-translate-y-[1px] hover:bg-white/10',
                item.active && 'bg-gradient-to-br from-white/10 to-white/5 text-white',
              )}
              aria-label={item.label}
            >
              {item.icon}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2 text-[11px] text-slate-400">
        <span className="rounded-2xl border border-white/10 bg-white/5 px-2 py-1 text-center font-semibold text-slate-100">
          v1.0
        </span>
        <span className="text-center leading-tight">Imagery Lab</span>
      </div>
    </aside>
  )
}

function App() {
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [results, setResults] = useState<
    { displayName: string; lat: number; lon: number }[]
  >([])

  const wmsVisible = useMapStore((state) => state.wmsVisible)
  const baseLayer = useMapStore((state) => state.baseLayer)
  const features = useMapStore((state) => state.features)

  const stats = useMemo(
    () => [
      { label: 'AOIs saved', value: features.length },
      { label: 'Base layer', value: baseLayer === 'streets' ? 'OSM' : 'Contrast' },
      { label: 'WMS', value: wmsVisible ? 'Visible' : 'Hidden' },
    ],
    [features.length, baseLayer, wmsVisible],
  )

  const handleSearch = async () => {
    if (!query.trim()) return
    setStatus('loading')
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
        {
          headers: {
            'User-Agent': 'aoi-creation-demo/1.0',
            Accept: 'application/json',
          },
        },
      )
      type Hit = { display_name: string; lat: string; lon: string }
      const payload = (await response.json()) as Hit[]
      setResults(
        payload.map((item) => ({
          displayName: item.display_name,
          lat: Number(item.lat),
          lon: Number(item.lon),
        })),
      )
      setStatus('success')
    } catch (error) {
      console.error(error)
      setStatus('error')
    }
  }

  const handleResultSelect = (lat: number, lon: number) => {
    map?.flyTo([lat, lon], 14, { animate: true })
    setResults([])
    setStatus('idle')
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-ink-950 via-[#0b1222] to-ink-900 text-slate-50">
      <div className="flex w-full flex-col gap-6 px-4 py-6 lg:flex-row">
        <Sidebar />
        <main className="flex-1 space-y-6 rounded-3xl border border-white/10 bg-white/5 p-4 shadow-glass backdrop-blur">
          <header className="flex flex-col gap-4 rounded-3xl border border-white/5 bg-gradient-to-r from-white/5 via-white/10 to-white/5 p-5 shadow-inner backdrop-blur-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">AOI creation</p>
              <h1 className="text-2xl font-semibold text-white">Digital Orthophoto (NRW)</h1>
              <p className="text-sm text-slate-400">Draw, manage, and search areas directly on the live orthophoto feed.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2" />
          </header>

          <div className="space-y-4">
            <div className="relative rounded-3xl border border-white/10 bg-gradient-to-br from-ink-900 via-slate-950 to-ink-900 p-3 shadow-lg">
              <MapView onReady={setMap} />

              <div className="pointer-events-none absolute right-4 top-4 z-[1200] w-full max-w-md">
                <div className="pointer-events-auto rounded-2xl border border-white/10 bg-slate-900/80 p-3 shadow-glass backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Search size={16} />
                    Search place
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search a place or address"
                      className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-transparent transition focus:ring-sky-400/40"
                    />
                    <button
                      onClick={handleSearch}
                      className="rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 px-3 py-2 text-sm font-semibold text-slate-900 shadow-lg transition hover:from-sky-300 hover:to-indigo-400"
                    >
                      Go
                    </button>
                  </div>
                  <div className="mt-2 space-y-2">
                    {status === 'loading' && <p className="text-xs text-slate-400">Searching…</p>}
                    {status === 'error' && (
                      <div className="flex items-center gap-2 text-xs text-amber-300">
                        <AlertCircle size={14} />
                        Search failed. Try again.
                      </div>
                    )}
                    {status === 'success' && results.length === 0 && (
                      <p className="text-xs text-slate-500">No matches found.</p>
                    )}
                    {results.map((result) => (
                      <button
                        key={`${result.displayName}-${result.lat}-${result.lon}`}
                        onClick={() => handleResultSelect(result.lat, result.lon)}
                        className="flex w-full items-start justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-white transition hover:border-white/20 hover:bg-white/10"
                      >
                        <span>{result.displayName}</span>
                        <ArrowUpRight size={14} className="text-sky-300" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-3xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300 backdrop-blur"
                >
                  <p className="text-xs uppercase tracking-[0.15em] text-slate-400">{stat.label}</p>
                  <p className="text-lg font-semibold text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
