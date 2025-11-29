import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FeatureGroup,
  GeoJSON,
  MapContainer,
  ScaleControl,
  TileLayer,
  WMSTileLayer,
  useMapEvents,
} from 'react-leaflet'
import { EditControl } from 'react-leaflet-draw'
import L from 'leaflet'
import type { LatLngBoundsExpression, Map as LeafletMap } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'
import { Compass } from 'lucide-react'
import type { AoiFeature } from '../store/mapStore'
import { buildFeatureCollection, createFeatureName, useMapStore } from '../store/mapStore'

type MapViewProps = {
  onReady?: (map: LeafletMap) => void
}

const BASE_LAYERS = {
  streets: {
    label: 'Streets',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  toner: {
    label: 'Contrast',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap, &copy; Carto',
  },
} as const

const wmsUrl = 'https://www.wms.nrw.de/geobasis/wms_nw_dop'
const wmsLayer = 'nw_dop_rgb'

type DrawEvent = {
  layer: L.Layer
  layers?: L.LayerGroup
}

type EditEvent = {
  layers: L.LayerGroup
}

type LayerWithFeature = L.Layer & {
  feature?: AoiFeature
  toGeoJSON?: () => AoiFeature
}

const getFeatureId = (layer: LayerWithFeature): string | undefined => {
  const candidate = layer.feature?.id || layer.feature?.properties?.id
  if (candidate) return String(candidate)
  const geo = layer.toGeoJSON?.()
  if (geo?.id) return String(geo.id)
  if (geo?.properties?.id) return String(geo.properties.id)
  return undefined
}

const formatDate = (iso?: string) => {
  if (!iso) return 'New'
  const date = new Date(iso)
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const ViewportTracker = () => {
  const setView = useMapStore((state) => state.setView)
  useMapEvents({
    moveend: (event) => {
      const { lat, lng } = event.target.getCenter()
      setView({ center: [lat, lng], zoom: event.target.getZoom() })
    },
  })
  return null
}

const MapControls = () => null

const WmsBadge = () => null

const GeoJsonLayer = ({ features }: { features: AoiFeature[] }) => {
  const featureCollection = useMemo(() => buildFeatureCollection(features), [features])
  const colorPalette = ['#7dd3fc', '#a78bfa', '#fca5a5', '#fcd34d', '#6ee7b7']

  return (
    <GeoJSON
      key={features.length}
      data={featureCollection}
      onEachFeature={(feature, layer) => {
        const index = features.findIndex((item) => item.id === feature.id)
        const color = colorPalette[(index >= 0 ? index : 0) % colorPalette.length]
        layer.bindPopup(
          `<div style="font-weight:600">${feature.properties?.name || 'AOI'}</div><div style="color:#94a3b8;font-size:12px;">${formatDate(
            feature.properties?.createdAt as string,
          )}</div>`,
        )
        ;(layer as LayerWithFeature).feature = feature as AoiFeature
        if ('setStyle' in layer) {
          ;(layer as L.Path).setStyle({
            color,
            weight: 2.4,
            fillOpacity: 0.28,
            dashArray: '6 4',
          })
        }
      }}
    />
  )
}

const MapView = ({ onReady }: MapViewProps) => {
  const featureGroupRef = useRef<L.FeatureGroup | null>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const [mapInstance, setMapInstance] = useState<LeafletMap | null>(null)
  const wmsVisible = useMapStore((state) => state.wmsVisible)
  const drawingsVisible = useMapStore((state) => state.drawingsVisible)
  const baseLayer = useMapStore((state) => state.baseLayer)
  const features = useMapStore((state) => state.features)
  const addFeature = useMapStore((state) => state.addFeature)
  const updateFeature = useMapStore((state) => state.updateFeature)
  const removeFeature = useMapStore((state) => state.removeFeature)
  const view = useMapStore((state) => state.view)

  const bounds = useMemo(() => {
    if (!features.length) return null
    const layer = L.geoJSON(buildFeatureCollection(features))
    return layer.getBounds()
  }, [features])

  useEffect(() => {
    // Fix default marker paths for Leaflet when bundled
    delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).toString(),
      iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).toString(),
      shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).toString(),
    })
  }, [])

  useEffect(() => {
    if (!mapInstance && mapRef.current) {
      const map = mapRef.current
      setMapInstance(map)
      onReady?.(map)
    }
  }, [mapInstance, onReady])

  const handleCreated = (event: DrawEvent) => {
    const layer = event.layer as LayerWithFeature
    const raw = layer.toGeoJSON?.()
    if (!raw) return

    const id = crypto.randomUUID()
    const name = createFeatureName(features.length)
    const feature: AoiFeature = {
      ...raw,
      id,
      properties: {
        ...(raw.properties || {}),
        id,
        name,
        createdAt: new Date().toISOString(),
      },
    }

    layer.feature = feature
    addFeature(feature)
  }

  const handleEdited = (event: EditEvent) => {
    event.layers.eachLayer((layer: L.Layer) => {
      const detailedLayer = layer as LayerWithFeature
      const geo = detailedLayer.toGeoJSON?.()
      const id = getFeatureId(detailedLayer)
      if (geo && id) {
        updateFeature(id, geo.geometry)
      }
    })
  }

  const handleDeleted = (event: EditEvent) => {
    event.layers.eachLayer((layer: L.Layer) => {
      const id = getFeatureId(layer as LayerWithFeature)
      if (id) {
        removeFeature(id)
      }
    })
  }

  const fitToBounds = () => {
    if (!bounds || !mapInstance) return
    mapInstance.fitBounds(bounds as LatLngBoundsExpression, { padding: [24, 24] })
  }

  const selectedBase = BASE_LAYERS[baseLayer]

  return (
    <div className="relative h-[calc(100vh-220px)] min-h-[520px] w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-950 shadow-glass">
      <MapContainer
        center={view.center}
        zoom={view.zoom}
        zoomControl={false}
        className="h-full w-full"
        ref={mapRef}
      >
        <TileLayer {...selectedBase} />
        {wmsVisible && (
          <WMSTileLayer
            url={wmsUrl}
            params={{
              layers: wmsLayer,
              format: 'image/jpeg',
              transparent: true,
              version: '1.3.0',
              styles: 'default',
            }}
            opacity={0.95}
          />
        )}

        <FeatureGroup ref={featureGroupRef}>
          <EditControl
            position="topright"
            onCreated={handleCreated}
            onEdited={handleEdited}
            onDeleted={handleDeleted}
            draw={{
              polygon: {
                allowIntersection: false,
                showArea: true,
                shapeOptions: { color: '#7dd3fc', weight: 2 },
              },
              rectangle: {
                shapeOptions: { color: '#a78bfa', weight: 2 },
              },
              circle: {
                shapeOptions: { color: '#fcd34d', weight: 2 },
              },
              polyline: false,
            }}
            edit={{
              remove: true,
            }}
          />
          {drawingsVisible && <GeoJsonLayer features={features} />}
        </FeatureGroup>

        <ScaleControl position="bottomleft" />
        <ViewportTracker />
      </MapContainer>

      <MapControls map={mapInstance} canFit={Boolean(bounds)} onFit={fitToBounds} />
      <WmsBadge visible={wmsVisible} />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-black/20" />
      <div className="absolute bottom-4 left-4 z-[1000] flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/70 px-4 py-2 text-xs text-slate-200 shadow-glass backdrop-blur">
        <Compass size={16} className="text-amber-300" />
        <span>
          {selectedBase.label} · zoom {view.zoom}
        </span>
      </div>
    </div>
  )
}

export default MapView
