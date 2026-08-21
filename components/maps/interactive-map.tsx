'use client'

import { useRef, useEffect, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MapPin, Plus, Minus, Maximize2 } from 'lucide-react'
import { t } from '@/lib/i18n'

export interface MapPlace {
  id: string
  name: string
  lat: number
  lng: number
  handle?: string
}

interface InteractiveMapProps {
  places?: MapPlace[]
  center?: [number, number]
  zoom?: number
  className?: string
}

export function InteractiveMap({
  places = [],
  center = [0, 20],
  zoom = 2,
  className,
}: InteractiveMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    // Initialize map
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm-tiles',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center,
      zoom,
    })

    // Add navigation controls
    map.current.addControl(new maplibregl.NavigationControl(), 'top-right')

    // Add scale control
    map.current.addControl(new maplibregl.ScaleControl(), 'bottom-left')

    map.current.on('load', () => {
      setMapLoaded(true)
    })

    // Cleanup
    return () => {
      map.current?.remove()
      map.current = null
    }
  }, [center, zoom])

  // Add markers when map loads
  useEffect(() => {
    if (!map.current || !mapLoaded || places.length === 0) return

    // Clear existing markers
    const existingMarkers = document.querySelectorAll('.maplibregl-marker')
    existingMarkers.forEach((marker) => marker.remove())

    // Add markers for places
    places.forEach((place) => {
      const el = document.createElement('div')
      el.className = 'custom-marker'
      el.style.width = '24px'
      el.style.height = '24px'
      el.style.borderRadius = '50%'
      el.style.backgroundColor = '#ea4335'
      el.style.border = '2px solid white'
      el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)'
      el.style.cursor = 'pointer'

      new maplibregl.Marker({ element: el })
        .setLngLat([place.lng, place.lat])
        .setPopup(
          new maplibregl.Popup({ offset: 25 }).setHTML(
            `<strong>${place.name}</strong><br/>${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`
          )
        )
        .addTo(map.current!)
    })

    // Fit bounds to show all markers
    if (places.length > 1) {
      const bounds = new maplibregl.LngLatBounds()
      places.forEach((place) => bounds.extend([place.lng, place.lat]))
      map.current.fitBounds(bounds, { padding: 50 })
    }
  }, [places, mapLoaded])

  const handleZoomIn = () => {
    map.current?.zoomIn()
  }

  const handleZoomOut = () => {
    map.current?.zoomOut()
  }

  const handleReset = () => {
    if (map.current) {
      map.current.setCenter(center)
      map.current.setZoom(zoom)
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {t('Interactive Map')}
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleZoomIn}>
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleZoomOut}>
              <Minus className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleReset}>
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div ref={mapContainer} className="h-[500px] w-full rounded-lg" />
        {places.length > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            {places.length === 1
              ? t('Showing 1 location')
              : t('Showing {n} locations', { n: places.length })}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
