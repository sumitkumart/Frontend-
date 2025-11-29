import type { Feature, FeatureCollection, Geometry } from 'geojson'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type AoiFeature = Feature<Geometry, Record<string, unknown>> & {
  id: string
  properties: {
    name?: string
    createdAt?: string
    [key: string]: unknown
  }
}

type MapView = {
  center: [number, number]
  zoom: number
}

type MapState = {
  wmsVisible: boolean
  drawingsVisible: boolean
  baseLayer: 'streets' | 'toner'
  features: AoiFeature[]
  view: MapView
  geocodeQuery: string
  setGeocodeQuery: (query: string) => void
  setView: (view: MapView) => void
  toggleWms: () => void
  toggleDrawings: () => void
  switchBaseLayer: (layer: MapState['baseLayer']) => void
  addFeature: (feature: AoiFeature) => void
  updateFeature: (id: string, geometry: Geometry) => void
  removeFeature: (id: string) => void
  clearAll: () => void
}

export const defaultView: MapView = { center: [51.4332, 7.0], zoom: 13 }

export const useMapStore = create<MapState>()(
  persist(
    (set, get) => ({
      wmsVisible: true,
      drawingsVisible: true,
      baseLayer: 'streets',
      features: [],
      view: defaultView,
      geocodeQuery: '',
      setGeocodeQuery: (query) => set({ geocodeQuery: query }),
      setView: (view) => set({ view }),
      toggleWms: () => set({ wmsVisible: !get().wmsVisible }),
      toggleDrawings: () => set({ drawingsVisible: !get().drawingsVisible }),
      switchBaseLayer: (layer) => set({ baseLayer: layer }),
      addFeature: (feature) => set({ features: [...get().features, feature] }),
      updateFeature: (id, geometry) =>
        set({
          features: get().features.map((feature) =>
            feature.id === id
              ? {
                  ...feature,
                  geometry,
                }
              : feature,
          ),
        }),
      removeFeature: (id) =>
        set({
          features: get().features.filter((feature) => feature.id !== id),
        }),
      clearAll: () => set({ features: [] }),
    }),
    {
      name: 'aoi-map-storage',
      storage: createJSONStorage(() => {
        if (typeof window === 'undefined') {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          }
        }
        return localStorage
      }),
      version: 1,
      partialize: (state) => ({
        wmsVisible: state.wmsVisible,
        drawingsVisible: state.drawingsVisible,
        baseLayer: state.baseLayer,
        features: state.features,
        view: state.view,
      }),
    },
  ),
)

export const buildFeatureCollection = (features: AoiFeature[]): FeatureCollection => ({
  type: 'FeatureCollection',
  features,
})

export const createFeatureName = (existing: number) => `AOI #${existing + 1}`
